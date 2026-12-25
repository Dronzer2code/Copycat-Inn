/**
 * Binding contract between signals, sim, render, ui and audio.
 * Owned by the integrator: other agents import from here and do not edit it.
 */

// ---------- ids ----------

export type GuestId = 'pip' | 'bramble' | 'olive' | 'tofu' | 'mochi';
export type RoomId = 'hearth' | 'pantry' | 'moon' | 'quilt' | 'attic';
export type NightId = 1 | 2 | 3;
export type ScreenId =
  | 'title' | 'consent' | 'setup' | 'night' | 'lightsOut' | 'morning' | 'guestbook'
  /** Snow Day: the guests play outside while the player studies. Nothing to control, camera off. */
  | 'snowday';

export const ROOM_ADJACENCY: Readonly<Record<RoomId, readonly RoomId[]>> = {
  moon: ['quilt'],
  quilt: ['moon', 'attic', 'hearth'],
  attic: ['quilt', 'pantry'],
  hearth: ['quilt', 'pantry'],
  pantry: ['hearth', 'attic'],
};

export const NIGHT_GUESTS: Readonly<Record<NightId, readonly GuestId[]>> = {
  1: ['pip', 'bramble', 'olive'],
  2: ['bramble', 'tofu', 'pip', 'olive'],
  3: ['tofu', 'olive', 'mochi', 'bramble', 'pip'],
};

// ---------- Node backend <-> browser (WebSocket, path /signals) ----------

export type CameraFailure =
  | 'no-key' | 'auth' | 'credits' | 'network' | 'no-camera' | 'camera-busy'
  | 'low-fps' | 'metric-not-authorized' | 'unsupported' | 'unknown';

export interface TimedValue { tMs: number; value: number; stable: boolean }

/** Decoded SDK output. All tMs values are on the browser clock used to stamp the frames (performance.now()). */
export interface RawSignalPacket {
  sentAtMs: number;
  chest: TimedValue[];
  breathRate: TimedValue[];
  pulse: TimedValue[];
  happy: TimedValue[];
  surprise: TimedValue[];
  blinking: { tMs: number; detected: boolean; stable: boolean }[];
  talking: { tMs: number; detected: boolean; stable: boolean }[];
  /** Mean eyelid opening divided by eye width, computed on the server from landmarks. */
  eyeOpen: TimedValue[];
}

/** Server -> browser, JSON text frames. */
export type CameraMessage =
  | { type: 'status'; status: 'off' | 'starting' | 'running' | 'stopping' }
  | { type: 'validation'; code: number; hint: string }
  | { type: 'packet'; packet: RawSignalPacket }
  | { type: 'failure'; reason: CameraFailure; retryable: boolean };

/** Browser -> server, JSON text frames. Video frames are binary messages, see FRAME_HEADER_BYTES. */
export type ClientMessage =
  | { type: 'start' } | { type: 'stop' }
  /** Numbers for the server's log, so a camera problem can be explained. Never image content. */
  | { type: 'camera'; note: string };

/**
 * Binary video frame: a 16-byte little-endian header, then tightly packed pixels.
 * 0: u8 SDK PixelFormat (4 = NV12, 2 = RGBA), 1: u8 zero, 2: u16 width, 4: u16 height,
 * 6: u16 stride of the first plane, 8: f64 capture time in microseconds (strictly increasing).
 * The server passes it to sendFrame() and keeps no copy.
 */
export const FRAME_HEADER_BYTES = 16;

/** GET /api/health. The API key itself is never sent to the browser. */
export interface Health { ok: true; hasKey: boolean; sdkVersion: string }

// ---------- signals ----------

export type SignalSource = 'none' | 'camera' | 'paw' | 'replay';
export type Tracking = 'off' | 'starting' | 'warming' | 'ok' | 'lost';

