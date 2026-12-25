import { describe, expect, test } from 'vitest';
import { type Bar, BPM, Composer, type Kind, printSeconds, Tape, TAPE_RATE, type Job, type Part } from '../../src/audio/lofi.ts';
import { createRng } from '../../src/sim/rng.ts';

const DRUMS: ReadonlySet<Part> = new Set<Part>(['kick', 'brush', 'rim', 'hat', 'open']);
const LEADS: ReadonlySet<Part> = new Set<Part>(['box', 'kalimba']);
const SEEDS = [1, 2, 3, 4, 5, 6];

function compose(kind: Kind, minutes: number, seed: number): Bar[] {
  const c = new Composer(createRng(seed));
  return Array.from({ length: Math.round((minutes * BPM[kind]) / 4) }, () => c.next(kind));
}
const share = (bars: readonly Bar[], parts: ReadonlySet<Part>): number =>
  bars.filter((b) => b.notes.some((n) => parts.has(n.part))).length / bars.length;
/** A bar as a listener would write it down: chord, instruments, notes, to the nearest sixteenth. */
const score = (b: Bar): string =>
  b.notes.map((n) => `${n.part}${DRUMS.has(n.part) ? '' : n.note}@${Math.round((n.at / b.lengthS) * 16)}`).sort().join(' ');

describe('the lofi composer', () => {
  test.each(SEEDS)('25 minutes of focus: nothing comes back within three minutes (seed %i)', (seed) => {
    const bars = compose('focus', 25, seed);
    const apart = Math.ceil((3 * BPM.focus) / 4);
    const chords = new Map<string, number>();
    const pairs = new Map<string, number>();
    for (let i = 0; i + 8 <= bars.length; i++) {
      const eight = bars.slice(i, i + 8).map((b) => b.chord).join(' ');
      expect(i - (chords.get(eight) ?? -Infinity), `chords "${eight}" at bar ${i}`).toBeGreaterThanOrEqual(apart);
      chords.set(eight, i);
      const two = `${score(bars[i]!)} | ${score(bars[i + 1]!)}`;
      expect(i - (pairs.get(two) ?? -Infinity), `two equal bars at ${i}`).toBeGreaterThanOrEqual(apart);
      pairs.set(two, i);
    }
  });
  test('the drums rest now and then, but never for long', () => {
    for (const seed of SEEDS) {
      const bars = compose('focus', 25, seed);
      const played = share(bars, DRUMS);
      expect(played).toBeGreaterThan(0.75);
      expect(played).toBeLessThan(0.97);
      let rest = 0;
      for (const b of bars) {
        rest = b.notes.some((n) => DRUMS.has(n.part)) ? 0 : rest + 1;
        expect(rest).toBeLessThanOrEqual(4);
      }
    }
    expect(share(compose('calm', 10, 1), new Set<Part>([...DRUMS, ...LEADS, 'bass', 'rhodes', 'felt']))).toBe(0);
  });
  test('a break has more melody than focus', () => {
    const sung = (kind: Kind): number => SEEDS.reduce((sum, s) => sum + share(compose(kind, 25, s), LEADS), 0) / SEEDS.length;
    expect(sung('focus')).toBeGreaterThan(0.08);
    expect(sung('focus')).toBeLessThan(0.25);
    expect(sung('break')).toBeGreaterThan(sung('focus') * 1.6);
  });
  test('light swing, notes inside the bar and inside the instruments', () => {
    for (const kind of ['focus', 'break', 'calm'] as const) {
      const off: number[] = [];
      for (const b of compose(kind, 25, 9)) {
        const beatS = b.lengthS / 4;
        for (const n of b.notes) {
          expect(n.at).toBeGreaterThanOrEqual(0);
          expect(n.at).toBeLessThan(b.lengthS);
          expect(n.level).toBeGreaterThan(0);
          expect(n.level).toBeLessThan(0.35);
          if (n.part === 'bass') { expect(n.note).toBeGreaterThanOrEqual(28); expect(n.note).toBeLessThanOrEqual(46); }
          if (n.part === 'pad' || n.part === 'rhodes' || n.part === 'felt') { expect(n.note).toBeGreaterThanOrEqual(53); expect(n.note).toBeLessThanOrEqual(77); }
          const part = (n.at / beatS) % 1;
          if (n.part === 'hat' && part > 0.4 && part < 0.7) off.push(part);
        }
      }
      if (kind === 'calm') continue;
      const swing = off.reduce((a, b) => a + b, 0) / off.length;
      expect(swing).toBeGreaterThan(0.54);
      expect(swing).toBeLessThan(0.62);
    }
  });
  test('the melody never rubs against the chord', () => {
    for (const b of SEEDS.flatMap((s) => compose('break', 25, s))) {
      const chord = b.notes.filter((n) => n.part === 'pad').map((n) => n.note % 12);
      for (const n of b.notes) {
        if (!LEADS.has(n.part) || chord.includes(n.note % 12)) continue;
        for (const c of chord) expect([1, 11]).not.toContain((n.note - c + 120) % 12);
      }
    }
  });
});

describe('the tape', () => {
  const job = (bar: Bar): Job => {
    const track = (): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] => {
      const length = Math.ceil(printSeconds(bar) * TAPE_RATE);
      return [new Float32Array(length), new Float32Array(length)];
    };
    return { bar, dry: track(), wet: track(), done: 0 };
  };
  test('begins and ends in silence, and is the same in slices', () => {
    const bars = compose('break', 1, 4);
    const [a, b] = [new Tape(createRng(8)), new Tape(createRng(8))];
    for (const bar of bars) {
      const [whole, sliced] = [job(bar), job(bar)];
      expect(a.print(whole)).toBe(true);
      let calls = 1;
      while (!b.print(sliced, 7)) calls++;
      expect(calls).toBe(Math.ceil(bar.notes.length / 7));
      for (const kind of ['dry', 'wet'] as const) for (const side of [0, 1] as const) {
        const d = whole[kind][side];
        expect(d.every(Number.isFinite)).toBe(true);
        expect(Math.abs(d[0]!)).toBeLessThan(1e-3);
        expect(d.at(-1)).toBe(0);
        expect(d.every((v, i) => v === sliced[kind][side][i])).toBe(true);
      }
    }
  });
  test('is in tune', () => {
    const tape = new Tape(createRng(8));
    for (const [part, note] of [['rhodes', 69], ['felt', 57], ['pad', 60], ['bass', 41], ['box', 81], ['kalimba', 77]] as const) {
      const one = job({ kind: 'focus', chord: 'F', lengthS: 3, notes: [{ part, note, at: 0, level: 1, lengthS: 3, pan: 0 }] });
      tape.print(one);
      const d = part === 'bass' ? one.dry[0] : one.wet[0];
      const strength = (cents: number): number => {
        const w = (2 * Math.PI * 440 * 2 ** ((note - 69) / 12 + cents / 1200)) / TAPE_RATE;
        let [x, y] = [0, 0];
        // A smooth window over the first second and a half.
        for (let i = 0; i < 36000; i++) {
          const v = d[i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 36000));
          x += v * Math.cos(w * i);
          y += v * Math.sin(w * i);
        }
        return Math.hypot(x, y);
      };
      const best = Array.from({ length: 9 }, (_, i) => (i - 4) * 5).reduce((a, b) => (strength(b) > strength(a) ? b : a));
      expect(Math.abs(best), `${part} ${note}`).toBeLessThanOrEqual(10);
    }
  });
});
