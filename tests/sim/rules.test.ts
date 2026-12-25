import { describe, expect, test } from 'vitest';
import type { GameEvent, GameSim, GuestId, RoomId, SignalEvent, SignalState } from '../../src/shared/contracts.ts';
import { NIGHT_GUESTS } from '../../src/shared/contracts.ts';
import { createSim } from '../../src/sim/index.ts';
import { idleSignal, playNight, PLAYERS } from './players.ts';

const breath: SignalEvent = { type: 'breath', depth: 0.8, durationMs: 5000, pace: 1 };

function run(sim: GameSim, seconds: number, over: Partial<SignalState> = {}, every?: [SignalEvent, number]): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 1; i <= Math.round(seconds * 30); i++) {
    const due = every && i % Math.round(every[1] * 30) === 0 ? [every[0]] : [];
    out.push(...sim.step(idleSignal(over), due));
  }
  return out;
}

function settle(sim: GameSim, guest: GuestId, room: RoomId): void {
  for (let i = 0; i < 3000 && !sim.snapshot.guests.some((g) => g.id === guest && g.phase === 'knocking'); i++) run(sim, 1 / 30);
  sim.dispatch({ type: 'openDoor' });
  sim.dispatch({ type: 'assignRoom', guest, room });
  run(sim, 4.5);
}

const guest = (sim: GameSim, id: GuestId) => sim.snapshot.guests.find((g) => g.id === id)!;
const types = (events: GameEvent[]): string[] => events.map((e) => e.type);

function night(n: 1 | 2 | 3, seed = 5): GameSim {
  const sim = createSim();
  sim.dispatch({ type: 'startNight', night: n, seed });
  return sim;
}

describe('door and rooms', () => {
  test('knock, choose, walk, arrive, and get attention', () => {
    const sim = night(1);
    expect(types(run(sim, 2))).toContain('knock');
    sim.dispatch({ type: 'openDoor' });
    expect(guest(sim, 'pip').phase).toBe('choosing');
    sim.dispatch({ type: 'assignRoom', guest: 'pip', room: 'moon' });
    const events = types(run(sim, 5));
    expect(events).toContain('roomAssigned');
    expect(events).toContain('arrived');
    expect(sim.snapshot.attending).toBe('pip');
    expect(sim.snapshot.roomOf.moon).toBe('pip');
  });

  test('looking at nobody does not stall the night', () => {
    const sim = night(1);
    settle(sim, 'pip', 'moon');
    sim.dispatch({ type: 'attend', guest: null });
    run(sim, 3);
    expect(sim.snapshot.attending).toBeNull();
    run(sim, 4);
    expect(sim.snapshot.attending).toBe('pip');
  });

  test('unknown or impossible commands are ignored', () => {
    const sim = createSim();
    sim.dispatch({ type: 'openDoor' });
    sim.dispatch({ type: 'attend', guest: 'pip' });
    expect(run(sim, 1)).toEqual([]);
    sim.dispatch({ type: 'startNight', night: 1, seed: 5 });
    sim.dispatch({ type: 'beginLightsOut' });
    sim.dispatch({ type: 'attend', guest: 'mochi' });
    sim.dispatch({ type: 'attend', guest: 'pip' });
    sim.dispatch({ type: 'assignRoom', guest: 'pip', room: 'cellar' as RoomId });
    expect(sim.snapshot.lightsOut).toBeNull();
    expect(sim.snapshot.attending).toBeNull();
    expect(guest(sim, 'pip').room).toBeNull();
  });

  test('a taken room is refused', () => {
    const sim = night(2);
    settle(sim, 'bramble', 'moon');
    run(sim, 60);
    sim.dispatch({ type: 'openDoor' });
    sim.dispatch({ type: 'assignRoom', guest: 'tofu', room: 'moon' });
    expect(guest(sim, 'tofu').phase).toBe('choosing');
  });
});

