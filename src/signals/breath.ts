/** Chest trace -> breath level, phase and breath events. All times are sample times, so late batches do not matter. */
import type { SignalEvent, SignalState } from '../shared/contracts.ts';
import { Cadence } from './cadence.ts';
import { clamp01, OneEuro, percentile } from './filters.ts';
import { TUNING } from './tuning.ts';

const T = TUNING.breath;
const P = TUNING.pace;

export type BreathEvent = Extract<SignalEvent, { type: 'breath' }>;
type Phase = SignalState['breath']['phase'];

/** Breath length without the time spent still, so holding the breath never looks like slow breathing. */
export function movingDuration(durationMs: number, stillMs: number): number {
  return Math.min(durationMs, Math.max(0, durationMs - stillMs) * P.movingScale);
}

/** The player's own usual breath length, and how calm a breath is compared with it. */
export class PaceNorm {
  private first: number[] = [];
  private normMs: number = P.normStartMs;

  get valueMs(): number { return this.normMs; }

  paceOf(movingMs: number): number {
    const share = movingMs / this.normMs;
    return clamp01((share - P.rushedShare) / (P.calmShare - P.rushedShare));
  }

  learn(movingMs: number): void {
    if (this.first.length < P.learnFirst) {
      this.first.push(movingMs);
      this.normMs = percentile([...this.first].sort((a, b) => a - b), 0.5);
    } else {
      this.normMs += (movingMs > this.normMs ? P.learnSlower : P.learnFaster) * (movingMs - this.normMs);
    }
    this.normMs = Math.min(P.normMaxMs, Math.max(P.normMinMs, this.normMs));
  }
}

export class BreathTracker {
  level = 0;
  phase: Phase = 'none';
  ready = false;
  lastMs: number | null = null;
  readonly cadence = new Cadence();

  private times: number[] = [];
  private values: number[] = [];
  /** Added to raw samples to undo tracker jumps. */
  private shift = 0;
  private lastRaw = 0;
  private lastStep = 0;
  private noise = 0;
  private range = 0;
  private usualRange = 0;
  private readonly filter = new OneEuro(T.minCutoffHz, T.beta);
  private recent: { t: number; level: number }[] = [];

  private validSinceMs: number | null = null;
  private resumedAtMs = 0;
  private calibrated = false;
  private breaths = 0;
  private norm = new PaceNorm();

  /** Turning-point search. `rising` is null until the first direction is known. */
  private rising: boolean | null = null;
  private low = { t: 0, level: 0 };
  private high = { t: 0, level: 0 };
  /** Lowest point the current breath began from. */
  private start: { t: number; level: number } | null = null;
  private stillMs = 0;

  /** Returns a breath event when this sample completes one. */
  push(tMs: number, sample: number): BreathEvent | null {
    if (this.lastMs !== null && tMs <= this.lastMs) return null;
    const raw = sample * T.polarity;
    const gap = this.lastMs === null ? 0 : tMs - this.lastMs;
    if (gap > T.recalibrateMs) this.restart(tMs);
    else if (gap > TUNING.staleMs || this.lastMs === null) this.resume(tMs);
    this.absorbJump(raw, gap);
    this.lastMs = tMs;
    this.lastRaw = raw;

    this.times.push(tMs);
    this.values.push(raw + this.shift);
    if (this.times.length > 32 && this.times[0]! < tMs - T.trendMs - 2000) this.prune(tMs - T.trendMs);

    const relative = this.normalise(tMs);
    if (relative === null) {
      this.phase = 'none';
      return null;
    }
    const level = this.filter.push(tMs, clamp01(relative));
    this.level = level;
    this.updatePhase(tMs, level);
    const breath = this.findBreath(tMs, level, gap);
    this.updateReady(tMs);
    return breath && this.ready ? breath : null;
  }

  /** True while samples are recent enough to act on. */
  fresh(nowMs: number): boolean {
    return this.lastMs !== null && !this.cadence.late && this.cadence.fresh(nowMs, TUNING.staleMs);
  }

