/** Owns the one native SmartSpectra session: start, frames, metrics, errors and a teardown that always finishes. */
import type { CameraFailure } from '../src/shared/contracts.ts';
import { readHeader } from '../src/signals/frame-format.ts';
import { FRAME_HEADER_BYTES } from '../src/shared/contracts.ts';
import type { ServerMessage } from '../src/signals/worker-protocol.ts';
import { SessionClock } from './clock.ts';
import { toPacket, type DecodedMetrics } from './decode.ts';
import { redact } from './key.ts';

/** The slice of SmartSpectraSDK 3.5.0 in use, so tests can supply a fake. */
export interface SdkLike {
  on(event: string, callback: (...args: never[]) => void): unknown;
  useCustomInput(): unknown;
  start(): void;
  sendFrame(buf: Uint8Array, w: number, h: number, stride: number, format: number, tsUs: number): boolean;
  stopAsync(): Promise<void>;
  destroy(): Promise<void>;
}
export interface SdkBinding { create(apiKey: string): SdkLike; decode(buf: Uint8Array): DecodedMetrics }
export type LoadSdk = () => Promise<SdkBinding>;

/** One browser connection. */
export interface Peer { send(message: ServerMessage): void }

export interface SessionTimings {
  startMs: number;
  /** No frame for this long means the page is gone or frozen. */
  idleMs: number;
  teardownMs: number;
  validationRepeatMs: number;
}
export const TIMINGS: SessionTimings = { startMs: 30_000, idleMs: 20_000, teardownMs: 5_000, validationRepeatMs: 500 };

const STATUS = { starting: 2, running: 3, stopping: 4, error: 5 } as const;
const ERR = { frameConversion: 9, nonMonotonic: 10, timestampGap: 11 } as const;
/** Trouble with single frames. It only ends the session when the SDK itself gives up. */
const FRAME_ERRORS: ReadonlySet<number> = new Set(Object.values(ERR));
const MAX_BAD_FRAMES = 60;
/** Picture sizes only step down, so more changes than this mean a camera that keeps flapping. */
const MAX_SIZE_CHANGES = 6;

export function failureFor(code: number): CameraFailure {
  switch (code) {
    case 2: return 'auth';
    case 4: return 'credits';
    case 5: case 6: return 'network';
    case 11: case 14: return 'low-fps';
    case 13: return 'metric-not-authorized';
    default: return 'unknown';
  }
}

interface Live {
  peer: Peer;
  binding: SdkBinding | null;
  /** Null while the SDK is loading or being replaced. Frames are dropped then. */
  sdk: SdkLike | null;
  clock: SessionClock;
  status: 'starting' | 'running';
  width: number;
  height: number;
  sizeChanges: number;
  /** The page's latest numbers about its camera. */
  camera: string;
  /** Average time the SDK keeps this thread busy per frame. */
  callMs: number;
  lastFrameAt: number;
  startedAt: number;
  sawOutput: boolean;
  badFrames: number;
  validation: { code: number; at: number } | null;
  watchdog: NodeJS.Timeout;
  ended: boolean;
}

const settle = (p: Promise<unknown>, ms: number): Promise<boolean> => new Promise((resolve) => {
  const timer = setTimeout(() => resolve(false), ms);
  p.then(() => true, () => true).then((done) => { clearTimeout(timer); resolve(done); });
});

export class SignalSession {
  private live: Live | null = null;
  /** SDK state is process-global, so a new session must wait for the previous native teardown. */
  private teardown: Promise<void> | null = null;
  private readonly key: string | null;
  private readonly load: LoadSdk;
  private readonly timings: SessionTimings;
  private readonly log: (line: string) => void;

  constructor(options: { key: string | null; load: LoadSdk; timings?: Partial<SessionTimings>; log?: (line: string) => void }) {
    this.key = options.key;
    this.load = options.load;
    this.timings = { ...TIMINGS, ...options.timings };
    this.log = options.log ?? ((line) => console.warn(line));
  }

  get active(): boolean { return this.live !== null || this.teardown !== null; }