describe('tracking', () => {
  test('nothing advances while tracking is lost, and it resumes', () => {
    const sim = night(1);
    settle(sim, 'pip', 'moon');
    run(sim, 1, { smile: 0.8 });
    const before = sim.snapshot;
    const events = run(sim, 10, { tracking: 'lost', smile: 1, eyesClosed: true }, [breath, 2]);
    expect(events).toEqual([]);
    expect(sim.snapshot.frozen).toBe(true);
    expect(sim.snapshot.timeS).toBe(before.timeS);
    expect(guest(sim, 'pip').uncurl).toBe(guest({ snapshot: before } as GameSim, 'pip').uncurl);
    expect(guest(sim, 'pip').mirror.smile).toBeLessThan(0.05);
    run(sim, 1, { smile: 0.8 });
    expect(guest(sim, 'pip').uncurl).toBeGreaterThan(before.guests[0]!.uncurl);
  });

  test('broken numbers never reach the snapshot', () => {
    const sim = night(1);
    settle(sim, 'pip', 'moon');
    run(sim, 3, { smile: NaN, surprise: NaN, breath: { ready: true, level: NaN, phase: 'inhale' } },
      [{ type: 'breath', depth: NaN, durationMs: NaN, pace: NaN }, 1]);
    const p = guest(sim, 'pip');
    for (const v of [p.sleepiness, p.uncurl, ...Object.values(p.mirror)]) expect(Number.isFinite(v)).toBe(true);
  });
});

describe('a breath that cannot be read', () => {
  const unread = { breath: { ready: false, level: 0, phase: 'none' as const } };
  /** How far the belly moved over some seconds. */
  const swing = (sim: GameSim, id: GuestId, seconds: number, over: Partial<SignalState>): number => {
    const seen: number[] = [];
    for (let i = 0; i < seconds * 30; i++) { run(sim, 1 / 30, over); seen.push(guest(sim, id).mirror.breath); }
    return Math.max(...seen) - Math.min(...seen);
  };

  test('the visited bear waits with a still belly, even through a yawn, and is never said to have caught a breath', () => {
    const sim = night(2);
    settle(sim, 'bramble', 'moon');
    run(sim, 1, unread);
    expect(swing(sim, 'bramble', 9, unread)).toBeLessThan(0.02);
    expect(types(run(sim, 20, unread))).not.toContain('caught');
    // Patience still brings sleep in the end.
    expect(guest(sim, 'bramble').sleepiness).toBeGreaterThan(0);
  });

  test('Pip only waits for a breath once uncurled', () => {
    const sim = night(1);
    settle(sim, 'pip', 'moon');
    expect(swing(sim, 'pip', 6, unread)).toBeGreaterThan(0.3);
    run(sim, 5, { ...unread, smile: 0.8 });
    expect(guest(sim, 'pip').uncurl).toBe(1);
    run(sim, 1, unread);
    expect(swing(sim, 'pip', 6, unread)).toBeLessThan(0.02);
  });
});

