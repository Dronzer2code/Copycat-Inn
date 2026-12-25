/** Opens the camera and its worker. Frames stay in the worker; this thread only sees small messages. */
import type { CameraFailure, CameraMessage, Health } from '../shared/contracts.ts';
import { isDim, shortExposure, SLOW_FPS } from './light.ts';
import type { FromWorker, ToWorker } from './worker-protocol.ts';

/**
 * Reasons the shared contract does not have yet. `denied`: the player refused the browser's camera prompt.
 * `no-picture`: a camera was opened, but it stopped or stayed silent before its first frame.
 * `browser`: this browser has no MediaStreamTrackProcessor to read frames with.
 * `slow-camera`: the camera itself delivers too few pictures a second, nearly always because of dim light.
 * `unsupported`: the SDK has no native build that loads on this computer.
 */
export type FailureReason = CameraFailure | 'denied' | 'no-picture' | 'slow-camera' | 'browser' | 'unsupported';

export class SignalError extends Error {
  readonly reason: FailureReason;
  readonly retryable: boolean;
  constructor(reason: FailureReason, retryable = true, cause?: unknown) {
    super(reason, { cause });
    this.name = 'SignalError';
    this.reason = reason;
    this.retryable = retryable;
  }
}

interface FrameSource { readable: ReadableStream<VideoFrame> }
type FrameSourceClass = new (init: { track: MediaStreamTrack; maxBufferSize?: number }) => FrameSource;

export interface CameraEvents {
  /** The player allowed the camera and it is open. */
  opened(): void;
  /** The camera really delivers frames. Before this, an open camera proves nothing. */
  picture(): void;
  frames(stats: { fps: number; width: number; height: number }): void;
  /** Whether the player needs more light, and how much the picture is being brightened. Repeated about once a second. */
  light?(light: { dim: boolean; gain: number }): void;
  message(message: CameraMessage): void;
  /** Once, when the camera or the connection ends without being asked to. */
  failed(error: SignalError): void;
}

/**
 * 640x480 straight from the camera. At 1280x720 a laptop could pass on only 12 to 20 pictures a second next to the game,
 * and the SDK gives up below 20; at this size it is a steady 30 (measured 2026-12-25).
 */
const VIDEO: MediaTrackConstraints = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' };
const VIDEO_CHOICES: readonly MediaTrackConstraints[] = [VIDEO, {}];

const FIRST_PICTURE_MS = 10_000;
/**
 * Set when a camera died before its first frame. If the browser's own capture process crashed, the browser then lists
 * no cameras at all until it is restarted, and "no camera found" would send the player looking for the wrong problem.
 */
let diedSilently = false;

function cameraError(error: unknown): SignalError {
  switch ((error as { name?: string } | null)?.name) {
    case 'NotAllowedError': case 'SecurityError': return new SignalError('denied');
    case 'NotFoundError': case 'OverconstrainedError': return new SignalError(diedSilently ? 'no-picture' : 'no-camera', true, error);
    case 'NotReadableError': case 'AbortError': return new SignalError('camera-busy');
    default: return new SignalError('unknown');
  }
}

async function openStream(): Promise<MediaStream> {
  if (!navigator.mediaDevices) throw new SignalError('no-camera', false);
  let last: unknown;
  for (const video of VIDEO_CHOICES) {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: false, video });
    } catch (error) {
      last = error;
      const name = (error as { name?: string }).name;
      // Only a refused format is worth another try; asking again after "no" would nag.
      if (name !== 'OverconstrainedError' && name !== 'NotReadableError' && name !== 'AbortError') break;
    }
  }
  throw cameraError(last);
}

async function checkBackend(): Promise<void> {
  let health: Health;
  try {
    const res = await fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    health = await res.json() as Health;
    if (!res.ok || health.ok !== true) throw new Error('unhealthy');
  } catch {
    throw new SignalError('network');
  }
  if (!health.hasKey) throw new SignalError('no-key', false);
}

export class CameraLink {
  readonly stream: MediaStream;
  private readonly worker: Worker;
  private readonly events: CameraEvents;
  private readonly track: MediaStreamTrack;
  private closed = false;
  private hasPicture = false;
  private readonly pictureTimer: ReturnType<typeof setTimeout>;
  private lockTimer: ReturnType<typeof setTimeout> | undefined;
  private locked = false;
  private light: MediaTrackConstraintSet[] = [];
  /** Held to a short exposure so that a dim room cannot slow the camera down. */
  private short: MediaTrackConstraintSet | null = null;
  private slowSeconds = 0;
  private cameraFps = 30;
  private dim = false;

  /** Throws SignalError. The backend is checked first, so a missing key never causes a camera prompt. */
  static async open(events: CameraEvents): Promise<CameraLink> {
    const Source = (globalThis as { MediaStreamTrackProcessor?: FrameSourceClass }).MediaStreamTrackProcessor;
    if (!Source) throw new SignalError('browser', false);
    await checkBackend();
    const stream = await openStream();
    events.opened();
    try {
      return new CameraLink(stream, Source, events);
    } catch {
      for (const track of stream.getTracks()) track.stop();
      throw new SignalError('unknown');
    }
  }