export interface SignalState {
  source: SignalSource;
  tracking: Tracking;
  /** Short player-facing hint, or null when all is well. */
  hint: string | null;
  breath: {
    ready: boolean;
    /** 0 = empty, 1 = full, relative to the player's own recent range. */
    level: number;
    phase: 'inhale' | 'exhale' | 'pause' | 'none';
  };
  /** 0..1, relative to the player's neutral face. */
  smile: number;
  surprise: number;
  eyesClosed: boolean;
  talking: boolean;
  /** Null until a stable reading exists. Never invented. */
  pulseBpm: number | null;
}

export type SignalEvent =
  | { type: 'blink' }
  /** pace: 1 = as slow as or slower than the player's norm, 0 = rushed. */
  | { type: 'breath'; depth: number; durationMs: number; pace: number };

export interface SignalHub {
  readonly state: SignalState;
  /** Live camera stream for the setup preview. Null when the camera is off. */
  readonly stream: MediaStream | null;
  /** True while the camera has too little light. The page then lights the player's face with a bright frame. */
  readonly dim?: boolean;
  /** How much the picture is brightened before measuring. The preview shows the same. */
  readonly gain?: number;
  /** Events since the previous call. Call once per sim step. */
  drainEvents(): SignalEvent[];
  update(nowMs: number): void;
  useCamera(): Promise<void>;
  usePaw(): void;
  /**
   * Paw Mode input for on-screen buttons. Keys do the same: hold Space = breathe in (release = out),
   * hold S = smile, tap B = blink, hold E = close eyes, hold W = surprise. Ignored unless source is 'paw'.
   */
  setPaw(input: Partial<{ inhale: boolean; smile: boolean; eyesClosed: boolean; surprise: boolean }>): void;
  pawBlink(): void;
  stop(): Promise<void>;
  captureNeutral(durationMs: number): Promise<void>;
  /** Normalised breath levels recorded since beginRecording, for the skyline. */
  beginRecording(): void;
  endRecording(samples: number): number[];
}

// ---------- simulation ----------

export type GuestPhase =
  | 'away' | 'knocking' | 'choosing' | 'walking' | 'awake' | 'drowsy' | 'asleep';

export type CopyFace = 'smile' | 'blink' | 'breath' | 'eyesClosed';

export interface GuestSnapshot {
  id: GuestId;
  phase: GuestPhase;
  room: RoomId | null;
  /** 0..1 progress of the current walk. */
  walk: number;
  sleepiness: number;
  /** pip only: 0 = tight ball, 1 = fully uncurled. Others always 1. */
  uncurl: number;
  /** What the guest's face and body should show now, already including contagion. */
  mirror: { smile: number; breath: number; eyesClosed: number; surprise: number };
  giggling: boolean;
  /** tofu only. index 0..2, t 0..1 */
  gag: { index: number; t: number } | null;
  /** mochi only. */
  copy: { sequence: CopyFace[]; step: number; showing: boolean } | null;
}

export interface GameSnapshot {
  night: NightId;
  timeS: number;
  /** True while tracking is not ok and progress waits. Never true in Lights Out, which finishes unaided. */
  frozen: boolean;
  guests: GuestSnapshot[];
  attending: GuestId | null;
  roomOf: Partial<Record<RoomId, GuestId>>;
  allAsleep: boolean;
  lightsOut: { progress: number; chimed: boolean } | null;
  result: NightResult | null;
}

export interface NightResult {
  night: NightId;
  stars: 1 | 2 | 3;
  strayGiggles: number;
  goodNeighbours: number;
  keepsakes: GuestId[];
}

export type GameCommand =
  | { type: 'startNight'; night: NightId; seed: number }
  | { type: 'openDoor' }
  | { type: 'assignRoom'; guest: GuestId; room: RoomId }
  | { type: 'attend'; guest: GuestId | null }
  | { type: 'beginLightsOut' };

