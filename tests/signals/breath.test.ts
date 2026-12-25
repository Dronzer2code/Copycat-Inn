import { describe, expect, it } from 'vitest';
import { BreathTracker, PaceNorm, type BreathEvent } from '../../src/signals/breath.ts';
import { noise } from './synthetic.ts';

const STEP = 1000 / 30;

interface Run { events: { t: number; e: BreathEvent }[]; readyAt: number | null; levels: { t: number; level: number; phase: string }[] }

function run(tracker: BreathTracker, from: number, to: number, wave: (tS: number) => number): Run {
  const out: Run = { events: [], readyAt: null, levels: [] };
  for (let t = from; t < to; t += STEP) {
    const e = tracker.push(t, wave(t / 1000));
    if (e) out.events.push({ t, e });
    if (tracker.ready && out.readyAt === null) out.readyAt = t;
    out.levels.push({ t, level: tracker.level, phase: tracker.phase });
  }
  return out;
}
const breathing = (bpm: number) => (tS: number) => -Math.cos((2 * Math.PI * bpm * tS) / 60);

describe('breath from a noisy trace', () => {
  for (const bpm of [6, 9, 12, 15, 18, 24]) {
    it(`counts ${bpm} breaths per minute with noise and drift`, () => {
      const n = noise(bpm);
      const wave = breathing(bpm);
      const r = run(new BreathTracker(), 0, 90_000, (t) => 3 + wave(t) + 0.06 * n() + 0.05 * t);
      expect(r.readyAt).not.toBeNull();
      expect(r.readyAt!).toBeLessThanOrEqual(24_000);
      const late = r.events.filter((x) => x.t > 30_000);
      expect(Math.abs(late.length - bpm)).toBeLessThanOrEqual(1);
      const mean = late.reduce((s, x) => s + x.e.durationMs, 0) / late.length;
      expect(mean / (60_000 / bpm)).toBeGreaterThan(0.85);
      expect(mean / (60_000 / bpm)).toBeLessThan(1.12);
      // The level must use its range and follow the chest without a large lag.
      const tail = r.levels.filter((x) => x.t > 30_000);
      expect(Math.max(...tail.map((x) => x.level))).toBeGreaterThan(0.85);
      expect(Math.min(...tail.map((x) => x.level))).toBeLessThan(0.15);
      const agree = tail.filter((x) => (x.level > 0.5) === (wave((x.t - 150) / 1000) > 0)).length / tail.length;
      expect(agree).toBeGreaterThan(0.88);
      const steady = late.filter((x) => x.e.pace > 0.8).length / late.length;
      if (bpm <= 18) expect(steady).toBeGreaterThan(0.9);
    });
  }

  it('phase follows the slope', () => {
    const wave = breathing(12);
    const r = run(new BreathTracker(), 0, 60_000, wave);
    const rising = r.levels.filter((x) => x.t > 30_000 && Math.sin((2 * Math.PI * 12 * (x.t - 200)) / 60_000) > 0.6);
    const falling = r.levels.filter((x) => x.t > 30_000 && Math.sin((2 * Math.PI * 12 * (x.t - 200)) / 60_000) < -0.6);
    expect(rising.filter((x) => x.phase === 'inhale').length / rising.length).toBeGreaterThan(0.95);
    expect(falling.filter((x) => x.phase === 'exhale').length / falling.length).toBeGreaterThan(0.95);
  });

  it('is not ready on noise alone or on a flat line', () => {
    const n = noise(4);
    expect(run(new BreathTracker(), 0, 40_000, () => n()).events).toEqual([]);
    const n2 = noise(5);
    expect(run(new BreathTracker(), 0, 40_000, () => n2()).readyAt).toBeNull();
    expect(run(new BreathTracker(), 0, 40_000, () => 2).readyAt).toBeNull();
  });
});