  private constructor(stream: MediaStream, Source: FrameSourceClass, events: CameraEvents) {
    const track = stream.getVideoTracks()[0];
    if (!track) throw new Error('no video track');
    this.stream = stream;
    this.track = track;
    this.events = events;
    const frames = new Source({ track, maxBufferSize: 2 }).readable;
    this.worker = new Worker(new URL('./camera.worker.ts', import.meta.url), { type: 'module', name: 'camera' });
    this.worker.onmessage = ({ data }: MessageEvent<FromWorker>) => this.receive(data);
    this.worker.onerror = () => this.fail('unknown');
    track.addEventListener('ended', () => this.cameraGone('track ended'));
    this.pictureTimer = setTimeout(() => this.cameraGone('no frame in time'), FIRST_PICTURE_MS);
    const url = new URL('/signals', location.href);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    this.post({ type: 'open', url: url.href, frames, timeOrigin: performance.timeOrigin }, [frames as unknown as Transferable]);
  }

  private post(message: ToWorker, transfer: Transferable[] = []): void { this.worker.postMessage(message, transfer); }

  private receive(data: FromWorker): void {
    if (this.closed) return;
    if (data.type === 'closed') return this.fail('network');
    if (data.type === 'ended') return this.cameraGone(data.error);
    if (data.type === 'picture') {
      clearTimeout(this.pictureTimer);
      this.hasPicture = true;
      diedSilently = false;
      return this.events.picture();
    }
    if (data.type === 'frames') return this.events.frames(data);
    if (data.type === 'light') return this.watchSpeed(data.cameraFps, data.luma, data.gain);
    if (data.type === 'unreadable') return this.fail('unknown');
    const { message } = data;
    if (message.type === 'failure') {
      return this.fail(message.reason === 'low-fps' && this.cameraFps < SLOW_FPS ? 'slow-camera' : message.reason, message.retryable);
    }
    if (message.type === 'validation') this.watchLight(message.code);
    this.events.message(message);
  }

  /**
   * Auto-exposure shifts look like chest movement, so exposure is held still once the picture is good, as Presage's
   * own browser binding does. If the light changes for the worse it goes back to automatic.
   */
  private watchLight(code: number): void {
    // A short exposure is already fixed, and going back to automatic would slow the camera down again.
    if (this.short) return;
    if (code === 5 || code === 6) {
      clearTimeout(this.lockTimer);
      this.lockTimer = undefined;
      if (this.locked) this.setExposure('continuous');
    } else if (code === 0 && !this.locked) {
      this.lockTimer ??= setTimeout(() => { if (!this.closed) this.setExposure('manual'); }, 2500);
    }
  }

  private watchSpeed(cameraFps: number, luma: number | null, gain: number): void {
    this.cameraFps = cameraFps;
    this.slowSeconds = cameraFps < SLOW_FPS ? this.slowSeconds + 1 : 0;
    if (this.short && luma !== null && luma > 200) {
      // Somebody opened the curtains.
      this.short = null;
      this.setExposure('continuous');
      this.post({ type: 'exposure', state: 'auto' });
    } else if (!this.short && this.slowSeconds === 3) {
      this.short = shortExposure((this.track.getCapabilities?.() ?? {}) as Record<string, unknown>);
      this.post({ type: 'exposure', state: this.short ? 'short' : 'no control' });
      if (this.short) {
        clearTimeout(this.lockTimer);
        this.light = [this.short];
        this.constrain();
      }
    }
    this.dim = isDim(this.dim, cameraFps, luma);
    this.events.light?.({ dim: this.dim, gain });
  }

  private setExposure(mode: 'manual' | 'continuous'): void {
    this.lockTimer = undefined;
    this.locked = mode === 'manual';
    const can = (this.track.getCapabilities?.() ?? {}) as Record<string, unknown>;
    this.light = ['exposureMode', 'whiteBalanceMode']
      .filter((name) => Array.isArray(can[name]) && (can[name] as string[]).includes(mode))
      .map((name) => ({ [name]: mode }) as MediaTrackConstraintSet);
    // Many webcams offer neither; measuring still works in automatic.
    if (this.light.length > 0) this.constrain();
  }

  /** Each call replaces all earlier constraints, so size and light always go together. */
  private constrain(): void {
    this.track.applyConstraints({ ...VIDEO, advanced: this.light }).catch(() => undefined);
  }

  /** After a picture, a camera that ends was unplugged or switched off. Before one, it never worked. */
  private cameraGone(cause: unknown): void {
    if (this.closed) return;
    if (!this.hasPicture) diedSilently = true;
    this.fail(this.hasPicture ? 'no-camera' : 'no-picture', true, cause);
  }

  private fail(reason: FailureReason, retryable = true, cause?: unknown): void {
    if (this.closed) return;
    this.close();
    this.events.failed(new SignalError(reason, retryable, cause));
  }

  /** Releases the camera at once; the camera light goes off before anything else is waited for. */
  close(): void {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.lockTimer);
    clearTimeout(this.pictureTimer);
    // Some drivers keep manual exposure for the next app that opens the camera.
    if (this.locked || this.short) this.setExposure('continuous');
    for (const track of this.stream.getTracks()) track.stop();
    this.post({ type: 'stop' });
    // Long enough for the worker to say goodbye to the backend.
    setTimeout(() => this.worker.terminate(), 500);
  }
}