export type GameEvent =
  | { type: 'knock'; guest: GuestId }
  | { type: 'roomAssigned'; guest: GuestId; room: RoomId }
  | { type: 'arrived'; guest: GuestId; room: RoomId }
  | { type: 'caught'; guest: GuestId; what: 'smile' | 'blink' | 'breath' | 'eyesClosed' }
  | { type: 'uncurled' }
  | { type: 'gagStart'; index: number }
  | { type: 'gagSurvived'; index: number }
  | { type: 'gagFailed'; index: number }
  | { type: 'copyShow'; face: CopyFace }
  | { type: 'copyOk'; step: number }
  | { type: 'copyMiss'; step: number }
  | { type: 'giggleSpread'; from: GuestId; to: GuestId }
  | { type: 'drowsy'; guest: GuestId }
  /** falseEnding: the guest woke itself up as a gag, nobody is to blame. */
  | { type: 'stirred'; guest: GuestId; reason?: 'giggle' | 'falseEnding' }
  | { type: 'asleep'; guest: GuestId }
  | { type: 'innHop' }
  | { type: 'allAsleep' }
  | { type: 'chime' }
  | { type: 'morning'; result: NightResult };

export interface GameSim {
  readonly snapshot: GameSnapshot;
  dispatch(cmd: GameCommand): void;
  /** Advance by exactly 1/30 s. */
  step(signal: SignalState, events: readonly SignalEvent[]): GameEvent[];
}

// ---------- presentation ----------

export interface Settings { muted: boolean; volume: number; reducedMotion: boolean }

// ---------- Snow Day (study timer) ----------

/** The app owns the time. World and sound only show it. */
export interface StudyState {
  /** ready: the timer is being set. */
  phase: 'ready' | 'focus' | 'break';
  /** False while paused, and always in 'ready'. */
  running: boolean;
  /** 0..1 of the current phase that has passed. 0 in 'ready'. */
  progress: number;
  /** Seconds left in this phase. In 'ready': the focus length being set, so the big clock follows the steppers. */
  remainingS: number;
  /** 1-based focus round. During a break: the round that was just finished. Each round builds one snowman. */
  round: number;
}

export interface WorldView {
  load(onProgress: (fraction: number) => void): Promise<void>;
  setScreen(screen: ScreenId): void;
  setSettings(s: Settings): void;
  /** Skyline values 0..1 used for the morning mountains. */
  setSkyline(values: readonly number[]): void;
  handle(events: readonly GameEvent[]): void;
  /** Call every frame on 'snowday'. The guests cheer by themselves when the phase changes. */
  setStudy(study: StudyState): void;
  render(snapshot: GameSnapshot | null, signal: SignalState, dtS: number): void;
  /** What is under the pointer, in CSS pixels. */
  pick(x: number, y: number): { guest?: GuestId; room?: RoomId; door?: boolean } | null;
  /** Screen position above a guest or room, for DOM labels. Null when off screen. */
  anchor(target: { guest: GuestId } | { room: RoomId } | { door: true }): { x: number; y: number } | null;
  setHover(target: { guest?: GuestId; room?: RoomId; door?: boolean } | null): void;
  capturePostcard(title: string): Promise<Uint8Array>;
  resize(width: number, height: number): void;
  stats(): { fps: number; drawCalls: number; triangles: number; pixelRatio: number };
  dispose(): void;
}

export interface AudioView {
  unlock(): Promise<void>;
  setSettings(s: Settings): void;
  setScreen(screen: ScreenId): void;
  handle(events: readonly GameEvent[]): void;
  /**
   * Lofi for 'snowday'. On that screen sound MUST go on while the tab is hidden, when update() is not called.
   * bell is set once, on the call where a phase ends by itself.
   */
  setStudy(study: StudyState, bell?: 'focusDone' | 'breakDone'): void;
  update(snapshot: GameSnapshot | null, signal: SignalState, dtS: number): void;
}

// ---------- module entry points ----------
// src/signals/index.ts  export function createSignalHub(): SignalHub
// src/sim/index.ts      export function createSim(): GameSim
// src/render/index.ts   export function createWorldView(canvas: HTMLCanvasElement): WorldView
// src/audio/index.ts    export function createAudio(): AudioView
// src/app/main.ts       wires everything, owns the loop, the screens and saving
