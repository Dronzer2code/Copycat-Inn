/** The guided signal check, without any DOM: steps, timing and what counts as a pass. */
import type { CameraMessage, SignalEvent, SignalState } from '../../shared/contracts.ts';
import type { FrameStats } from '../index.ts';
import { breathDirection, type Hold } from './direction.ts';
import type { CheckReport } from './report.ts';

export type StepId = 'find' | 'rest' | 'smile' | 'blinks' | 'eyes' | 'open' | 'breath' | 'straight' | 'done';

const BLINKS = 5;
const BREATHS = 6;
const EYES_MS = 3000;
/** Levels the game itself acts on: a clear smile, and the most a straight face may show. */
const SMILING = 0.5;
const STRAIGHT = 0.35;
/** Time to read an instruction before it counts. */
const READ_MS = 1500;

/** Longest time per step. Some steps end sooner, once they have what they need. */
const LIMIT_MS: Readonly<Record<StepId, number>> = {
  find: 30_000, rest: 8_000, smile: 7_000, blinks: 11_000, eyes: 10_000, open: 3_000, breath: 75_000, straight: 9_000, done: Infinity,
};
const NEXT: Readonly<Record<StepId, StepId>> = {
  find: 'rest', rest: 'smile', smile: 'blinks', blinks: 'eyes', eyes: 'open', open: 'breath', breath: 'straight', straight: 'done', done: 'done',
};
/** Time without a visible face stops a step's clock, but not for ever. */
const MAX_AWAY_MS = 20_000;
/** A reading older than this is missing, and missing is never the same as 0. Allows for the latest data the game accepts. */
const READING_MS = 2500;

export const TEXT: Readonly<Record<StepId, { title: string; text: string }>> = {
  find: { title: 'Get comfortable', text: 'Face and shoulders in the picture.' },
  rest: { title: 'Rest your face', text: 'No smile. Look at the screen and breathe as you like.' },
  smile: { title: 'Now smile', text: 'A big one. Hold it until the next step.' },
  blinks: { title: `Relax, then blink ${BLINKS} times`, text: 'About one each second.' },
  eyes: { title: 'Close your eyes', text: 'Keep them closed until you hear the chime.' },
  open: { title: 'Open your eyes', text: 'Welcome back.' },
  breath: { title: `Breathe ${BREATHS} times`, text: 'Hold Space, or the round button, for as long as you breathe in. Let go to breathe out.' },
  straight: { title: 'Straight face', text: 'No smiling and no talking.' },
  done: { title: 'All done', text: 'Here is what the camera caught.' },
};

export interface CheckDeps {
  captureNeutral(durationMs: number): Promise<void>;
  chime(): void;
}

export class SignalCheck {
  step: StepId = 'find';
  /** Time spent in this step with a visible face. */
  elapsedMs = 0;
  private readonly deps: CheckDeps;
  private lastMs: number | null = null;
  private startMs = 0;
  private awayMs = 0;
  private stepStartMs = 0;
  private chest: { tMs: number; value: number }[] = [];
  private holds: Hold[] = [];
  private holdFromMs: number | null = null;
  private codes = new Map<number, number>();
  private code: number | null = null;
  private frames: FrameStats | null = null;
  private delayMs: number | null = null;
  private pulse = false;
  private smileReadMs = -Infinity;
  private lidReadMs = -Infinity;
  private talkingRead = false;
  private rested = false;
  private restSmile = 0;
  private smileAtMs: number | null = null;
  private smileMs = 0;
  private blinks = 0;
  private closedMs = 0;
  private reopened = false;
  private readyAfterMs: number | null = null;
  private breaths = 0;
  private straightMs = 0;
  private smilingMs = 0;
  private talkingMs = 0;

  constructor(deps: CheckDeps) { this.deps = deps; }

  get breathsHeld(): number { return this.holds.length; }
  get blinksSeen(): number { return this.blinks; }
  get progress(): number {
    if (this.step === 'done') return 1;
    if (this.step === 'breath') return Math.min(1, this.holds.length / BREATHS);
    return this.step === 'find' ? 0 : Math.min(1, this.elapsedMs / LIMIT_MS[this.step]);
  }

  /** Every backend message, before processing. Chest samples stay in memory until the page closes. */
  see(message: CameraMessage): void {
    if (message.type === 'validation') this.code = message.code;
    if (message.type !== 'packet') return;
    const { chest, happy, eyeOpen, talking } = message.packet;
    if (happy.length > 0) this.smileReadMs = this.lastMs ?? -Infinity;
    if (eyeOpen.length > 0) this.lidReadMs = this.lastMs ?? -Infinity;
    if (talking.length > 0 && this.step === 'straight') this.talkingRead = true;
    if (this.step === 'breath') for (const s of chest) this.chest.push({ tMs: s.tMs, value: s.value });
  }

  /** The key or button that marks breathing in. */
  hold(down: boolean, nowMs: number): void {
    if (down && this.step === 'breath') this.holdFromMs ??= nowMs;
    if (!down && this.holdFromMs !== null) {
      // A brush of the key is not a breath.
      if (nowMs - this.holdFromMs >= 400) this.holds.push({ fromMs: this.holdFromMs, toMs: nowMs });
      this.holdFromMs = null;
    }
  }

