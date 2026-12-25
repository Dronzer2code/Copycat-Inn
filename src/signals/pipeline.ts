/** Turns backend messages into SignalState. Used for the live camera and for replays; it never makes up a value. */
import type { CameraMessage, RawSignalPacket, SignalEvent, SignalState } from '../shared/contracts.ts';
import { BreathTracker } from './breath.ts';
import { FaceTracker } from './face.ts';
import { HintKeeper, type Trouble } from './hints.ts';
import { idleState } from './state.ts';
import { TUNING } from './tuning.ts';

interface Neutral { fromMs: number; durationMs: number; resolve: () => void; reject: (e: Error) => void }

export class SignalPipeline {
  readonly state: SignalState;
  private readonly breath = new BreathTracker();
  private readonly face = new FaceTracker();
  private readonly hints = new HintKeeper();
  private events: SignalEvent[] = [];
  private running = false;
  private begun = false;
  private faceSeenMs = -Infinity;
  private firstFaceMs: number | null = null;
  private smileSeenMs = -Infinity;
  private updatedMs: number | null = null;
  private pulse: { bpm: number; atMs: number } | null = null;
  private neutral: Neutral | null = null;

  constructor(source: 'camera' | 'replay') {
    this.state = idleState(source);
    this.state.tracking = 'starting';
  }

  /** `nowMs` is the arrival time on the same clock as the samples. Failures are the hub's business. */
  ingest(message: CameraMessage, nowMs: number): void {
    if (message.type === 'status') this.running ||= message.status === 'running';
    else if (message.type === 'validation') this.hints.validation(message.code, nowMs);
    else if (message.type === 'packet') this.packet(message.packet, nowMs);
  }

  private packet(raw: RawSignalPacket, nowMs: number): void {
    this.running = true;
    const p = tidy(raw, nowMs + 500);
    if (this.face.ingest(p, nowMs)) {
      this.faceSeenMs = nowMs;
      this.firstFaceMs ??= nowMs;
    }
    this.breath.cadence.arrive(p.chest.at(-1)?.tMs, nowMs);
    for (const s of p.chest) {
      const breath = this.breath.push(s.tMs, s.value);
      if (breath) this.events.push(breath);
    }
    for (const s of p.pulse) {
      if (s.stable && s.value >= TUNING.pulse.minBpm && s.value <= TUNING.pulse.maxBpm) this.pulse = { bpm: s.value, atMs: nowMs };
    }
  }

  /** Typical time from a frame to its result, or null before the first result. */
  get delayMs(): number | null { return this.face.delayMs ?? this.breath.cadence.delayMs; }

  update(nowMs: number): void {
    const dtMs = this.updatedMs === null ? 0 : Math.min(250, Math.max(0, nowMs - this.updatedMs));
    this.updatedMs = nowMs;
    const { state, breath, face } = this;
    face.update(nowMs, dtMs);

    const late = face.late || breath.cadence.late;
    // Data that is too old to mirror pauses play like no data at all, but the hint says which it is.
    const arriving = nowMs - this.faceSeenMs < TUNING.cadence.interruptionMs;
    const seen = face.seen(nowMs);
    if (face.smileReadable(nowMs)) this.smileSeenMs = nowMs;
    if (!breath.fresh(nowMs)) breath.expire();
    const warm = this.firstFaceMs !== null && (breath.ready || nowMs - this.firstFaceMs >= TUNING.warmupMs);
    if (seen && warm) this.begun = true;
    if (!this.running) state.tracking = 'starting';
    else if (this.begun) state.tracking = seen ? 'ok' : 'lost';
    else state.tracking = 'warming';

    const chestMissing = seen && this.firstFaceMs !== null && nowMs - this.firstFaceMs > TUNING.hint.chestStaleMs
      && (breath.lastMs === null || nowMs - breath.lastMs > TUNING.hint.chestStaleMs);
    const trouble: Trouble = late && arriving ? 'late'
      : state.tracking === 'lost' ? 'lost'
        : chestMissing ? 'chest'
          : seen && nowMs - this.smileSeenMs > TUNING.hint.chestStaleMs ? 'smile' : null;
    state.hint = this.running ? this.hints.current(nowMs, trouble) : null;
    state.breath.ready = breath.ready;
    state.breath.level = breath.level;
    state.breath.phase = breath.phase;
    state.smile = face.smile;
    state.surprise = face.surprise;
    state.talking = face.talking;
    state.eyesClosed = seen && face.eyes.eyesClosed(nowMs);
    state.pulseBpm = this.pulse && nowMs - this.pulse.atMs < TUNING.pulse.keepMs ? this.pulse.bpm : null;
    for (const _ of face.eyes.blinks.splice(0)) this.events.push({ type: 'blink' });
    this.watchNeutral(nowMs);
  }

  drain(): SignalEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** Learns the resting face. Rejects when the face was not visible for long enough to learn anything. */
  captureNeutral(durationMs: number, nowMs: number): Promise<void> {
    this.neutral?.reject(new Error('replaced'));
    this.face.beginNeutral();
    return new Promise((resolve, reject) => { this.neutral = { fromMs: nowMs, durationMs, resolve, reject }; });
  }

  private watchNeutral(nowMs: number): void {
    const n = this.neutral;
    if (!n || nowMs - n.fromMs < n.durationMs) return;
    const enough = this.face.neutralSamples >= TUNING.face.neutralMinSamples;
    if (!enough && nowMs - n.fromMs < n.durationMs + TUNING.face.neutralGraceMs) return;
    this.neutral = null;
    if (this.face.endNeutral()) n.resolve();
    else n.reject(new Error('no-face'));
  }

  dispose(): void {
    this.neutral?.reject(new Error('stopped'));
    this.neutral = null;
  }
}

const byTime = (a: { tMs: number }, b: { tMs: number }) => a.tMs - b.tMs;

/** Sorts each list and drops samples from the future. Samples older than ones already used are dropped by the trackers. */
function tidy(p: RawSignalPacket, latestMs: number): RawSignalPacket {
  const clean = <S extends { tMs: number }>(list: S[]): S[] => list.filter((s) => s.tMs <= latestMs).sort(byTime);
  return {
    sentAtMs: p.sentAtMs,
    chest: clean(p.chest), breathRate: clean(p.breathRate), pulse: clean(p.pulse),
    happy: clean(p.happy), surprise: clean(p.surprise),
    blinking: clean(p.blinking), talking: clean(p.talking), eyeOpen: clean(p.eyeOpen),
  };
}
