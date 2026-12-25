/** Expression scores, eyelids, blinks and talking. All times are sample times. */
import type { RawSignalPacket, TimedValue } from '../shared/contracts.ts';
import { Cadence } from './cadence.ts';
import { clamp01, follow, percentile } from './filters.ts';
import { TUNING } from './tuning.ts';

const F = TUNING.face;
const E = TUNING.eyes;

/** One expression score against the player's own neutral face. */
class Meter {
  readonly cadence = new Cadence();
  value = 0;
  baseline: number = F.defaultBaseline;
  private target = 0;
  private lastMs = -Infinity;
  private capture: number[] | null = null;

  push(s: TimedValue): void {
    if (s.tMs <= this.lastMs) return;
    this.lastMs = s.tMs;
    this.capture?.push(s.value);
    const room = Math.min(F.fullRange, 100 - this.baseline - F.deadZone);
    this.target = clamp01((s.value - this.baseline - F.deadZone) / room);
  }

  update(nowMs: number, dtMs: number): void {
    const target = this.cadence.fresh(nowMs, F.staleMs) ? this.target : 0;
    this.value = follow(this.value, target, dtMs, F.attackMs, F.releaseMs);
  }

  beginCapture(): void { this.capture = []; }

  /** Uses what was captured as the new neutral. False when there were too few samples to trust. */
  endCapture(): boolean {
    const samples = this.capture ?? [];
    this.capture = null;
    if (samples.length < F.neutralMinSamples) return false;
    // Slightly below the middle, so a smile that slips into the capture does not raise the bar.
    this.baseline = Math.min(F.maxBaseline, percentile(samples.sort((a, b) => a - b), 0.4));
    return true;
  }

  get captured(): number { return this.capture?.length ?? 0; }
}

/** Tells a gap in the data from samples that are simply far apart. */
class Spacing {
  private lastMs: number | null = null;
  private usualMs = 0;

  interrupted(tMs: number): boolean {
    const gap = this.lastMs === null ? 0 : tMs - this.lastMs;
    this.lastMs = tMs;
    const broken = gap > Math.max(E.staleMs, this.usualMs * 2.5);
    this.usualMs += 0.3 * (Math.min(gap, TUNING.cadence.limitMs) - this.usualMs);
    return broken;
  }
}

/** Blinks and closed eyes from two sources: eyelid opening from landmarks, and the SDK's own flag. */
export class EyeTracker {
  /** Time of every accepted blink still waiting to be read. */
  blinks: number[] = [];
  readonly lidCadence = new Cadence();
  readonly flagCadence = new Cadence();
  private readonly lidGaps = new Spacing();
  private readonly flagGaps = new Spacing();
  private opens: { t: number; v: number }[] = [];
  private reference = 0;
  private sinceReference = 0;
  private lidMs = -Infinity;
  private flagMs = -Infinity;
  private flag = false;
  private flagSinceMs = 0;
  private closed = false;
  private closedSinceMs = 0;
  private lastClosedMs = -Infinity;
  private pendingClose: number | null = null;
  private pendingOpen = false;
  private lastBlinkMs = -Infinity;

  pushLid(s: TimedValue): void {
    if (s.tMs <= this.lidMs) return;
    if (this.lidGaps.interrupted(s.tMs)) { this.closed = false; this.pendingClose = null; this.pendingOpen = false; }
    this.lidMs = s.tMs;
    this.opens.push({ t: s.tMs, v: s.value });
    if (++this.sinceReference >= 10 || this.opens.length === E.baselineMinSamples) this.updateReference(s.tMs);
    if (this.reference < E.plausibleOpen) return;

    const share = s.value / this.reference;
    if (this.closed) {
      if (share > E.openAbove) {
        // Closed lids flicker in the landmarks, so one open sample is not enough.
        if (this.pendingOpen) this.closed = false;
        this.pendingOpen = true;
      } else {
        this.pendingOpen = false;
      }
      if (share < E.openAbove) this.lastClosedMs = s.tMs;
    } else if (share < E.closeBelow) {
      const since = this.pendingClose ?? s.tMs;
      if (share < E.closeAtOnce || this.pendingClose !== null) {
        this.closed = true;
        this.closedSinceMs = since;
        this.lastClosedMs = s.tMs;
        this.pendingClose = null;
        this.pendingOpen = false;
        this.blink(since);
      } else {
        this.pendingClose = s.tMs;
      }
    } else {
      this.pendingClose = null;
    }
  }