  update(nowMs: number, s: SignalState, events: readonly SignalEvent[], stats: { frames: FrameStats | null; delayMs: number | null }): void {
    if (this.lastMs === null) { this.startMs = nowMs; this.stepStartMs = nowMs; }
    const dtMs = this.lastMs === null ? 0 : Math.min(250, Math.max(0, nowMs - this.lastMs));
    this.lastMs = nowMs;
    if (this.step === 'done') return;

    this.frames = stats.frames ?? this.frames;
    this.delayMs = stats.delayMs ?? this.delayMs;
    if (this.code !== null) this.codes.set(this.code, (this.codes.get(this.code) ?? 0) + dtMs);
    if (s.pulseBpm !== null) this.pulse = true;
    if (s.breath.ready) this.readyAfterMs ??= nowMs - this.startMs;

    const smileRead = nowMs - this.smileReadMs < READING_MS;
    const faceRead = smileRead || nowMs - this.lidReadMs < READING_MS;
    const visible = faceRead && (s.tracking === 'ok' || (s.tracking === 'warming' && s.hint === null));
    if (this.step === 'find') {
      this.elapsedMs = visible && s.hint === null ? this.elapsedMs + dtMs : 0;
      if (this.elapsedMs >= 1000 || nowMs - this.stepStartMs >= LIMIT_MS.find) this.go('rest', nowMs);
      return;
    }
    if (visible) this.elapsedMs += dtMs; else this.awayMs += dtMs;
    this.measure(dtMs, s, events, visible && smileRead);
    if (this.elapsedMs >= LIMIT_MS[this.step] || this.awayMs >= MAX_AWAY_MS || this.finishedEarly(nowMs)) this.go(NEXT[this.step], nowMs);
  }

  private measure(dtMs: number, s: SignalState, events: readonly SignalEvent[], smileRead: boolean): void {
    const settled = this.elapsedMs >= READ_MS;
    const count = (type: SignalEvent['type']) => events.filter((e) => e.type === type).length;
    switch (this.step) {
      case 'rest':
        if (this.rested) this.restSmile = Math.max(this.restSmile, s.smile);
        break;
      case 'smile':
        if (s.smile > SMILING) { this.smileAtMs ??= this.elapsedMs; this.smileMs += dtMs; }
        break;
      case 'blinks': this.blinks += count('blink'); break;
      case 'eyes': if (s.eyesClosed) this.closedMs += dtMs; break;
      case 'open': this.reopened = !s.eyesClosed && s.tracking === 'ok'; break;
      case 'breath': this.breaths += count('breath'); break;
      case 'straight':
        if (!settled || !smileRead) break;
        this.straightMs += dtMs;
        if (s.smile > STRAIGHT) this.smilingMs += dtMs;
        if (s.talking) this.talkingMs += dtMs;
        break;
    }
  }

  private finishedEarly(nowMs: number): boolean {
    if (this.step === 'eyes') return this.closedMs >= EYES_MS;
    // The last breath out, plus the time its result needs to arrive.
    return this.step === 'breath' && this.holds.length >= BREATHS && this.holdFromMs === null
      && nowMs - this.holds.at(-1)!.toMs > 5000 + Math.min(this.delayMs ?? 0, 2000);
  }

  private go(step: StepId, nowMs: number): void {
    this.step = step;
    this.elapsedMs = 0;
    this.awayMs = 0;
    this.stepStartMs = nowMs;
    if (step === 'rest') this.deps.captureNeutral(3000).then(() => { this.rested = true; }, () => undefined);
    if (step === 'open') this.deps.chime();
    if (step === 'straight') this.holdFromMs = null;
  }

  report(): CheckReport {
    const direction = breathDirection(this.chest, this.holds);
    const share = (ms: number) => (this.straightMs > 0 ? ms / this.straightMs : 0);
    const round = Math.round;
    return {
      version: 1,
      finished: this.step === 'done',
      camera: this.frames && { fps: this.frames.fps, width: this.frames.width, height: this.frames.height },
      delayMs: this.delayMs === null ? null : round(this.delayMs),
      validation: [...this.codes].map(([code, ms]) => ({ code, seconds: ms / 1000 })).sort((a, b) => a.code - b.code),
      pulse: this.pulse ? 'present' : 'absent',
      rest: { pass: this.rested && this.restSmile < STRAIGHT },
      smile: { pass: this.smileMs >= 1000, reactionMs: this.smileAtMs === null ? null : round(this.smileAtMs), heldMs: round(this.smileMs) },
      blinks: { pass: Math.abs(this.blinks - BLINKS) <= 1, asked: BLINKS, counted: this.blinks },
      eyesClosed: { pass: this.closedMs >= EYES_MS * 0.8 && this.reopened, heldMs: round(this.closedMs), reopened: this.reopened },
      breath: {
        pass: this.holds.length >= BREATHS && Math.abs(this.breaths - this.holds.length) <= 1,
        asked: BREATHS, counted: this.breaths, readyAfterS: this.readyAfterMs === null ? null : this.readyAfterMs / 1000,
        polarity: direction.value, rising: direction.rising, falling: direction.falling, unclear: direction.unclear,
      },
      straightFace: {
        pass: this.straightMs > 3000 && share(this.smilingMs) < 0.1 && share(this.talkingMs) < 0.1,
        smilingShare: share(this.smilingMs), talkingShare: this.talkingRead ? share(this.talkingMs) : null,
      },
    };
  }
}
