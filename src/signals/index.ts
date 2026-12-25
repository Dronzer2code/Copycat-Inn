/** The one place the game reads the player from: live camera, Paw Mode or a recorded replay. */
import type { CameraMessage, SignalEvent, SignalHub, SignalState } from '../shared/contracts.ts';
import { CameraLink, SignalError, type CameraEvents, type FailureReason } from './camera.ts';
import { bindPawKeys, PawSource } from './paw.ts';
import { SignalPipeline } from './pipeline.ts';
import { BreathRecorder } from './recorder.ts';
import { idleState } from './state.ts';

export { SignalError, type FailureReason } from './camera.ts';
export interface FrameStats { fps: number; width: number; height: number }

/** Backend messages with their arrival time, in milliseconds from the start of the recording. */
export type Recording = readonly { atMs: number; message: CameraMessage }[];

export interface CopycatSignalHub extends SignalHub {
  /** Why the camera stopped by itself, or null. Set while `source` is 'camera' and `tracking` is 'off'. */
  readonly failure: FailureReason | null;
  /** Typical time from a camera frame to its result, in milliseconds. Null before the first result. */
  readonly delayMs: number | null;
  /** What the camera worker really sends. Null until measured. */
  readonly frames: FrameStats | null;
  /** Plays recorded backend messages through the same processing as the camera. `source` is 'replay'. */
  useReplay(recording: Recording): void;
}

interface Link { readonly stream: MediaStream | null; close(): void }
export interface HubDeps {
  now?: () => number;
  openCamera?: (events: CameraEvents) => Promise<Link>;
  /** Sees every camera message before processing. For the signal check page. */
  tap?: (message: CameraMessage) => void;
  /** Where Paw Mode keys are read from. Null for none. */
  keys?: Window | null;
}

/** Counted from the moment the camera is open, so a permission prompt can take as long as it takes. */
const START_LIMIT_MS = 45_000;

type Active =
  | { kind: 'none' }
  | { kind: 'paw'; paw: PawSource; unbind: () => void }
  | { kind: 'camera'; pipeline: SignalPipeline }
  | { kind: 'replay'; pipeline: SignalPipeline; recording: Recording; next: number; startMs: number | null };

class Hub implements CopycatSignalHub {
  failure: FailureReason | null = null;
  frames: FrameStats | null = null;
  dim = false;
  gain = 1;
  private active: Active = { kind: 'none' };
  private idle: SignalState = idleState();
  private link: Link | null = null;
  private readonly recorder = new BreathRecorder();
  private abortStart: ((error: SignalError) => void) | null = null;
  private lastUpdateMs = 0;
  private readonly now: () => number;
  private readonly openCamera: (events: CameraEvents) => Promise<Link>;
  private readonly keys: Window | null;
  private readonly tap: ((message: CameraMessage) => void) | undefined;

  constructor(deps: HubDeps) {
    this.now = deps.now ?? (() => performance.now());
    this.openCamera = deps.openCamera ?? ((events) => CameraLink.open(events));
    this.keys = deps.keys === undefined ? (typeof window === 'undefined' ? null : window) : deps.keys;
    this.tap = deps.tap;
  }

  get state(): SignalState {
    const a = this.active;
    return a.kind === 'none' ? this.idle : a.kind === 'paw' ? a.paw.state : a.pipeline.state;
  }

  get delayMs(): number | null {
    const a = this.active;
    return a.kind === 'camera' || a.kind === 'replay' ? a.pipeline.delayMs : null;
  }

  get stream(): MediaStream | null { return this.link?.stream ?? null; }

  /** Resolves once the camera delivers frames and the backend is measuring. Rejects with a SignalError that carries `reason`. */
  async useCamera(): Promise<void> {
    this.reset();
    const active: Active = { kind: 'camera', pipeline: new SignalPipeline('camera') };
    this.active = active;
    /** False once the player chose something else, or this camera failed. */
    const current = (): boolean => this.active === active;
    let started!: () => void;
    let failed!: (error: SignalError) => void;
    const running = new Promise<void>((resolve, reject) => { started = resolve; failed = reject; });
    this.abortStart = failed;
    let picture = false;
    let measuring = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const progress = (): void => { if (picture && measuring) started(); };
    const opening = this.openCamera({
      opened: () => { timer = setTimeout(() => failed(new SignalError('network')), START_LIMIT_MS); },
      picture: () => { picture = true; progress(); },
      frames: (stats) => { if (current()) this.frames = stats; },
      light: ({ dim, gain }) => { if (current()) { this.dim = dim; this.gain = gain; } },
      message: (message) => {
        if (!current()) return;
        this.tap?.(message);
        active.pipeline.ingest(message, this.now());
        if (message.type === 'status' && message.status === 'running') { measuring = true; progress(); }
      },
      failed: (error) => {
        failed(error);
        if (current()) this.cameraDied(error.reason);
      },
    }).then((link) => {
      // The player may answer the permission prompt after moving on.
      if (current()) this.link = link;
      else link.close();
    });
    try {
      // `running` alone can reject while the prompt is still open; success needs both.
      await Promise.race([Promise.all([opening, running]), running.then(() => opening)]);
    } catch (error) {
      const known = error instanceof SignalError ? error : new SignalError('unknown');
      if (current()) this.cameraDied(known.reason);
      throw known;
    } finally {
      clearTimeout(timer);
      if (this.abortStart === failed) this.abortStart = null;
    }
  }