  pushFlag(s: { tMs: number; detected: boolean }): void {
    if (s.tMs <= this.flagMs) return;
    if (this.flagGaps.interrupted(s.tMs)) this.flag = false;
    this.flagMs = s.tMs;
    if (s.detected && !this.flag) {
      this.flagSinceMs = s.tMs;
      // The flag also fires during and just after a long closure that the eyelids already reported.
      if (!this.closed && s.tMs - this.lastClosedMs > E.mergeMs) this.blink(s.tMs);
    }
    this.flag = s.detected;
  }

  eyesClosed(nowMs: number): boolean {
    if (this.lidCadence.fresh(nowMs, E.staleMs) && this.reference >= E.plausibleOpen) {
      return this.closed && this.lidMs - this.closedSinceMs >= E.closedMs;
    }
    return this.flag && this.flagCadence.fresh(nowMs, E.staleMs) && this.flagMs - this.flagSinceMs >= E.closedMs;
  }

  private blink(tMs: number): void {
    // Either source may report first, and they may arrive in separate messages.
    if (Math.abs(tMs - this.lastBlinkMs) <= E.mergeMs) return;
    this.lastBlinkMs = tMs;
    this.blinks.push(tMs);
  }

  private updateReference(tMs: number): void {
    this.sinceReference = 0;
    let old = 0;
    while (old < this.opens.length && this.opens[old]!.t < tMs - E.baselineMs) old++;
    if (old > 0) this.opens.splice(0, old);
    if (this.opens.length < E.baselineMinSamples) return;
    this.reference = percentile(this.opens.map((o) => o.v).sort((a, b) => a - b), E.baselinePercentile);
  }
}

export class FaceTracker {
  readonly eyes = new EyeTracker();
  talking = false;
  private readonly happy = new Meter();
  private readonly shock = new Meter();
  private talkRun = 0;
  private talkMs = -Infinity;
  private talkSampleMs = -Infinity;
  private readonly talkCadence = new Cadence();

  get smile(): number { return this.happy.value; }
  get surprise(): number { return this.shock.value; }

  /** Lists must be in time order. True when the packet brings news of a face. Flags alone do not count. */
  ingest(p: RawSignalPacket, nowMs: number): boolean {
    const smileNews = this.happy.cadence.arrive(p.happy.at(-1)?.tMs, nowMs);
    this.shock.cadence.arrive(p.surprise.at(-1)?.tMs, nowMs);
    const lidNews = this.eyes.lidCadence.arrive(p.eyeOpen.at(-1)?.tMs, nowMs);
    this.eyes.flagCadence.arrive(p.blinking.at(-1)?.tMs, nowMs);
    this.talkCadence.arrive(p.talking.at(-1)?.tMs, nowMs);
    for (const s of p.happy) this.happy.push(s);
    for (const s of p.surprise) this.shock.push(s);
    // Lids first: they decide whether a flag at the same moment is a new blink.
    for (const s of p.eyeOpen) this.eyes.pushLid(s);
    for (const s of p.blinking) this.eyes.pushFlag(s);
    for (const s of p.talking) {
      if (s.tMs <= this.talkSampleMs) continue;
      this.talkSampleMs = s.tMs;
      this.talkRun = s.detected ? this.talkRun + 1 : 0;
      if (this.talkRun >= F.talkingOnSamples) this.talkMs = s.tMs;
    }
    return smileNews || lidNews;
  }

  /** Typical time from capture to arrival, or null before the first face. */
  get delayMs(): number | null { return this.happy.cadence.delayMs ?? this.eyes.lidCadence.delayMs; }
  get late(): boolean { return this.happy.cadence.late || this.eyes.lidCadence.late; }
  seen(nowMs: number): boolean {
    return !this.late && [this.happy.cadence, this.eyes.lidCadence].some((c) => c.fresh(nowMs, TUNING.staleMs));
  }
  smileReadable(nowMs: number): boolean { return this.happy.cadence.fresh(nowMs, F.staleMs); }

  update(nowMs: number, dtMs: number): void {
    this.happy.update(nowMs, dtMs);
    this.shock.update(nowMs, dtMs);
    this.talking = this.talkCadence.within(this.talkMs, nowMs, F.talkingHoldMs);
  }

  beginNeutral(): void { this.happy.beginCapture(); this.shock.beginCapture(); }
  get neutralSamples(): number { return this.happy.captured; }
  endNeutral(): boolean {
    this.shock.endCapture();
    return this.happy.endCapture();
  }
}