  async start(peer: Peer): Promise<void> {
    if (this.live) {
      if (this.live.peer !== peer) peer.send({ type: 'failure', reason: 'camera-busy', retryable: true });
      return;
    }
    const key = this.key;
    if (!key) {
      peer.send({ type: 'failure', reason: 'no-key', retryable: false });
      return;
    }
    const now = performance.now();
    const live: Live = {
      peer, binding: null, sdk: null, clock: new SessionClock(), status: 'starting', width: 0, height: 0, sizeChanges: 0, camera: 'unknown', callMs: 0,
      lastFrameAt: now, startedAt: now, sawOutput: false, badFrames: 0, validation: null, ended: false,
      watchdog: setInterval(() => this.watch(live), Math.min(1000, this.timings.startMs / 4, this.timings.idleMs / 4)),
    };
    this.live = live;
    peer.send({ type: 'status', status: 'starting' });

    if (this.teardown && !await settle(this.teardown, this.timings.teardownMs)) {
      if (!live.ended) this.fail(live, 'unknown', true, 'the previous session is still closing');
      return;
    }
    if (live.ended) return;
    try {
      live.binding = await this.load();
    } catch (error) {
      // No native build for this system, a missing package, or a C library that is too old. Trying again cannot help.
      if (!live.ended) this.fail(live, 'unsupported', false, `the SDK does not load on ${process.platform}-${process.arch}: ${String(error)}`);
      return;
    }
    if (!live.ended) this.launch(live, live.binding, key);
  }

  private launch(live: Live, binding: SdkBinding, key: string): void {
    try {
      const sdk = binding.create(key);
      live.sdk = sdk;
      this.listen(live, sdk, binding);
      sdk.useCustomInput();
      sdk.start();
    } catch (error) {
      const e = error as { code?: unknown; retryable?: unknown; message?: unknown };
      const code = typeof e.code === 'number' ? e.code : 0;
      if (!live.ended) this.fail(live, failureFor(code), e.retryable === true, `start failed (${code}): ${String(e.message)}`);
    }
  }

  /**
   * SDK 3.5.0 aborts the whole process (an OpenCV assertion in its optical flow) when the picture size changes while
   * it follows a face. One SDK instance therefore only ever sees one size; a new size gets a new instance.
   */
  private async resize(live: Live, width: number, height: number): Promise<void> {
    const old = live.sdk;
    live.sdk = null;
    live.width = width;
    live.height = height;
    if (++live.sizeChanges > MAX_SIZE_CHANGES) return this.fail(live, 'unknown', true, 'the picture size keeps changing');
    live.status = 'starting';
    live.sawOutput = false;
    live.badFrames = 0;
    live.startedAt = performance.now();
    if (old && !await settle(this.dismiss(old), this.timings.teardownMs)) {
      if (!live.ended) this.fail(live, 'unknown', true, 'the SDK is slow to change the picture size');
      return;
    }
    if (!live.ended && live.binding && this.key) this.launch(live, live.binding, this.key);
  }

  /** Ends the session if this peer owns it. Resolves when the native side is down, or after the teardown limit. */
  async stop(peer: Peer): Promise<void> {
    const live = this.live;
    if (!live || live.peer !== peer) return;
    peer.send({ type: 'status', status: 'stopping' });
    await this.end(live);
    peer.send({ type: 'status', status: 'off' });
  }

  async close(): Promise<void> {
    if (this.live) await this.stop(this.live.peer);
    else if (this.teardown) await settle(this.teardown, this.timings.teardownMs);
  }

  /** Keeps only plain words and numbers: this text ends up in the log. */
  note(peer: Peer, text: unknown): void {
    if (this.live?.peer !== peer || typeof text !== 'string' || !/^[\w .,:]{1,160}$/.test(text)) return;
    this.live.camera = text;
    if (process.env['INN_LOG_CAMERA'] === '1') this.log(`[camera] ${text}, frame call ${this.live.callMs.toFixed(1)} ms`);
  }

  /** The buffer is only read during this call. */
  frame(peer: Peer, message: Uint8Array): void {
    const live = this.live;
    if (!live || live.peer !== peer || live.ended) return;
    const header = readHeader(message);
    if (!header) return this.badFrame(live, 'malformed frame message');
    live.lastFrameAt = performance.now();
    if (!live.sdk) return;
    if (live.width === 0) {
      live.width = header.width;
      live.height = header.height;
    } else if (header.width !== live.width || header.height !== live.height) {
      void this.resize(live, header.width, header.height);
      return;
    }
    const tsUs = live.clock.toSdk(header.captureUs);
    if (tsUs === null) return;
    const from = performance.now();
    try {
      live.sdk.sendFrame(message.subarray(FRAME_HEADER_BYTES), header.width, header.height, header.stride, header.format, tsUs);
      live.badFrames = 0;
      live.callMs += (performance.now() - from - live.callMs) * 0.05;
    } catch (error) {
      const e = error as { message?: unknown };
      // While the graph is still arming, refused frames are normal.
      if (live.status === 'running') this.badFrame(live, String(e.message));
    }
  }

