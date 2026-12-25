import { describe, expect, test, vi } from 'vitest';
import type { NightId } from '../../src/shared/contracts.ts';
import { BROKEN, NORMAL, PLAYERS, playNight, type Placement, type Player, type Run } from './players.ts';

// Hundreds of whole nights: quick alone, slow on a busy computer.
vi.setConfig({ testTimeout: 60_000 });

const NIGHTS: NightId[] = [1, 2, 3];
const SEEDS = [1, 2, 3, 4, 5, 6];
const played = new Map<string, Run>();
/** Nights with random rooms are used by several tests; each is played once. */
function once(night: NightId, player: Player, seed: number): Run {
  const key = `${night} ${seed} ${JSON.stringify(player)}`;
  const run = played.get(key) ?? playNight(night, player, seed);
  played.set(key, run);
  return run;
}
const median = (v: number[]): number => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]!;
const mean = (runs: Run[], f: (r: Run) => number): number => runs.reduce((s, r) => s + f(r), 0) / runs.length;

describe('scripted players', () => {
  for (const [name, player] of Object.entries(PLAYERS)) {
    test(`${name} finishes every night in a pleasant time`, () => {
      for (const night of NIGHTS) {
        const runs = SEEDS.map((s) => once(night, player, s));
        expect(runs.every((r) => r.finished)).toBe(true);
        const times = runs.map((r) => r.timeS);
        expect(Math.max(...times)).toBeLessThan(300);
        expect(median(times)).toBeGreaterThan(130);
        // Something encouraging happens at least about once per breath.
        expect(Math.max(...runs.map((r) => r.longestLullS))).toBeLessThan(7.6);
      }
    });
  }

  test('a normal night lasts 2.5 to 4.5 minutes', () => {
    for (const night of NIGHTS) {
      const m = median(SEEDS.map((s) => once(night, NORMAL, s).timeS));
      expect(m).toBeGreaterThanOrEqual(145);
      expect(m).toBeLessThanOrEqual(270);
    }
  });

  for (const [name, player] of Object.entries(BROKEN)) {
    test(`no dead end: ${name}`, () => {
      for (const night of NIGHTS) {
        for (const seed of SEEDS.slice(0, 4)) {
          const r = once(night, player, seed);
          expect(r.finished).toBe(true);
          expect(r.timeS).toBeLessThan(330);
          expect(r.longestLullS).toBeLessThan(7.6);
        }
      }
    });
  }
});

describe('fairness', () => {
  test('fast breathing is never quicker', () => {
    for (const night of NIGHTS) {
      const normal = mean(SEEDS.map((s) => once(night, NORMAL, s)), (r) => r.timeS);
      const fast = mean(SEEDS.map((s) => once(night, PLAYERS.fastBreather!, s)), (r) => r.timeS);
      expect(fast).toBeGreaterThan(normal);
    }
  });

  test('very long breaths are not quicker than ordinary ones', () => {
    const long = { ...NORMAL, breathS: 12, pace: 1 };
    const calm = { ...NORMAL, breathS: 6, pace: 1 };
    const time = (p: typeof NORMAL): number => mean(SEEDS.map((s) => once(1, p, s)), (r) => r.timeS);
    expect(time(long)).toBeGreaterThan(time(calm));
  });

  test('the same seed and player give exactly the same night', () => {
    const a = playNight(3, PLAYERS.clumsy!, 42);
    const b = playNight(3, PLAYERS.clumsy!, 42);
    expect(a.events).toEqual(b.events);
    expect(a.final).toEqual(b.final);
    expect(playNight(3, PLAYERS.clumsy!, 43).events).not.toEqual(a.events);
  });
});

describe('rooms matter', () => {
  const compare = (night: NightId, good: Placement, bad: Placement): [Run[], Run[]] =>
    [SEEDS.map((s) => playNight(night, NORMAL, s, good)), SEEDS.map((s) => playNight(night, NORMAL, s, bad))];

  test('Night 1: rooms side by side are quicker and earn more than rooms apart', () => {
    const [near, apart] = compare(1,
      { pip: 'quilt', bramble: 'hearth', olive: 'pantry' }, { pip: 'moon', bramble: 'pantry', olive: 'attic' });
    expect(mean(near, (r) => r.timeS)).toBeLessThan(mean(apart, (r) => r.timeS) - 5);
    expect(mean(near, (r) => r.final.result!.goodNeighbours))
      .toBeGreaterThan(mean(apart, (r) => r.final.result!.goodNeighbours));
  });

  test('Night 2: Tofu next to a sleepy bear causes trouble', () => {
    const [good, bad] = compare(2,
      { bramble: 'moon', tofu: 'pantry', pip: 'hearth', olive: 'quilt' },
      { bramble: 'pantry', tofu: 'hearth', pip: 'attic', olive: 'moon' });
    expect(mean(good, (r) => r.final.result!.strayGiggles)).toBeLessThan(mean(bad, (r) => r.final.result!.strayGiggles));
    expect(mean(good, (r) => r.final.result!.stars)).toBeGreaterThan(mean(bad, (r) => r.final.result!.stars) + 0.5);
  });

  test('Night 3: keeping the quiet Moon Room for the last smiler pays off', () => {
    const [good, bad] = compare(3,
      { tofu: 'quilt', olive: 'hearth', mochi: 'pantry', bramble: 'attic', pip: 'moon' },
      { tofu: 'attic', olive: 'hearth', mochi: 'pantry', bramble: 'moon', pip: 'quilt' });
    expect(mean(good, (r) => r.final.result!.stars)).toBeGreaterThan(mean(bad, (r) => r.final.result!.stars) + 0.3);
    expect(mean(good, (r) => r.timeS)).toBeLessThan(mean(bad, (r) => r.timeS));
  });
});
