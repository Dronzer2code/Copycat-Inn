/**
 * How late and how often one kind of sample arrives. Freshness is judged against this, because a fixed limit on
 * sample age would call a slow or batching SDK "no data" while its data is in fact still coming.
 */
import { percentile } from './filters.ts';
import { TUNING } from './tuning.ts';

const T = TUNING.cadence;

export class Cadence {
  private newestMs = -Infinity;
  /** One entry per arrival. `ageMs`: how old the previous newest sample had become. */
  private arrivals: { atMs: number; delayMs: number; ageMs: number }[] = [];

  /** Returns false when the packet brought nothing newer. */
  arrive(newestMs: number | undefined, nowMs: number): boolean {
    if (newestMs === undefined || newestMs <= this.newestMs) return false;
    const delayMs = Math.max(0, nowMs - newestMs);
    const ageMs = nowMs - this.newestMs;
    this.newestMs = newestMs;
    // After an interruption the old sample's age says nothing about the usual rhythm.
    this.arrivals.push({ atMs: nowMs, delayMs, ageMs: ageMs > T.interruptionMs ? delayMs : ageMs });
    while (this.arrivals.length > T.maxArrivals || (this.arrivals.length > 3 && this.arrivals[0]!.atMs < nowMs - T.memoryMs)) {
      this.arrivals.shift();
    }
    return true;
  }

  /** Typical time from capture to arrival. Null before the first sample. */
  get delayMs(): number | null { return this.median('delayMs'); }

  /** Age the newest sample normally reaches before the next one replaces it. */
  private get usualAgeMs(): number { return this.median('ageMs') ?? 0; }

  /** True when samples keep coming but too late to act on. */
  get late(): boolean { return this.usualAgeMs > T.limitMs; }

  fresh(nowMs: number, staleMs: number): boolean { return this.within(this.newestMs, nowMs, staleMs); }

  /** Whether a sample time lies at most `spanMs` back, not counting the usual lateness. */
  within(sampleMs: number, nowMs: number, spanMs: number): boolean {
    return nowMs - sampleMs < spanMs + Math.min(this.usualAgeMs, T.limitMs);
  }

  private median(field: 'delayMs' | 'ageMs'): number | null {
    return this.arrivals.length === 0 ? null : percentile(this.arrivals.map((a) => a[field]).sort((a, b) => a - b), 0.5);
  }
}
