import { describe, expect, it } from 'vitest';
import { EyeTracker, FaceTracker } from '../../src/signals/face.ts';
import { emptyPacket, noise, one } from './synthetic.ts';

const STEP = 1000 / 30;
const OPEN = 0.3;

/** One sample per packet, arriving at once. */
function lid(eyes: EyeTracker, tMs: number, value: number): void {
  eyes.lidCadence.arrive(tMs, tMs);
  eyes.pushLid({ tMs, value, stable: true });
}
function flag(eyes: EyeTracker, tMs: number, detected: boolean): void {
  eyes.flagCadence.arrive(tMs, tMs);
  eyes.pushFlag({ tMs, detected });
}

/** Closed intervals in ms. */
function lids(eyes: EyeTracker, from: number, to: number, closed: [number, number][], n = noise(1)): void {
  for (let t = from; t < to; t += STEP) {
    const shut = closed.some(([a, b]) => t >= a && t < b);
    lid(eyes, t, (shut ? 0.17 : OPEN) + 0.012 * n());
  }
}

describe('blinks', () => {
  it('counts a burst of quick blinks', () => {
    const eyes = new EyeTracker();
    lids(eyes, 0, 6000, [[3000, 3130], [3350, 3480], [3700, 3830], [4050, 4180], [5000, 5100]]);
    expect(eyes.blinks).toHaveLength(5);
  });

  it('merges the SDK flag with the eyelid drop in either order', () => {
    const eyes = new EyeTracker();
    lids(eyes, 0, 3000, []);
    flag(eyes, 2990, false);
    flag(eyes, 3010, true);
    lids(eyes, 3000, 4000, [[3040, 3170]]);
    flag(eyes, 3300, false);
    lids(eyes, 4000, 6000, [[5000, 5130]]);
    flag(eyes, 5190, true);
    expect(eyes.blinks).toHaveLength(2);
  });

  it('uses the flag alone when there are no landmarks', () => {
    const eyes = new EyeTracker();
    for (let t = 0; t < 4000; t += STEP) flag(eyes, t, (t > 1000 && t < 1100) || (t > 2000 && t < 3200));
    expect(eyes.blinks).toHaveLength(2);
    expect(eyes.eyesClosed(4000)).toBe(false);
  });

  it('reports closed eyes after 700 ms, once, with flags firing meanwhile', () => {
    const eyes = new EyeTracker();
    lids(eyes, 0, 3000, []);
    let first: number | null = null;
    const n = noise(3);
    for (let t = 3000; t < 9000; t += STEP) {
      // Closed-lid landmarks flicker: every 11th sample looks open.
      const flicker = Math.round(t / STEP) % 11 === 0;
      lid(eyes, t, (flicker ? 0.28 : 0.17) + 0.01 * n());
      flag(eyes, t, Math.floor(t / 400) % 2 === 0);
      if (eyes.eyesClosed(t) && first === null) first = t;
      if (first !== null) expect(eyes.eyesClosed(t)).toBe(true);
    }
    expect(first! - 3000).toBeGreaterThanOrEqual(650);
    expect(first! - 3000).toBeLessThan(900);
    lids(eyes, 9000, 9200, []);
    expect(eyes.eyesClosed(9200)).toBe(false);
    expect(eyes.blinks.length).toBeLessThanOrEqual(2);
    expect(eyes.eyesClosed(12_000)).toBe(false);
  });

  it('does not blink on noise', () => {
    const eyes = new EyeTracker();
    lids(eyes, 0, 60_000, []);
    expect(eyes.blinks).toHaveLength(0);
  });
});

describe('smile and talking', () => {
  function feed(face: FaceTracker, from: number, to: number, happy: number): void {
    for (let t = from; t < to; t += STEP) {
      face.ingest({ ...emptyPacket(t), happy: one(t, happy) }, t);
      face.update(t, STEP);
    }
  }

  it('measures against the neutral face and reacts within 250 ms', () => {
    const face = new FaceTracker();
    face.beginNeutral();
    feed(face, 0, 2000, 30);
    expect(face.endNeutral()).toBe(true);
    feed(face, 2000, 3000, 32);
    expect(face.smile).toBe(0);
    feed(face, 3000, 3200, 95);
    expect(face.smile).toBeGreaterThan(0.85);
    feed(face, 3200, 3700, 30);
    expect(face.smile).toBeLessThan(0.05);
  });

  it('refuses a neutral capture without a face, and lets go of a smile when data stops', () => {
    const face = new FaceTracker();
    face.beginNeutral();
    expect(face.endNeutral()).toBe(false);
    feed(face, 0, 1000, 95);
    expect(face.smile).toBeGreaterThan(0.9);
    for (let t = 1000; t < 2500; t += STEP) face.update(t, STEP);
    expect(face.smile).toBe(0);
  });

  it('ignores a single stray talking frame and bridges short gaps', () => {
    const face = new FaceTracker();
    const talk = (t: number, detected: boolean) => {
      face.ingest({ ...emptyPacket(t), talking: [{ tMs: t, detected, stable: true }] }, t);
      face.update(t, STEP);
    };
    talk(0, true); talk(33, false);
    expect(face.talking).toBe(false);
    for (const t of [66, 100, 133]) talk(t, true);
    talk(400, false);
    expect(face.talking).toBe(true);
    face.update(900, STEP);
    expect(face.talking).toBe(false);
  });
});