describe('fairness', () => {
  it('gives no breaths while the breath is held', () => {
    const tracker = new BreathTracker();
    const n = noise(8);
    run(tracker, 0, 40_000, (t) => breathing(12)(t) + 0.04 * n());
    // Hold at the top of a breath (12/min peaks at 42.5 s) for 25 s.
    run(tracker, 40_000, 42_500, (t) => breathing(12)(t) + 0.04 * n());
    const held = run(tracker, 42_500, 67_500, () => 1 + 0.04 * n());
    expect(held.events).toEqual([]);
  });

  it('scores a held breath lower than an easy breath of the same length', () => {
    const tracker = new BreathTracker();
    run(tracker, 0, 40_000, breathing(15));
    // 0.8 s in, 5 s held, 0.8 s out, then normal breathing again.
    const held = run(tracker, 40_000, 47_500, (t) => {
      const s = t - 40;
      return s < 0.8 ? -Math.cos((Math.PI * s) / 0.8) : s < 5.8 ? 1 : s < 6.6 ? Math.cos((Math.PI * (s - 5.8)) / 0.8) : -1;
    });
    // The first event is the last easy breath, which ends just after 40 s.
    const heldBreaths = held.events.filter((x) => x.e.durationMs > 5000);
    expect(heldBreaths.length).toBeLessThanOrEqual(1);
    for (const { e } of heldBreaths) expect(e.pace).toBeLessThan(0.6);

    const easy = new BreathTracker();
    run(easy, 0, 40_000, breathing(15));
    const slow = run(easy, 40_000, 54_000, (t) => -Math.cos((2 * Math.PI * (t - 40)) / 6.6));
    expect(slow.events.length).toBeGreaterThan(0);
    for (const { e } of slow.events.slice(-1)) expect(e.pace).toBe(1);
  });

  it('marks rushed breaths, and rushing never becomes the norm', () => {
    const tracker = new BreathTracker();
    run(tracker, 0, 40_000, breathing(12));
    const rushed = run(tracker, 40_000, 80_000, breathing(36));
    expect(rushed.events.length).toBeGreaterThan(5);
    for (const { e } of rushed.events.slice(2)) expect(e.pace).toBeLessThan(0.4);
    const norm = new PaceNorm();
    for (let i = 0; i < 100; i++) norm.learn(1500);
    expect(norm.valueMs).toBe(2800);
    for (let i = 0; i < 300; i++) norm.learn(11_000);
    expect(norm.valueMs).toBe(6000);
    expect(norm.paceOf(6000)).toBe(1);
  });
});

describe('interruptions', () => {
  it('ignores old and repeated samples', () => {
    const clean = new BreathTracker();
    const messy = new BreathTracker();
    const wave = breathing(12);
    for (let t = 0; t < 40_000; t += STEP) {
      clean.push(t, wave(t / 1000));
      messy.push(t, wave(t / 1000));
      expect(messy.push(t - 500, 40)).toBeNull();
      expect(messy.push(t, -40)).toBeNull();
    }
    expect(messy.level).toBe(clean.level);
  });

  it('survives a tracker jump without inventing a breath', () => {
    const tracker = new BreathTracker();
    const r = run(tracker, 0, 80_000, (t) => breathing(12)(t) + (t > 45 ? 9 : 0));
    expect(Math.abs(r.events.filter((x) => x.t > 40_000).length - 8)).toBeLessThanOrEqual(1);
  });

  it('comes back after a short dropout and recalibrates after a long one', () => {
    const tracker = new BreathTracker();
    run(tracker, 0, 40_000, breathing(12));
    expect(tracker.fresh(41_600)).toBe(false);
    tracker.expire();
    expect(tracker.ready).toBe(false);
    const back = run(tracker, 44_000, 54_000, breathing(12));
    expect(back.readyAt! - 44_000).toBeLessThan(1500);
    for (const { e } of back.events) expect(e.durationMs).toBeLessThan(7000);
    const later = run(tracker, 80_000, 110_000, breathing(12));
    expect(later.readyAt! - 80_000).toBeGreaterThan(4000);
  });
});