describe('guests', () => {
  test('the attended face answers within 250 ms', () => {
    const sim = night(1);
    settle(sim, 'pip', 'moon');
    run(sim, 0.2, { smile: 0.9, surprise: 0.4 });
    expect(guest(sim, 'pip').mirror.smile).toBeGreaterThan(0.75);
  });

  test('Pip uncurls with a smile and never curls up again', () => {
    const sim = night(1);
    settle(sim, 'pip', 'moon');
    const events = run(sim, 4.2, { smile: 0.8 });
    expect(events.filter((e) => e.type === 'caught').length).toBe(3);
    expect(types(events)).toContain('uncurled');
    run(sim, 5);
    expect(guest(sim, 'pip').uncurl).toBe(1);
  });

  test('Tofu fails only the current gag, and the gags get longer', () => {
    const sim = night(2);
    settle(sim, 'bramble', 'moon');
    run(sim, 50);
    settle(sim, 'tofu', 'pantry');
    sim.dispatch({ type: 'attend', guest: 'tofu' });
    const starts: { t: number; index: number }[] = [];
    const ends: number[] = [];
    let failed = false;
    for (let i = 0; i < 90 * 30 && ends.length < 3; i++) {
      const gag = guest(sim, 'tofu').gag;
      const laugh = !failed && gag?.index === 1 && gag.t > 0.5;
      for (const e of run(sim, 1 / 30, { smile: laugh ? 0.9 : 0 })) {
        if (e.type === 'gagStart') starts.push({ t: i / 30, index: e.index });
        if (e.type === 'gagSurvived') ends.push(i / 30);
        if (e.type === 'gagFailed') failed = true;
      }
    }
    expect(starts.map((s) => s.index)).toEqual([0, 1, 1, 2]);
    expect(ends[2]! - starts[3]!.t).toBeGreaterThan(ends[0]! - starts[0]!.t + 1);
    run(sim, 0.1);
    expect(guest(sim, 'tofu').phase).toBe('asleep');
  });

  test('Tofu gives up a joke that fails four times, after having its laugh', () => {
    const sim = night(3);
    settle(sim, 'tofu', 'moon');
    const log: { t: number; e: GameEvent }[] = [];
    for (let i = 0; i < 90 * 30 && !log.some((l) => l.e.type === 'gagSurvived'); i++) {
      const gag = guest(sim, 'tofu').gag;
      for (const e of run(sim, 1 / 30, { smile: gag && gag.t > 0.4 ? 1 : 0 })) log.push({ t: i / 30, e });
    }
    const fails = log.filter((l) => l.e.type === 'gagFailed');
    const end = log.find((l) => l.e.type === 'gagSurvived')!;
    expect(fails).toHaveLength(4);
    expect(end.t - fails[3]!.t).toBeGreaterThan(1.5);
  });

  test('Mochi ends with eyes closed and only ever asks for possible faces', () => {
    for (let seed = 1; seed < 9; seed++) {
      const sim = night(3, seed);
      const faces = guest(sim, 'mochi').copy!.sequence;
      expect(faces).toHaveLength(5);
      expect(faces[4]).toBe('eyesClosed');
      faces.slice(1).forEach((f, i) => expect(f).not.toBe(faces[i]));
    }
  });

  test('Mochi shows a face, waits for it, and copies the player straight back', () => {
    const sim = night(3, 2);
    settle(sim, 'tofu', 'moon');
    for (let i = 0; i < 300 && guest(sim, 'mochi').phase === 'away'; i++) {
      run(sim, 1);
      const door = sim.snapshot.guests.find((g) => g.phase === 'knocking');
      if (door && door.id !== 'mochi') settle(sim, door.id, 'quilt');
    }
    settle(sim, 'mochi', 'pantry');
    sim.dispatch({ type: 'attend', guest: 'mochi' });
    const before = guest(sim, 'mochi').copy!;
    for (let i = 0; i < 300 && guest(sim, 'mochi').copy!.showing; i++) run(sim, 1 / 30);
    const face = before.sequence[before.step]!;
    const events = face === 'blink' ? run(sim, 1, {}, [{ type: 'blink' }, 0.5])
      : face === 'smile' ? run(sim, 0.6, { smile: 0.5 }) : run(sim, 2, {}, [breath, 1.5]);
    expect(events).toContainEqual({ type: 'copyOk', step: before.step });
    expect(guest(sim, 'mochi').copy!.step).toBe(before.step + 1);
  });

  test('each guest has at most one false ending', () => {
    const sim = night(1);
    settle(sim, 'pip', 'moon');
    run(sim, 5, { smile: 0.5 });
    run(sim, 120, {}, [breath, 5]);
    settle(sim, 'bramble', 'pantry');
    sim.dispatch({ type: 'attend', guest: 'bramble' });
    const events = run(sim, 120, {}, [breath, 5]);
    expect(events.filter((e) => e.type === 'stirred')).toEqual([{ type: 'stirred', guest: 'bramble', reason: 'falseEnding' }]);
    expect(guest(sim, 'bramble').phase).toBe('asleep');
  });
});

