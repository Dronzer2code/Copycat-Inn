import {
  NIGHT_GUESTS, ROOM_ADJACENCY,
  type GameEvent, type GameSnapshot, type GuestId, type NightId, type RoomId,
  type SignalEvent, type SignalState,
} from '../../src/shared/contracts.ts';
import { createSim } from '../../src/sim/index.ts';
import { createRng } from '../../src/sim/rng.ts';
import { STEP_S } from '../../src/sim/tuning.ts';

export const ROOMS = Object.keys(ROOM_ADJACENCY) as RoomId[];

/** A rough person: reacts late, breathes at their own speed, laughs when they should not. */
export interface Player {
  breathS: number;
  pace: number;
  blinkEveryS: number;
  smileMax: number;
  reactS: number;
  /** Chance per second of an unwanted laugh, and how much gags add to it. */
  laugh: number;
  gagLaugh: number;
  laughS: number;
  wanderEveryS?: number;
  /** Tracking drops for dropS every dropEveryS. */
  dropEveryS?: number;
  dropS?: number;
  eyes?: boolean;
  breath?: boolean;
  smileStuck?: boolean;
  talks?: boolean;
}

export const NORMAL: Player = {
  breathS: 4.6, pace: 0.85, blinkEveryS: 1.9, smileMax: 0.8, reactS: 0.8, laugh: 0.008, gagLaugh: 0.05, laughS: 1.6,
};

export const PLAYERS: Record<string, Player> = {
  attentive: { ...NORMAL, reactS: 0.5, pace: 0.95, laugh: 0.002, gagLaugh: 0.02 },
  normal: NORMAL,
  clumsy: { ...NORMAL, reactS: 1.3, laugh: 0.05, gagLaugh: 0.25, laughS: 2.6 },
  slowBreather: { ...NORMAL, breathS: 10.5, pace: 1 },
  fastBreather: { ...NORMAL, breathS: 1.8, pace: 0.1 },
  weakSmile: { ...NORMAL, smileMax: 0.22 },
  wanderer: { ...NORMAL, wanderEveryS: 7 },
  dropouts: { ...NORMAL, dropEveryS: 14, dropS: 3 },
};

export const BROKEN: Record<string, Player> = {
  noEyes: { ...NORMAL, eyes: false },
  noBreath: { ...NORMAL, breath: false },
  noSmile: { ...NORMAL, smileMax: 0 },
  nothingReads: { ...NORMAL, eyes: false, breath: false, smileMax: 0 },
  smileStuckOn: { ...NORMAL, smileStuck: true },
  neverStopsTalking: { ...NORMAL, talks: true },
};

export type Placement = Partial<Record<GuestId, RoomId>>;

export interface Run {
  finished: boolean;
  timeS: number;
  events: { t: number; e: GameEvent }[];
  final: GameSnapshot;
  /** Longest stretch without any encouraging event while tracking was fine. */
  longestLullS: number;
}

export function idleSignal(over: Partial<SignalState> = {}): SignalState {
  return {
    source: 'replay', tracking: 'ok', hint: null, breath: { ready: true, level: 0.3, phase: 'pause' },
    smile: 0, surprise: 0, eyesClosed: false, talking: false, pulseBpm: null, ...over,
  };
}

const WINS = new Set(['caught', 'uncurled', 'gagStart', 'gagSurvived', 'gagFailed', 'copyShow', 'copyOk', 'copyMiss',
  'arrived', 'knock', 'roomAssigned', 'drowsy', 'asleep', 'stirred', 'chime', 'allAsleep', 'morning']);

