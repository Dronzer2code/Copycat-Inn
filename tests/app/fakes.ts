/** Small stand-ins for the other modules. Used by tests/app only. */
import type {
  AudioView, GameCommand, GameEvent, GameSim, GameSnapshot, GuestSnapshot, ScreenId, SignalEvent, SignalHub, SignalState, StudyState,
  WorldView,
} from '../../src/shared/contracts.ts';
import type { Dialog, NightModel, ScreenContext, SetupModel, StudyModel, UiPort } from '../../src/app/ports.ts';

export function signal(patch: Partial<SignalState> = {}): SignalState {
  return {
    source: 'none', tracking: 'off', hint: null, breath: { ready: false, level: 0, phase: 'none' },
    smile: 0, surprise: 0, eyesClosed: false, talking: false, pulseBpm: null, ...patch,
  };
}

export class FakeHub implements SignalHub {
  state = signal();
  stream: MediaStream | null = null;
  updates: number[] = [];
  queue: SignalEvent[] = [];
  paw: Record<string, boolean> = {};
  stops = 0;
  recording = false;
  skyline: number[] = [0.2, 0.8];
  /** Resolves or rejects the pending useCamera(). */
  camera: { resolve: () => void; reject: (e: unknown) => void } | null = null;
  neutral: (() => void) | null = null;
  failNeutral: (() => void) | null = null;

  drainEvents(): SignalEvent[] { return this.queue.splice(0); }
  update(nowMs: number): void { this.updates.push(nowMs); }
  useCamera(): Promise<void> {
    this.state = signal({ source: 'camera', tracking: 'starting' });
    return new Promise((resolve, reject) => { this.camera = { resolve, reject }; });
  }
  usePaw(): void { this.state = signal({ source: 'paw', tracking: 'ok', breath: { ready: true, level: 0, phase: 'pause' } }); }
  setPaw(input: Record<string, boolean>): void { Object.assign(this.paw, input); }
  pawBlink(): void { this.queue.push({ type: 'blink' }); }
  stop(): Promise<void> { this.stops++; this.state = signal(); return Promise.resolve(); }
  captureNeutral(): Promise<void> { return new Promise((resolve, reject) => { this.neutral = resolve; this.failNeutral = () => reject(new Error('no face')); }); }
  beginRecording(): void { this.recording = true; }
  endRecording(): number[] { this.recording = false; return this.skyline; }
}

export function guest(patch: Partial<GuestSnapshot> & Pick<GuestSnapshot, 'id'>): GuestSnapshot {
  return {
    phase: 'awake', room: null, walk: 0, sleepiness: 0, uncurl: 1,
    mirror: { smile: 0, breath: 0, eyesClosed: 0, surprise: 0 }, giggling: false, gag: null, copy: null, ...patch,
  };
}

export function snapshot(patch: Partial<GameSnapshot> = {}): GameSnapshot {
  return { night: 1, timeS: 0, frozen: false, guests: [], attending: null, roomOf: {}, allAsleep: false, lightsOut: null, result: null, ...patch };
}

export class FakeSim implements GameSim {
  snapshot = snapshot();
  commands: GameCommand[] = [];
  steps: SignalState[] = [];
  seen: SignalEvent[] = [];
  next: GameEvent[] = [];
  dispatch(cmd: GameCommand): void { this.commands.push(cmd); }
  step(s: SignalState, events: readonly SignalEvent[]): GameEvent[] {
    this.steps.push(s);
    this.seen.push(...events);
    return this.next.splice(0);
  }
}

export class FakeView implements WorldView {
  screens: ScreenId[] = [];
  skylines: (readonly number[])[] = [];
  handled: GameEvent[] = [];
  under: ReturnType<WorldView['pick']> = null;
  hover: unknown = null;
  load(): Promise<void> { return Promise.resolve(); }
  setScreen(s: ScreenId): void { this.screens.push(s); }
  setSettings(): void { /* fake */ }
  setSkyline(v: readonly number[]): void { this.skylines.push(v); }
  handle(e: readonly GameEvent[]): void { this.handled.push(...e); }
  study: StudyState | null = null;
  setStudy(s: StudyState): void { this.study = s; }
  render(_s: GameSnapshot | null): void { /* fake */ }
  pick(): ReturnType<WorldView['pick']> { return this.under; }
  anchor(): { x: number; y: number } | null { return { x: 10, y: 10 }; }
  setHover(t: unknown): void { this.hover = t; }
  capturePostcard(): Promise<Uint8Array> { return Promise.resolve(new Uint8Array([1])); }
  resize(_w: number, _h: number): void { /* fake */ }
  stats(): ReturnType<WorldView['stats']> { return { fps: 60, drawCalls: 0, triangles: 0, pixelRatio: 1 }; }
  dispose(): void { /* fake */ }
}

export class FakeAudio implements AudioView {
  handled: GameEvent[] = [];
  unlock(): Promise<void> { return Promise.resolve(); }
  setSettings(): void { /* fake */ }
  setScreen(): void { /* fake */ }
  handle(e: readonly GameEvent[]): void { this.handled.push(...e); }
  study: StudyState | null = null;
  bells: string[] = [];
  setStudy(s: StudyState, bell?: string): void { this.study = s; if (bell) this.bells.push(bell); }
  update(): void { /* fake */ }
}

export class FakeUi implements UiPort {
  screen: ScreenId | null = null;
  ctx: ScreenContext | null = null;
  dialog: Dialog | null = null;
  setup: SetupModel | null = null;
  night: NightModel | null = null;
  source = 'none';
  said: string[] = [];
  toasts: string[] = [];
  card = '';
  setScreen(s: ScreenId, ctx: ScreenContext): void { this.screen = s; this.ctx = ctx; }
  setNight(m: NightModel): void { this.night = m; }
  setSetup(m: SetupModel): void { this.setup = m; }
  setLightsOut(): void { /* fake */ }
  study: StudyModel | null = null;
  setStudy(m: StudyModel): void { this.study = m; }
  setDialog(d: Dialog | null): void { this.dialog = d; }
  setSource(s: 'none' | 'camera' | 'paw'): void { this.source = s; }
  setSettings(): void { /* fake */ }
  feedback(text: string): void { this.toasts.push(text); }
  announce(text: string): void { this.said.push(text); }
  postcard(s: string): void { this.card = s; }
}