  private cameraDied(reason: FailureReason): void {
    this.closeActive();
    this.failure = reason;
    this.active = { kind: 'none' };
    this.idle = idleState('camera');
  }

  usePaw(): void {
    this.reset();
    const paw = new PawSource();
    this.active = { kind: 'paw', paw, unbind: this.keys ? bindPawKeys(paw, this.keys) : () => undefined };
  }

  useReplay(recording: Recording): void {
    this.reset();
    this.active = { kind: 'replay', pipeline: new SignalPipeline('replay'), recording, next: 0, startMs: null };
  }

  setPaw(input: Parameters<SignalHub['setPaw']>[0]): void {
    if (this.active.kind === 'paw') this.active.paw.setButtons(input);
  }

  pawBlink(): void {
    if (this.active.kind === 'paw') this.active.paw.blink();
  }

  async stop(): Promise<void> { this.reset(); }

  private reset(): void {
    this.abortStart?.(new SignalError('unknown'));
    this.abortStart = null;
    this.closeActive();
    this.failure = null;
    this.frames = null;
    this.active = { kind: 'none' };
    this.idle = idleState();
  }

  private closeActive(): void {
    this.dim = false;
    this.gain = 1;
    const a = this.active;
    if (a.kind === 'paw') a.unbind();
    else if (a.kind !== 'none') a.pipeline.dispose();
    this.link?.close();
    this.link = null;
  }

  update(nowMs: number): void {
    this.lastUpdateMs = nowMs;
    const a = this.active;
    if (a.kind === 'none') return;
    if (a.kind === 'paw') {
      a.paw.update(nowMs);
    } else {
      if (a.kind === 'replay') this.playReplay(a, nowMs);
      a.pipeline.update(nowMs);
    }
    const { breath, tracking } = this.state;
    if (breath.ready && tracking === 'ok') this.recorder.add(nowMs, breath.level);
  }

  private playReplay(a: Extract<Active, { kind: 'replay' }>, nowMs: number): void {
    const start = a.startMs ??= nowMs;
    for (let item = a.recording[a.next]; item && start + item.atMs <= nowMs; item = a.recording[++a.next]) {
      a.pipeline.ingest(shifted(item.message, start), start + item.atMs);
    }
  }

  drainEvents(): SignalEvent[] {
    const a = this.active;
    return a.kind === 'none' ? [] : a.kind === 'paw' ? a.paw.drain() : a.pipeline.drain();
  }

  captureNeutral(durationMs: number): Promise<void> {
    const a = this.active;
    if (a.kind === 'none') return Promise.reject(new Error('stopped'));
    // Paw Mode has no resting face to learn.
    return a.kind === 'paw' ? Promise.resolve() : a.pipeline.captureNeutral(durationMs, this.lastUpdateMs);
  }

  beginRecording(): void { this.recorder.begin(); }
  endRecording(samples: number): number[] { return this.recorder.end(samples); }
}

/** Recorded sample times count from the start of the recording; this moves them to the present. */
function shifted(message: CameraMessage, byMs: number): CameraMessage {
  if (message.type !== 'packet') return message;
  const p = message.packet;
  const move = <S extends { tMs: number }>(list: S[]): S[] => list.map((s) => ({ ...s, tMs: s.tMs + byMs }));
  return {
    type: 'packet',
    packet: {
      sentAtMs: p.sentAtMs + byMs,
      chest: move(p.chest), breathRate: move(p.breathRate), pulse: move(p.pulse), happy: move(p.happy),
      surprise: move(p.surprise), blinking: move(p.blinking), talking: move(p.talking), eyeOpen: move(p.eyeOpen),
    },
  };
}

export function createSignalHub(deps: HubDeps = {}): CopycatSignalHub {
  return new Hub(deps);
}