describe('contagion', () => {
  test('a broad smile sets off the neighbours; a short or gentle one does not', () => {
    const start = (): GameSim => {
      const sim = night(1);
      settle(sim, 'pip', 'quilt');
      run(sim, 5, { smile: 0.5 });
      run(sim, 40, {}, [breath, 5]);
      settle(sim, 'bramble', 'hearth');
      sim.dispatch({ type: 'attend', guest: 'bramble' });
      run(sim, 1);
      return sim;
    };
    const calm = start();
    expect(guest(calm, 'pip').phase).not.toBe('awake');
    expect(types(run(calm, 6, { smile: 0.45 }))).not.toContain('giggleSpread');
    expect(types([...run(calm, 0.9, { smile: 0.9 }), ...run(calm, 2)])).not.toContain('stirred');
    const loud = types(run(start(), 3.2, { smile: 0.95 }));
    expect(loud.some((t) => t === 'stirred' || t === 'giggleSpread')).toBe(true);
  });

  test('a sleeping neighbour chuckles first, at no cost, and only then wakes up', () => {
    const sim = night(1);
    settle(sim, 'pip', 'quilt');
    run(sim, 5, { smile: 0.5 });
    for (let i = 0; i < 200 && guest(sim, 'pip').phase !== 'asleep'; i++) run(sim, 1, {}, [{ ...breath, durationMs: 1000 }, 1]);
    settle(sim, 'bramble', 'hearth');
    sim.dispatch({ type: 'attend', guest: 'bramble' });
    const early = run(sim, 1.5, { smile: 0.9 });
    expect(early.filter((e) => e.type === 'giggleSpread')).toEqual([{ type: 'giggleSpread', from: 'bramble', to: 'pip' }]);
    expect(guest(sim, 'pip').giggling).toBe(true);
    expect(guest(sim, 'pip').mirror.smile).toBeGreaterThan(0.7);
    expect([guest(sim, 'pip').phase, guest(sim, 'pip').sleepiness]).toEqual(['asleep', 1]);
    expect(run(sim, 1.6, { smile: 0.9 })).toContainEqual({ type: 'stirred', guest: 'pip', reason: 'giggle' });
    expect(guest(sim, 'pip').phase).toBe('drowsy');
  });

  test('surprise makes the inn hop, once per gasp', () => {
    const sim = night(1);
    settle(sim, 'pip', 'moon');
    expect(types(run(sim, 20, { surprise: 0.9 })).filter((t) => t === 'innHop')).toHaveLength(1);
  });
});

describe('lights out', () => {
  // Nothing is read at all: patience alone brings every guest to sleep.
  const asleep = (): GameSim => {
    const sim = night(1);
    const rooms: RoomId[] = ['moon', 'quilt', 'hearth'];
    (['pip', 'bramble', 'olive'] as const).forEach((id, i) => settle(sim, id, rooms[i]!));
    for (let i = 0; i < 400 && !sim.snapshot.allAsleep; i++) run(sim, 1);
    expect(sim.snapshot.allAsleep).toBe(true);
    expect(sim.snapshot.guests.some((g) => g.giggling)).toBe(false);
    sim.dispatch({ type: 'beginLightsOut' });
    return sim;
  };

  test('eyes closed for four seconds, chime, eyes open, morning', () => {
    const sim = asleep();
    expect(types(run(sim, 3.8, { eyesClosed: true }))).not.toContain('chime');
    expect(types(run(sim, 0.4, { eyesClosed: true }))).toContain('chime');
    expect(types(run(sim, 3, { eyesClosed: true }))).not.toContain('morning');
    expect(types(run(sim, 0.4))).toContain('morning');
    expect(sim.snapshot.result!.stars).toBeGreaterThanOrEqual(1);
    expect(sim.snapshot.result!.keepsakes.length).toBeGreaterThan(0);
  });

  test('works when eyes are never read', () => {
    const events = types(run(asleep(), 15));
    expect(events).toContain('chime');
    expect(events).toContain('morning');
  });

  test('losing sight of the player never stops the chime or the morning', () => {
    // Olive read these eyes, so the longer wait for closed eyes would apply if the player were in view.
    const sim = asleep();
    run(sim, 1, { eyesClosed: true });
    const lost = types(run(sim, 15, { tracking: 'lost', eyesClosed: true }));
    expect(lost).toContain('chime');
    expect(lost).toContain('morning');
  });

  test('a face that leaves after the chime does not cut to morning at once', () => {
    const sim = asleep();
    run(sim, 4.2, { eyesClosed: true });
    expect(types(run(sim, 1.5, { tracking: 'lost' }))).not.toContain('morning');
    expect(types(run(sim, 1, { tracking: 'lost' }))).toContain('morning');
  });

  test('a stuck eyes-closed signal still reaches morning', () => {
    expect(types(run(asleep(), 25, { eyesClosed: true }))).toContain('morning');
  });

  test('allAsleep is announced once and nobody wakes afterwards', () => {
    const sim = asleep();
    const events = types(run(sim, 5, { smile: 1, eyesClosed: false }));
    expect(events).not.toContain('allAsleep');
    expect(events).not.toContain('stirred');
  });
});

test('waking a guest and settling it again never adds to the neighbour star', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const { final } = playNight(3, PLAYERS.clumsy!, seed,
      { tofu: 'pantry', olive: 'moon', mochi: 'quilt', bramble: 'hearth', pip: 'attic' });
    // Whoever falls asleep first has no sleeper to lie beside, however often it is woken later.
    expect(final.result!.goodNeighbours).toBeLessThan(NIGHT_GUESTS[3].length);
  }
});
