import { describe, expect, it } from 'vitest';
import type { StudyState } from '../../src/shared/contracts.ts';
import { dueShare, heftFor, SnowBuild } from '../../src/render/snowBuild.ts';
import { SnowPlay, type Load } from '../../src/render/snowPlay.ts';

const DT = 1 / 20;

/** One whole focus round, wired like the 3D world does it. */
function round(minutes: number, seed: number, reduced = false) {
  const total = minutes * 60;
  const play = new SnowPlay(seed);
  const build = new SnowBuild();
  let doneAtS = Infinity;
  let falls = 0;
  let bulk = 0;
  let trips = 0;
  let fastest = 0;
  for (let t = 0; t < total; t += DT) {
    const study: StudyState = { phase: 'focus', running: true, progress: t / total, remainingS: total - t, round: 1 };
    const due = dueShare(study);
    build.catchUp(due, total, false);
    const carried = new Set<Load>();
    for (const m of play.mates) if (m.holding !== null) carried.add(m.holding);
    play.need = build.need(due, carried);
    play.heft = heftFor(total);
    play.setSnowmen(1, 0);
    play.update(DT, study, reduced);
    for (const m of play.mates) if (m.moving) fastest = Math.max(fastest, m.v);
    for (const e of play.drain()) {
      if (e.type === 'place') build.press(e.load, e.load === 'snow' ? due : 1);
      if (e.type === 'thud') falls++;
      if (e.type === 'take' && e.load === 'snow') { trips++; bulk += play.mates.find((m) => m.id === e.guest)!.bulk; }
    }
    if (build.done && doneAtS === Infinity) doneAtS = t;
  }
  return { build, leftS: total - doneAtS, falls, bulk: bulk / trips, fastest };
}

describe('the snowman and the timer', () => {
  it('is finished by the guests themselves before the bell, however short the round is', () => {
    for (const minutes of [5, 10, 15, 25, 45]) {
      for (const seed of minutes > 25 ? [1] : [1, 2, 3, 4, 5, 6]) {
        const r = round(minutes, seed);
        expect(r.build.done, `${minutes} min, seed ${seed}`).toBe(true);
        expect(r.build.helped, `${minutes} min, seed ${seed}`).toBe(0);
        expect(r.leftS).toBeGreaterThan(0);
        // Not long before the bell either, or there would be nothing left to watch.
        expect(r.leftS).toBeLessThan(minutes * 60 * 0.3);
      }
    }
  });

  it('short rounds mean bigger chunks and more accidents, never faster feet', () => {
    const short = [1, 2, 3, 4, 5].map((s) => round(5, s));
    const long = [1, 2].map((s) => round(25, s));
    const mean = (list: { [k: string]: unknown }[], key: string) => list.reduce((sum, r) => sum + (r[key] as number), 0) / list.length;
    expect(mean(short, 'bulk')).toBeGreaterThan(mean(long, 'bulk') * 1.8);
    expect(Math.max(...short.map((r) => r.fastest))).toBeLessThanOrEqual(Math.max(...long.map((r) => r.fastest)) * 1.02);
    expect(mean(short, 'falls') / 5).toBeGreaterThan((mean(long, 'falls') / 25) * 1.5);
    expect(mean(short, 'falls')).toBeGreaterThanOrEqual(1);
  });

  it('nobody gets buried with reduced motion', () => {
    expect(round(5, 6, true).falls).toBe(0);
  });

  it('at the bell everything stands, even if nobody could carry anything', () => {
    const b = new SnowBuild();
    b.catchUp(1, 300, true);
    expect(b.done).toBe(true);
  });
});