export function playNight(
  night: NightId, player: Player, seed: number, placement: Placement = {}, limitS = 1200,
  watch?: (snapshot: GameSnapshot, signal: SignalState, events: readonly GameEvent[]) => void,
): Run {
  const sim = createSim();
  const rng = createRng(seed * 7919 + night);
  const events: Run['events'] = [];
  sim.dispatch({ type: 'startNight', night, seed });

  let clock = 0;
  let breathT = rng() * player.breathS;
  let nextBlink = player.blinkEveryS;
  let laughUntil = -1;
  let smile = 0;
  let wanderAt = player.wanderEveryS ?? Infinity;
  let doorAt = -1;
  let assignAt = -1;
  let wantSmile = false;
  let smileFrom = 0;
  let closedSince = -1;
  let closeAt = -1;
  let lastWin = 0;
  let sleepyAtWin = 0;
  let longestLullS = 0;
  let turnSince = -1;

  while (clock < limitS) {
    clock += STEP_S;
    const s = sim.snapshot;
    if (s.result) break;
    const dropped = player.dropEveryS !== undefined && clock % player.dropEveryS > player.dropEveryS - player.dropS!;
    const a = s.guests.find((g) => g.id === s.attending);
    const awake = a && a.phase !== 'asleep' ? a : undefined;

    // Hands: the door, the rooms, wandering.
    const door = s.guests.find((g) => g.phase === 'knocking');
    if (door) {
      if (doorAt < 0) doorAt = clock + player.reactS + 0.6;
      if (clock >= doorAt) { sim.dispatch({ type: 'openDoor' }); doorAt = -1; }
    }
    const choosing = s.guests.find((g) => g.phase === 'choosing');
    if (choosing) {
      if (assignAt < 0) assignAt = clock + player.reactS + 1.6;
      if (clock >= assignAt) {
        const free = ROOMS.filter((r) => !s.roomOf[r]);
        const wish = placement[choosing.id];
        const room = wish && free.includes(wish) ? wish : free[Math.floor(rng() * free.length)]!;
        sim.dispatch({ type: 'assignRoom', guest: choosing.id, room });
        assignAt = -1;
      }
    }
    if (clock >= wanderAt) {
      wanderAt = clock + player.wanderEveryS! * (0.6 + rng() * 0.8);
      const beds = s.guests.filter((g) => ['awake', 'drowsy', 'asleep'].includes(g.phase));
      if (beds.length) sim.dispatch({ type: 'attend', guest: beds[Math.floor(rng() * beds.length)]!.id });
    }
    if (s.allAsleep && !s.lightsOut) sim.dispatch({ type: 'beginLightsOut' });

    // Face: what this guest wants, after a human delay.
    const turn = awake?.copy && !awake.copy.showing ? awake.copy.sequence[awake.copy.step] : undefined;
    turnSince = turn ? (turnSince < 0 ? clock : turnSince) : -1;
    const myTurn = turnSince >= 0 && clock - turnSince > player.reactS;
    const askSmile = (awake?.id === 'pip' && awake.uncurl < 1) || (turn === 'smile' && myTurn);
    if (askSmile && !wantSmile) smileFrom = clock + (turn ? 0 : player.reactS);
    wantSmile = askSmile;
    const gag = awake?.gag;
    const laughChance = player.laugh + (gag ? player.gagLaugh * (0.5 + gag.index * 0.5) : 0);
    if (clock > laughUntil && rng() < laughChance * STEP_S) laughUntil = clock + player.laughS * (0.6 + rng() * 0.8);
    // People hold a smile for a while, then rest their cheeks.
    const wave = (clock - smileFrom) % 4.6 < 3.6;
    const goal = player.smileStuck ? 1 : (askSmile && clock > smileFrom && wave) || clock < laughUntil ? player.smileMax : 0.03;
    smile += (goal - smile) * 0.2;

    const askClosed = !!s.lightsOut && !s.lightsOut.chimed
      || (awake?.id === 'olive' && awake.sleepiness >= 0.79) || (turn === 'eyesClosed' && myTurn);
    if (askClosed && closeAt < 0) closeAt = clock + player.reactS;
    if (!askClosed) closeAt = -1;
    const shut = askClosed && clock >= closeAt;
    closedSince = shut ? (closedSince < 0 ? clock : closedSince) : -1;
    const eyesClosed = player.eyes !== false && closedSince >= 0 && clock - closedSince > 0.7;

    const heard: SignalEvent[] = [];
    breathT += STEP_S;
    const cycle = breathT / player.breathS;
    const level = 0.5 - 0.5 * Math.cos(cycle * Math.PI * 2);
    if (breathT >= player.breathS) {
      breathT = 0;
      if (player.breath !== false && !dropped) {
        heard.push({ type: 'breath', depth: 0.8, durationMs: player.breathS * 1000, pace: player.pace });
      }
    }
    if (clock >= nextBlink) {
      const lazy = awake?.id === 'olive' || turn === 'blink';
      nextBlink = clock + (lazy ? player.blinkEveryS : 3.8) * (0.7 + rng() * 0.6);
      if (player.eyes !== false && !shut && !dropped) heard.push({ type: 'blink' });
    }

    const signal = idleSignal({
      tracking: dropped ? 'lost' : 'ok',
      breath: player.breath === false
        ? { ready: false, level: 0, phase: 'none' }
        : { ready: true, level, phase: cycle % 1 < 0.5 ? 'inhale' : 'exhale' },
      smile, eyesClosed, talking: !!player.talks,
    });
    const out = sim.step(signal, heard);
    watch?.(sim.snapshot, signal, out);
    for (const e of out) events.push({ t: clock, e });
    const sleepy = sim.snapshot.guests.reduce((sum, g) => sum + g.sleepiness, 0);
    // The scale visibly moving counts as encouragement too.
    if (dropped || sleepy > sleepyAtWin + 0.05 || out.some((e) => WINS.has(e.type)) || (s.lightsOut && !s.result)
      // The player here never looks surprised, so an open mouth is the guest's own yawn.
      || sim.snapshot.guests.some((g) => g.id === sim.snapshot.attending && g.mirror.surprise > 0.4)) { lastWin = clock; sleepyAtWin = sleepy; }
    longestLullS = Math.max(longestLullS, clock - lastWin);
  }
  return { finished: sim.snapshot.result !== null, timeS: clock, events, final: sim.snapshot, longestLullS };
}

export const nightSize = (n: NightId): number => NIGHT_GUESTS[n].length;