  private badFrame(live: Live, detail: string): void {
    live.badFrames += 1;
    if (live.badFrames >= MAX_BAD_FRAMES) this.fail(live, 'unknown', true, detail);
  }

  private listen(live: Live, sdk: SdkLike, binding: SdkBinding): void {
    const { peer } = live;
    const guard = <A extends unknown[]>(fn: (...args: A) => void) => (...args: A) => { if (!live.ended && live.sdk === sdk) fn(...args); };

    sdk.on('processingStatus', guard((status: number) => {
      if (status === STATUS.running && live.status !== 'running') {
        live.status = 'running';
        peer.send({ type: 'status', status: 'running' });
      } else if (status === STATUS.error) {
        // The matching 'error' event says why. Give it a moment to arrive.
        setTimeout(() => { if (!live.ended && live.sdk === sdk) this.fail(live, 'unknown', true, 'the SDK stopped with an error'); }, 300);
      }
    }));
    sdk.on('validationStatus', guard((code: number, _tsUs: number, hint: string) => {
      live.sawOutput = true;
      const now = performance.now();
      const last = live.validation;
      if (last && last.code === code && now - last.at < this.timings.validationRepeatMs) return;
      live.validation = { code, at: now };
      peer.send({ type: 'validation', code, hint: redact(String(hint ?? ''), this.key) });
    }));
    sdk.on('metrics', guard((buf: Uint8Array) => {
      live.sawOutput = true;
      const packet = toPacket(binding.decode(buf), {
        toBrowserMs: (us) => live.clock.toBrowserMs(us),
        nowMs: live.clock.nowMs(), frameWidth: live.width, frameHeight: live.height,
      });
      if (packet) peer.send({ type: 'packet', packet });
    }));
    sdk.on('error', guard((code: number, message: string, retryable: boolean) => {
      if (FRAME_ERRORS.has(code)) this.log(`[signals] frame error ${code}: ${redact(String(message), this.key)}`);
      else this.fail(live, failureFor(code), retryable, `SDK error ${code}: ${message}`);
    }));
  }

  private watch(live: Live): void {
    if (live.ended) return;
    const now = performance.now();
    if (live.status === 'starting' && !live.sawOutput && now - live.startedAt > this.timings.startMs) {
      this.fail(live, 'network', true, 'the SDK did not start in time');
    } else if (live.status === 'running' && now - live.lastFrameAt > this.timings.idleMs) {
      this.fail(live, 'low-fps', true, 'no video frames arrived');
    }
  }

  private fail(live: Live, reason: CameraFailure | 'unsupported', retryable: boolean, detail: string): void {
    if (live.ended) return;
    this.log(`[signals] ${reason}: ${redact(detail, this.key)}${reason === 'low-fps' ? ` Camera: ${live.camera}.` : ''}`);
    live.peer.send(reason === 'unsupported' ? { type: 'failure', reason, retryable: false } : { type: 'failure', reason, retryable });
    void this.end(live).then(() => live.peer.send({ type: 'status', status: 'off' }));
  }

  private async end(live: Live): Promise<void> {
    if (live.ended) return;
    live.ended = true;
    clearInterval(live.watchdog);
    if (this.live === live) this.live = null;
    const sdk = live.sdk;
    if (!sdk) return;
    if (!await settle(this.dismiss(sdk), this.timings.teardownMs)) this.log('[signals] the SDK is slow to stop');
  }

  /** stopAsync drains the graph and destroy joins its threads. destroy waits for a pending stop by itself. */
  private dismiss(sdk: SdkLike): Promise<void> {
    const stopped = Promise.resolve().then(() => sdk.stopAsync()).catch(() => undefined);
    const down = stopped.then(() => sdk.destroy()).catch((error: unknown) => {
      this.log(`[signals] teardown: ${redact(String(error), this.key)}`);
    });
    const teardown: Promise<void> = down.then(() => { if (this.teardown === teardown) this.teardown = null; });
    this.teardown = teardown;
    return teardown;
  }
}
