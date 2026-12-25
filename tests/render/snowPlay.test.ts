import { describe, expect, it } from 'vitest';
import type { StudyState } from '../../src/shared/contracts.ts';
import { CLOCK_SPOT, FORT_SPOT, SnowPlay, YARD } from '../../src/render/snowPlay.ts';

const DT = 1 / 30;
const study = (over: Partial<StudyState> = {}): StudyState => ({ phase: 'focus', running: true, progress: 0.4, remainingS: 900, round: 1, ...over });

function watch(seconds: number, state: StudyState, seed: number, reduced = false) {
  const p = new SnowPlay(seed);
  p.setSnowmen(1, 0);
  const seen = new Map<string, number>();
  const looked = new Map(p.mates.map((m) => [m.id, 0]));
  let longest = 0;
  let overlap = 0;
  let fastest = 0;
  let running = 0;
  let hits = 0;
  let taken = 0;
  let placed = 0;
  let idle = 0;
  let longestIdle = 0;
  let outside = 0;
  for (let i = 0; i < seconds / DT; i++) {
    const before = p.mates.map((m) => ({ x: m.x, z: m.z }));
    p.update(DT, state, reduced);
    const events = p.drain();
    hits += events.filter((e) => e.type === 'hit').length;
    taken += events.filter((e) => e.type === 'take').length;
    placed += events.filter((e) => e.type === 'place').length;
    idle = p.mates.some((m) => m.holding !== null || m.action === 'scoop' || m.plan === 'scoop') ? 0 : idle + DT;
    longestIdle = Math.max(longestIdle, idle);
    p.mates.forEach((m, k) => {
      if (!Number.isFinite(m.x + m.z + m.yaw + m.lift) || m.x < YARD.left || m.x > YARD.right || m.z < YARD.back || m.z > YARD.front) outside++;
      fastest = Math.max(fastest, Math.hypot(m.x - before[k]!.x, m.z - before[k]!.z) / DT);
      if (m.moving) running++;
      else seen.set(`${m.id}:${m.action}`, (seen.get(`${m.id}:${m.action}`) ?? 0) + DT);
      const facing = !m.moving && ['look', 'wave', 'cheer', 'sit'].includes(m.action);
      looked.set(m.id, facing ? 0 : looked.get(m.id)! + DT);
      longest = Math.max(longest, looked.get(m.id)!);
      for (const s of [CLOCK_SPOT, FORT_SPOT]) if (Math.hypot(m.x - s.x, m.z - s.z) < 0.35) overlap++;
      for (const o of p.mates) if (o !== m && Math.hypot(m.x - o.x, m.z - o.z) < (m.size + o.size) * 0.55) overlap++;
    });
  }
  const frames = (seconds / DT) * p.mates.length;
  return { seen, longest, overlap: overlap / frames, fastest, running: running / frames, hits, outside, taken, placed, longestIdle, p };
}

describe('Snow Day play', () => {
  it('runs a whole focus session without getting stuck, colliding or wandering off', () => {
    for (const seed of [1, 7, 42]) {
      const r = watch(1500, study(), seed);
      expect(r.outside).toBe(0);
      expect(r.overlap).toBeLessThan(0.01);
      expect(r.fastest).toBeLessThan(3.2);
      expect(r.running).toBeGreaterThan(0.12);
      expect(r.running).toBeLessThan(0.6);
      expect(new Set([...r.seen.keys()].map((k) => k.split(':')[1])).size).toBeGreaterThanOrEqual(7);
    }
  });

  it('every guest turns to the player regularly', () => {
    for (const seed of [3, 11]) expect(watch(600, study(), seed).longest).toBeLessThan(60);
  });

  it('is livelier in the break than while the player concentrates', () => {
    const focus = watch(600, study(), 5);
    const rest = watch(600, study({ phase: 'break' }), 5);
    expect(rest.hits).toBeGreaterThan(focus.hits * 1.5);
    expect([...focus.seen.keys()].some((k) => k.endsWith(':pat'))).toBe(true);
    expect([...rest.seen.keys()].some((k) => k.endsWith(':pat'))).toBe(false);
  });

  it('keeps building while the player concentrates, and what is picked up gets to the snowman', () => {
    for (const seed of [2, 13]) {
      const r = watch(900, study(), seed);
      expect(r.placed).toBeGreaterThan(60);
      expect(r.placed / r.taken).toBeGreaterThan(0.9);
      expect(r.longestIdle).toBeLessThan(40);
      const rest = watch(300, study({ phase: 'break' }), seed);
      expect(rest.taken).toBe(0);
    }
  });

  it('greets every change of phase, and waits quietly while paused', () => {
    const p = new SnowPlay(9);
    p.setSnowmen(1, 0);
    p.update(DT, study({ phase: 'ready', running: false }), false);
    p.update(DT, study(), false);
    expect(p.drain().filter((e) => e.type === 'cheer')).toHaveLength(5);
    const paused = watch(120, study({ running: false }), 9);
    expect(paused.running).toBeLessThan(0.3);
    expect(paused.hits).toBeLessThan(3);
  });
});