  /** Call when no fresh samples exist, so nothing keeps moving on old data. */
  expire(): void {
    this.ready = false;
    this.phase = 'none';
  }

  private resume(tMs: number): void {
    this.resumedAtMs = tMs;
    this.validSinceMs = null;
    this.ready = false;
    this.filter.reset();
    this.recent = [];
    this.rising = null;
    this.start = null;
    this.phase = 'none';
  }

  private restart(tMs: number): void {
    this.resume(tMs);
    this.times = [];
    this.values = [];
    this.shift = 0;
    this.range = 0;
    this.usualRange = 0;
    this.noise = 0;
    this.lastStep = 0;
    this.calibrated = false;
    this.breaths = 0;
  }

  private absorbJump(raw: number, gap: number): void {
    if (this.lastMs === null || gap === 0) return;
    const step = raw - this.lastRaw;
    if (gap < 200) {
      const range = Math.max(this.range, this.usualRange);
      if (range > 0 && Math.abs(step) > Math.max(range * T.jumpShare, this.noise * T.jumpNoise)) {
        this.shift -= step;
        this.lastStep = 0;
        return;
      }
      // For white noise the mean absolute second difference is sigma * sqrt(6) * 0.798.
      const sigma = Math.abs(step - this.lastStep) / 1.955;
      this.noise += (sigma - this.noise) * 0.03;
      this.lastStep = step;
    } else {
      // The body may have moved during a gap, so carry on from the same height.
      if (gap > TUNING.staleMs) this.shift -= step;
      this.lastStep = 0;
    }
  }

  private prune(beforeMs: number): void {
    let n = 0;
    while (n < this.times.length && this.times[n]! < beforeMs) n++;
    this.times.splice(0, n);
    this.values.splice(0, n);
  }

  /** Newest sample relative to the player's recent range, or null when there is no breathing to see yet. */
  private normalise(tMs: number): number | null {
    const { times, values } = this;
    const n = times.length;
    const span = tMs - times[0]!;
    if (span < 1500) return null;

    let slope = 0;
    if (span > T.trendMinMs) {
      let st = 0; let sv = 0; let stt = 0; let stv = 0;
      for (let i = 0; i < n; i++) {
        const t = times[i]! - tMs;
        const v = values[i]!;
        st += t; sv += v; stt += t * t; stv += t * v;
      }
      const d = n * stt - st * st;
      if (d > 0) slope = (n * stv - st * sv) / d;
    }
    const window: number[] = [];
    for (let i = n - 1; i >= 0 && times[i]! >= tMs - T.windowMs; i--) {
      window.push(values[i]! - slope * (times[i]! - tMs));
    }
    const newest = window[0]!;
    window.sort((a, b) => a - b);
    const low = percentile(window, T.lowPercentile);
    const high = percentile(window, T.highPercentile);
    this.range = high - low;
    const alive = this.range > 1e-9 && this.range > this.noise * T.minSignalToNoise;
    if (!alive) {
      this.validSinceMs = null;
      // Never seen this player breathe: there is nothing to show. Otherwise a still chest is just still.
      if (this.usualRange === 0) return null;
    } else {
      this.validSinceMs ??= tMs;
    }
    const scale = Math.max(this.range, this.usualRange * T.minRangeShare);
    return 0.5 + (newest - (low + high) / 2) / scale;
  }

  private updatePhase(tMs: number, level: number): void {
    this.recent.push({ t: tMs, level });
    while (this.recent.length > 2 && this.recent[0]!.t < tMs - T.slopeWindowMs) this.recent.shift();
    const slope = this.slope();
    if (slope > T.phaseEnter) this.phase = 'inhale';
    else if (slope < -T.phaseEnter) this.phase = 'exhale';
    else if (Math.abs(slope) < T.phaseExit || this.phase === 'none') this.phase = 'pause';
    else if (this.phase === 'inhale' && slope < 0) this.phase = 'pause';
    else if (this.phase === 'exhale' && slope > 0) this.phase = 'pause';
  }

