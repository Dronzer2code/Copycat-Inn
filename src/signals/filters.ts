/** Small signal filters. Pure, no clocks of their own. */

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** `sorted` ascending, `q` 0..1. */
export function percentile(sorted: ArrayLike<number>, q: number): number {
  if (sorted.length === 0) return NaN;
  const pos = (sorted.length - 1) * q;
  const low = Math.floor(pos);
  const a = sorted[low]!;
  const b = sorted[Math.min(low + 1, sorted.length - 1)]!;
  return a + (b - a) * (pos - low);
}

/** One Euro filter (Casiez et al. 2012): steady when still, quick when moving. */
export class OneEuro {
  private value = 0;
  private slope = 0;
  private lastMs: number | null = null;
  private readonly minCutoffHz: number;
  private readonly beta: number;

  constructor(minCutoffHz: number, beta: number) {
    this.minCutoffHz = minCutoffHz;
    this.beta = beta;
  }

  reset(): void { this.lastMs = null; }

  push(tMs: number, raw: number): number {
    if (this.lastMs === null || tMs <= this.lastMs) {
      this.value = raw;
      this.slope = 0;
      this.lastMs = tMs;
      return raw;
    }
    const dt = (tMs - this.lastMs) / 1000;
    this.lastMs = tMs;
    this.slope += alpha(1, dt) * ((raw - this.value) / dt - this.slope);
    this.value += alpha(this.minCutoffHz + this.beta * Math.abs(this.slope), dt) * (raw - this.value);
    return this.value;
  }
}

function alpha(cutoffHz: number, dtS: number): number {
  const tau = 1 / (2 * Math.PI * cutoffHz);
  return 1 / (1 + tau / dtS);
}

/** Follows a target and covers 90% of a step in the given time, whatever the frame rate. */
export function follow(value: number, target: number, dtMs: number, attackMs: number, releaseMs: number): number {
  const span = target > value ? attackMs : releaseMs;
  const next = target + (value - target) * Math.exp((-Math.LN10 * dtMs) / span);
  return Math.abs(next - target) < 0.002 ? target : next;
}