  /** Level per second over the last moments. */
  private slope(): number {
    const first = this.recent[0]!;
    const last = this.recent.at(-1)!;
    return last.t - first.t < 80 ? 0 : ((last.level - first.level) * 1000) / (last.t - first.t);
  }

  /**
   * Whether the chest itself has stopped. Judged on the trace, not the level: during a long hold the level drifts
   * because the recent range moves with it.
   */
  private isStill(): boolean {
    const { times, values } = this;
    const now = times.at(-1)!;
    let newer = 0; let newerN = 0; let older = 0; let olderN = 0;
    for (let i = times.length - 1; i >= 0 && times[i]! > now - 2 * T.slopeWindowMs; i--) {
      if (times[i]! > now - T.slopeWindowMs) { newer += values[i]!; newerN++; } else { older += values[i]!; olderN++; }
    }
    if (newerN === 0 || olderN === 0) return false;
    const perSecond = (Math.abs(newer / newerN - older / olderN) * 1000) / T.slopeWindowMs;
    return perSecond < P.stillShare * Math.max(this.usualRange, this.range);
  }

  private findBreath(tMs: number, level: number, gap: number): BreathEvent | null {
    const point = { t: tMs, level };
    if (this.rising === null) {
      if (this.recent.length === 1) { this.low = point; this.high = point; }
      if (level < this.low.level) this.low = point;
      if (level > this.high.level) this.high = point;
      if (level > this.low.level + T.turn) this.beginRise(point);
      else if (level < this.high.level - T.turn) { this.rising = false; this.low = point; this.start = null; }
      return null;
    }
    if (this.start && this.isStill()) this.stillMs += gap;
    if (this.rising) {
      if (level > this.high.level) this.high = point;
      if (level < this.high.level - T.turn) { this.rising = false; this.low = point; }
      return null;
    }
    // The low point follows the bottom of the pause, so waiting between breaths is not part of the next breath.
    if (level <= this.low.level + 0.04) this.low = { t: tMs, level: Math.min(level, this.low.level) };
    const turned = level > this.low.level + T.turn;
    const fallen = this.start !== null && this.high.level - level > 0.7 * (this.high.level - this.start.level);
    const breath = this.start && (turned || (fallen && this.slope() > -T.phaseExit))
      ? this.finish(this.start, this.low.t) : null;
    if (turned) this.beginRise(point);
    return breath;
  }

  private beginRise(point: { t: number; level: number }): void {
    this.rising = true;
    this.start = this.low;
    this.high = point;
    this.stillMs = 0;
  }

  private finish(start: { t: number; level: number }, endMs: number): BreathEvent | null {
    this.start = null;
    const durationMs = endMs - start.t;
    const depth = this.high.level - Math.max(start.level, this.low.level);
    if (depth < T.minDepth || durationMs < T.minMs || durationMs > T.maxMs) return null;
    const movingMs = movingDuration(durationMs, this.stillMs);
    const pace = this.norm.paceOf(movingMs);
    this.norm.learn(movingMs);
    this.usualRange = this.usualRange === 0 ? this.range : this.usualRange + 0.2 * (this.range - this.usualRange);
    this.breaths++;
    return { type: 'breath', depth: clamp01(depth), durationMs, pace };
  }

  private updateReady(tMs: number): void {
    if (this.calibrated) {
      this.ready = tMs - this.resumedAtMs >= T.resumeMs;
      return;
    }
    const seenMs = tMs - this.resumedAtMs;
    const validMs = this.validSinceMs === null ? 0 : tMs - this.validSinceMs;
    if ((this.breaths >= T.readyBreaths && seenMs >= T.minReadyMs) || validMs >= T.readyMs) {
      this.calibrated = true;
      this.ready = true;
      if (this.usualRange === 0) this.usualRange = this.range;
    }
  }
}
