/**
 * Snow Day: what the guests do outside while the player studies. Nobody controls them. Each one picks its next idea,
 * runs there, does it, and now and then stops to look at the player.
 */
import type { GuestId, StudyState } from '../shared/contracts.ts';
import { GUESTS } from './assetContract.ts';
import { clamp, clamp01, damp, Rng, wrapAngle } from './mathx.ts';

export type PlayAction =
  | 'run' | 'look' | 'wave' | 'sit' | 'cheer' | 'pat' | 'throw' | 'flake' | 'dive' | 'flop' | 'copter'
  /** Building: dig up snow (or take a hat from the sled), carry it over, press it on. */
  | 'scoop' | 'place'
  /** Tripped, and the chunk came down on top. */
  | 'buried';

/** A lump of snow, or the index of a finished part such as the hat. */
export type Load = 'snow' | number;

export interface PlayPose {
  x: number;
  z: number;
  yaw: number;
  action: PlayAction;
  /** 0..1 through the current action. */
  t: number;
  moving: boolean;
  /** Metres covered, for the hop cycle and for rolling. */
  distance: number;
  hop: number;
  /** 0..1 through the airborne part of a hop, 0 on the ground. */
  air: number;
  /** 0..1 through the grounded part. */
  ground: number;
  lift: number;
  smile: number;
  surprise: number;
  /** Pip only: 0 rolled up, 1 open. */
  uncurl: number;
  /** What it has in its paws. */
  holding: Load | null;
  /** Size of the lump it carries; 1 is a snowball of 12 cm radius. */
  bulk: number;
  /** Too big to hug, so it is carried over the head. */
  overhead: boolean;
  /** 0..1 how heavy the load is for this guest. */
  strain: number;
  /** Seconds of laughing left. */
  laughS: number;
}

export interface ThrownBall { x: number; y: number; z: number; live: boolean }

/** What the world should show: puffs, stars and jolts. */
export type PlayEvent =
  | { type: 'hit'; guest: GuestId } | { type: 'puff'; guest: GuestId } | { type: 'cheer'; guest: GuestId }
  | { type: 'take'; guest: GuestId; load: Load } | { type: 'place'; guest: GuestId; load: Load } | { type: 'drop'; guest: GuestId }
  /** The chunk lands on its carrier, and later the carrier bursts out of it. */
  | { type: 'thud'; guest: GuestId } | { type: 'popOut'; guest: GuestId };

interface Spot { x: number; z: number }
interface Circle extends Spot { r: number }

interface Playmate extends PlayPose {
  id: GuestId;
  speed: number;
  stride: number;
  size: number;
  /** What it does when it gets there. */
  plan: PlayAction;
  goal: Spot;
  /** Chasing or throwing at this guest. */
  friend: GuestId | null;
  lengthS: number;
  timeS: number;
  runS: number;
  v: number;
  sinceLookS: number;
  /** Metres before the snowman where it will trip. 0: not this time. */
  tripAt: number;
  thrown: boolean;
}

/** The part of the garden that the study card never covers. */
export const YARD = { left: -0.75, right: 5.2, back: 2.7, front: 7 };
export const CLOCK_SPOT: Spot = { x: -1.05, z: 2.2 };
const CLOCK_R = 0.85;
/** The snowman is this much larger than it was modelled: taller than Bramble. */
export const SNOWMAN_SCALE = 1.5;
const SNOWMAN_R = 0.62;
export const FORT_SPOT: Spot = { x: 5.15, z: 4.7 };
export const SLED_SPOT: Spot = { x: 0.55, z: 3.5 };
export const SNOWMAN_SPOTS: readonly Spot[] = [{ x: 2.35, z: 2.55 }, { x: 3.75, z: 2.3 }, { x: 0.95, z: 2.1 }, { x: 5.1, z: 2.2 }];

const TRAITS: Readonly<Record<GuestId, { speed: number; stride: number; size: number; likes: readonly (readonly [PlayAction, number])[] }>> = {
  pip: { speed: 1.25, stride: 0.36, size: 0.26, likes: [['throw', 2], ['look', 2], ['wave', 1.5], ['pat', 1], ['run', 3]] },
  bramble: { speed: 0.95, stride: 0.55, size: 0.45, likes: [['pat', 4], ['flop', 1.6], ['sit', 2], ['throw', 1.2], ['wave', 1]] },
  olive: { speed: 0.9, stride: 0.42, size: 0.34, likes: [['flake', 3.5], ['sit', 2.4], ['look', 2], ['pat', 1.5]] },
  tofu: { speed: 1.7, stride: 0.6, size: 0.24, likes: [['run', 3], ['throw', 2.5], ['wave', 1.6], ['copter', 0.5], ['look', 1]] },
  mochi: { speed: 1.55, stride: 0.48, size: 0.28, likes: [['dive', 3.5], ['run', 2], ['throw', 1.5], ['look', 2]] },
};

const LENGTH_S: Readonly<Record<PlayAction, readonly [number, number]>> = {
  run: [0.2, 0.6], look: [2.6, 4.2], wave: [2.4, 3.4], sit: [7, 13], cheer: [3.6, 4.2], pat: [3.5, 6.5], throw: [1.1, 1.3],
  flake: [2.6, 4], dive: [2.6, 3.4], flop: [6, 9], copter: [5, 5.4], scoop: [2, 2.6], place: [1.3, 1.6], buried: [5.2, 6.2],
};
/** Nobody goes longer than this without looking at the player. */
const LOOK_EVERY_S = 26;
const THROW_AT = 0.45;
const FLIGHT_S = 0.62;
const TAKE_AT = 0.68;
const PLACE_AT = 0.45;
const MOST_BUILDERS = 3;
/** Moments of the accident, as shares of it: the chunk lands, and the guest pops out again. */
export const THUD_AT = 0.16;
export const POP_AT = 0.68;

export class SnowPlay {
  readonly mates: readonly Playmate[];
  readonly balls: ThrownBall[] = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, live: false }));
  private readonly flights: { t: number; from: Spot & { y: number }; to: GuestId }[] = this.balls.map(() => ({ t: 0, from: { x: 0, y: 0, z: 0 }, to: 'pip' }));
  private readonly rng: Rng;
  private readonly events: PlayEvent[] = [];
  private phase: StudyState['phase'] = 'ready';
  private running = false;
  private solid: Circle[] = [];
  private snowman: Spot = SNOWMAN_SPOTS[0]!;
  /** What the snowman needs next. Null when it is finished. Set by the world. */
  need: Load | null = 'snow';
  /** 0..1: short rounds need bigger chunks, not faster feet. Set by the world. */
  heft = 0;
  camera: Spot = { x: 0, z: 16 };

  constructor(seed: number) {
    this.rng = new Rng(seed);
    this.mates = GUESTS.map((id, i): Playmate => ({
      ...TRAITS[id], id, x: -0.1 + i * 1.2, z: 4.2 + (i % 2) * 1.4, yaw: 0, action: 'wave', t: 0, moving: false, distance: 0, hop: 0, air: 0,
      ground: 0, lift: 0, smile: 0.6, surprise: 0, uncurl: 1, plan: 'look', goal: { x: 0, z: 0 }, friend: null,
      lengthS: 2.5 + i * 0.4, timeS: 0, runS: 0, v: 0, sinceLookS: 0, thrown: false, holding: null, bulk: 1, overhead: false, strain: 0, laughS: 0, tripAt: 0,
    }));
  }

  /** Where the snowmen that exist so far keep others out. */
  setSnowmen(count: number, building: number): void {
    this.snowman = SNOWMAN_SPOTS[building % SNOWMAN_SPOTS.length]!;
    this.solid = [{ ...CLOCK_SPOT, r: CLOCK_R }, { ...FORT_SPOT, r: 0.95 }, { ...SLED_SPOT, r: 0.5 }];
    for (let i = 0; i < Math.min(count, SNOWMAN_SPOTS.length); i++) this.solid.push({ ...SNOWMAN_SPOTS[i]!, r: SNOWMAN_R });
  }

  drain(): PlayEvent[] { return this.events.splice(0); }

  update(dt: number, study: StudyState, reduced: boolean): void {
    if (study.phase !== this.phase) {
      // Good luck, well done, or back to work: everybody turns to the player.
      this.phase = study.phase;
      for (const m of this.mates) this.begin(m, 'cheer', this.rng.range(0, 0.35));
    } else if (this.running && !study.running && study.phase !== 'ready') {
      for (const m of this.mates) if (!m.moving) this.begin(m, 'look');
    }
    this.running = study.running;
    const pace = (reduced ? 0.55 : 1) * (study.phase === 'break' ? 1.2 : study.running ? 0.85 : 0.75);
    for (const m of this.mates) {
      m.sinceLookS += dt;
      m.laughS = Math.max(0, m.laughS - dt);
      if (m.moving) this.move(m, dt, pace);
      else this.act(m, dt, reduced);
      m.uncurl = m.id === 'pip' ? damp(m.uncurl, m.moving && m.v > 0.3 && m.holding === null ? 0 : 1, 6, dt) : 1;
    }
    this.fly(dt);
  }

  // ---------- ideas ----------

  private begin(m: Playmate, action: PlayAction, delayS = 0): void {
    if (m.holding !== null && action !== 'place' && action !== 'buried') {
      m.holding = null;
      this.events.push({ type: 'drop', guest: m.id });
    }
    const [low, high] = LENGTH_S[action];
    m.action = action;
    m.moving = false;
    m.v = 0;
    m.air = 0;
    m.lift = 0;
    m.ground = 0;
    m.timeS = -delayS;
    m.t = 0;
    m.lengthS = this.rng.range(low, high);
    m.thrown = false;
    if (action === 'look' || action === 'wave' || action === 'cheer') m.sinceLookS = 0;
    if (action === 'cheer') this.events.push({ type: 'cheer', guest: m.id });
  }

  private next(m: Playmate, reduced: boolean): void {
    m.friend = null;
    if (m.holding !== null) {
      this.go(m, 'place', this.besideSnowman(m));
      const way = Math.hypot(m.goal.x - m.x, m.goal.z - m.z);
      const clumsy = !reduced && m.holding === 'snow' && way > 0.8 && this.rng.next() < 0.045 + 0.085 * this.heft;
      // One accident at a time is funny.
      m.tripAt = clumsy && !this.mates.some((o) => o.action === 'buried') ? way * this.rng.range(0.35, 0.7) : 0;
      return;
    }
    const waiting = !this.running && this.phase !== 'ready';
    let plan: PlayAction = 'look';
    if (waiting) {
      // Paused: they keep the player company and wait.
      plan = this.rng.next() < 0.6 ? 'sit' : 'look';
    } else if (this.phase === 'focus' && typeof this.need === 'number' && !this.mates.some((o) => o !== m && o.plan === 'scoop' && o.holding === null && (o.moving || o.action === 'scoop'))) {
      // The finishing touches come first: the bell will not wait for the hat.
      plan = 'scoop';
    } else if (m.sinceLookS < LOOK_EVERY_S) {
      plan = this.choose(m, reduced);
      const building = this.mates.filter((o) => o !== m && (o.holding !== null || o.plan === 'scoop' || o.action === 'scoop')).length;
      const able = this.phase === 'focus' && this.need !== null && building < MOST_BUILDERS + (this.heft > 0.4 ? 1 : 0);
      // Somebody is nearly always at work while the player is.
      // Smooth down what was just pressed on, or fetch more.
      if (m.action === 'buried' && able) plan = 'scoop';
      else if (m.action === 'place' && this.phase === 'focus' && this.rng.next() < 0.75) plan = this.rng.next() < 0.4 - 0.25 * this.heft || !able ? 'pat' : 'scoop';
      else if (able && (plan === 'pat' || (building <= this.heft * 1.5 && this.rng.next() < 0.6 + 0.3 * this.heft))) plan = 'scoop';
    } else if (this.rng.next() < 0.45) {
      plan = 'wave';
    }
    m.plan = plan;
    if (plan === 'scoop') return this.go(m, plan, this.digSpot(m));
    m.goal = plan === 'pat' ? this.besideSnowman(m) : this.freeSpot(m);
    if (plan === 'throw' || (plan === 'run' && this.rng.next() < (this.phase === 'break' ? 0.7 : 0.35))) {
      const others = this.mates.filter((o) => o !== m && o.action !== 'flop');
      m.friend = others[Math.floor(this.rng.next() * others.length)]?.id ?? null;
    }
    const far = Math.hypot(m.goal.x - m.x, m.goal.z - m.z);
    if (far < 0.3 || ((plan === 'look' || plan === 'throw') && this.rng.next() < 0.5)) return this.begin(m, plan === 'run' ? 'look' : plan);
    this.go(m, plan, m.goal);
  }

  private go(m: Playmate, plan: PlayAction, goal: Spot): void {
    m.plan = plan;
    m.goal = goal;
    m.action = 'run';
    m.moving = true;
    m.runS = 0;
  }

  /** A place to stand and build: at the side the guest comes from, so the player sees its paws and not its back. */
  private besideSnowman(m: Playmate): Spot {
    const a = this.side(m) * this.rng.range(0.95, 1.4);
    const r = SNOWMAN_R + m.size * 0.95;
    return { x: clamp(this.snowman.x + Math.sin(a) * r, YARD.left, YARD.right), z: clamp(this.snowman.z + Math.cos(a) * r, YARD.back, YARD.front) };
  }

  /** -1 left or 1 right of the snowman. The clock leaves less room on the left. */
  private side(m: Playmate): number {
    return m.x < this.snowman.x && this.snowman.x > 1.5 ? -1 : 1;
  }

  /** Fresh snow a few steps away, or the sled for the things that are not snow. */
  private digSpot(m: Playmate): Spot {
    if (this.need !== 'snow') return { x: SLED_SPOT.x + (m.x < SLED_SPOT.x ? -1 : 1) * (0.55 + m.size), z: SLED_SPOT.z + 0.25 };
    let best = this.freeSpot(m);
    let room = -Infinity;
    for (let i = 0; i < 8; i++) {
      const a = this.side(m) * this.rng.range(0.55, 1.35);
      const d = this.rng.range(1.6, 2.7);
      const p = { x: this.snowman.x + Math.sin(a) * d, z: this.snowman.z + Math.cos(a) * d };
      if (p.x < YARD.left || p.x > YARD.right || p.z < YARD.back || p.z > YARD.front) continue;
      let space = 1;
      for (const c of this.solid) space = Math.min(space, Math.hypot(p.x - c.x, p.z - c.z) - c.r - m.size);
      for (const o of this.mates) if (o !== m) space = Math.min(space, Math.hypot(p.x - o.x, p.z - o.z) - o.size - m.size);
      if (space > room) { room = space; best = p; }
    }
    return best;
  }

  private choose(m: Playmate, reduced: boolean): PlayAction {
    const calm = this.phase !== 'break';
    let sum = 0;
    const list = TRAITS[m.id].likes.map(([action, weight]) => {
      let w = weight;
      if (action === 'run' || action === 'throw') w *= reduced ? 0.3 : calm ? 0.75 : 1.6;
      if (action === 'copter') w *= reduced || calm ? 0 : 1;
      if (action === 'pat') w *= this.phase === 'focus' ? 1.7 : 0;
      if (action === 'sit' && !calm) w *= 0.3;
      sum += w;
      return [action, w] as const;
    });
    let pick = this.rng.next() * sum;
    for (const [action, w] of list) if ((pick -= w) <= 0 && w > 0) return action;
    return 'look';
  }

  private freeSpot(m: Playmate): Spot {
    let best: Spot = { x: m.x, z: m.z };
    let room = -Infinity;
    for (let i = 0; i < 7; i++) {
      const p = { x: this.rng.range(YARD.left, YARD.right), z: this.rng.range(YARD.back + 0.6, YARD.front) };
      let space = 3;
      for (const c of this.solid) space = Math.min(space, Math.hypot(p.x - c.x, p.z - c.z) - c.r - m.size);
      for (const o of this.mates) if (o !== m) space = Math.min(space, Math.hypot(p.x - o.x, p.z - o.z) - o.size - m.size);
      // Shorter trips look calmer than criss-crossing the whole garden.
      const score = Math.min(space, 0.8) - Math.abs(Math.hypot(p.x - m.x, p.z - m.z) - 2.2) * 0.15;
      if (score > room) { room = score; best = p; }
    }
    return best;
  }

  // ---------- moving ----------

  private move(m: Playmate, dt: number, pace: number): void {
    m.runS += dt;
    const friend = m.plan === 'run' && m.friend ? this.mates.find((o) => o.id === m.friend)! : null;
    const goal = friend ?? m.goal;
    let dx = goal.x - m.x;
    let dz = goal.z - m.z;
    const far = Math.hypot(dx, dz);
    const near = friend ? friend.size + m.size + 0.12 : 0.1;
    if (m.tripAt > 0 && m.holding !== null && far < m.tripAt) {
      m.tripAt = 0;
      return this.begin(m, 'buried');
    }
    // Snow is only pressed on when the guest really stands at the snowman.
    const lost = m.holding !== null && far > 0.5;
    if (far < near || m.runS > (friend ? 7 : lost ? 18 : 9)) {
      if (lost) return this.begin(m, 'look');
      if (friend && far < near + 0.1) {
        // Tag! The other one is surprised, then runs too.
        this.events.push({ type: 'hit', guest: friend.id });
        friend.surprise = 1;
        if (!friend.moving && friend.action !== 'flop') this.next(friend, false);
      }
      return this.begin(m, m.plan === 'run' ? 'look' : m.plan);
    }
    dx /= far;
    dz /= far;
    for (const c of this.solid) [dx, dz] = this.avoid(m, c, c.r, dx, dz);
    for (const o of this.mates) if (o !== m && o !== friend) [dx, dz] = this.avoid(m, o, o.size, dx, dz);
    const speed = m.speed * pace * (friend ? 1.2 : m.holding !== null ? 0.74 - 0.14 * m.strain : 1) * clamp(far / 0.7, 0.45, 1);
    m.v = damp(m.v, speed, 5, dt);
    m.yaw += wrapAngle(Math.atan2(dx, dz) - m.yaw) * (1 - Math.exp(-7 * dt));
    const step = m.v * dt;
    // Feet move only while a hop is in the air, so nobody slides on planted feet.
    const cycle = m.distance / m.stride;
    m.hop = Math.floor(cycle);
    const c = cycle - m.hop;
    m.distance += step;
    m.air = c;
    m.ground = 0;
    m.lift = Math.sin(Math.PI * c) * (0.07 + m.size * 0.28) * clamp01(m.v / m.speed + 0.2);
    m.x = clamp(m.x + Math.sin(m.yaw) * step, YARD.left, YARD.right);
    m.z = clamp(m.z + Math.cos(m.yaw) * step, YARD.back, YARD.front);
    for (const s of this.solid) this.push(m, s, s.r, dt);
    m.x = clamp(m.x, YARD.left, YARD.right);
    m.z = clamp(m.z, YARD.back, YARD.front);
    m.smile = damp(m.smile, friend ? 1 : 0.55, 4, dt);
    m.surprise = damp(m.surprise, 0, 4, dt);
  }

  /** Bends the way around something that is close and ahead. */
  private avoid(m: Playmate, c: Spot, r: number, dx: number, dz: number): [number, number] {
    const ox = c.x - m.x;
    const oz = c.z - m.z;
    const d = Math.hypot(ox, oz) || 1e-3;
    const gap = d - r - m.size;
    if (gap > 0.7 || (ox * dx + oz * dz) / d < 0.1) return [dx, dz];
    // (-oz, ox) is the way around; take the side that is already closer to where it is heading.
    const side = ox * dz - oz * dx > 0 ? 1 : -1;
    const k = 1.5 * clamp01(1 - gap / 0.7);
    const nx = dx + (-oz / d) * side * k;
    const nz = dz + (ox / d) * side * k;
    const n = Math.hypot(nx, nz) || 1;
    return [nx / n, nz / n];
  }

  private push(m: Playmate, c: Spot, r: number, dt: number): void {
    const dx = m.x - c.x;
    const dz = m.z - c.z;
    const d = Math.hypot(dx, dz) || 1e-3;
    const need = r + m.size * 0.8;
    if (d >= need) return;
    // Slides out instead of jumping, for example when a snowman starts to grow right there.
    const step = Math.min(need - d, 1.8 * dt);
    m.x += (dx / d) * step;
    m.z += (dz / d) * step;
  }

  // ---------- doing ----------

  private act(m: Playmate, dt: number, reduced: boolean): void {
    m.timeS += dt;
    m.t = clamp01(m.timeS / m.lengthS);
    const atPlayer = Math.atan2(this.camera.x - m.x, this.camera.z - m.z);
    let yaw = atPlayer;
    let smile = 0.35;
    if (m.action === 'scoop') {
      // Dig half turned to the player.
      yaw = atPlayer + (this.snowman.x > m.x ? 0.6 : -0.6);
      smile = 0.3;
      if (m.t >= TAKE_AT && m.holding === null && !m.thrown) {
        m.thrown = true;
        m.holding = this.need ?? 'snow';
        // The same number of trips must bring more snow when the round is short.
        m.bulk = (0.9 + m.size * 1.5) * (1 + 1.15 * this.heft) * this.rng.range(0.92, 1.12);
        const share = (m.bulk * 0.12) / (m.size * 2.4);
        m.overhead = m.holding === 'snow' && share > 0.36;
        m.strain = m.holding === 'snow' ? clamp01((share - 0.2) / 0.3) : 0;
        this.events.push({ type: 'take', guest: m.id, load: m.holding });
      }
    } else if (m.action === 'buried') {
      yaw = atPlayer + 0.35;
      smile = m.t > POP_AT + 0.12 ? 1 : 0;
      if (m.t < POP_AT) m.surprise = Math.max(m.surprise, m.t < THUD_AT ? 1 : 0.5);
      if (m.t >= THUD_AT && !m.thrown) {
        m.thrown = true;
        this.events.push({ type: 'thud', guest: m.id });
        // Whoever is close and free has seen it.
        for (const o of this.mates) if (o !== m && o.holding === null && Math.hypot(o.x - m.x, o.z - m.z) < 3) o.laughS = this.rng.range(1.8, 3);
      }
      if (m.t >= POP_AT && m.holding !== null) {
        m.holding = null;
        this.events.push({ type: 'popOut', guest: m.id });
      }
    } else if (m.action === 'place') {
      yaw = Math.atan2(this.snowman.x - m.x, this.snowman.z - m.z);
      smile = 0.8;
      if (m.t >= PLACE_AT && m.holding !== null) {
        this.events.push({ type: 'place', guest: m.id, load: m.holding });
        m.holding = null;
      }
    } else if (m.action === 'pat') yaw = Math.atan2(this.snowman.x - m.x, this.snowman.z - m.z);
    else if (m.action === 'throw' && m.friend) {
      const o = this.mates.find((f) => f.id === m.friend)!;
      yaw = Math.atan2(o.x - m.x, o.z - m.z);
      smile = 0.9;
      if (m.t >= THROW_AT && !m.thrown) { m.thrown = true; this.launch(m); }
    } else if (m.action === 'dive') yaw = atPlayer + 0.75;
    else if (m.action === 'flake') smile = m.t > 0.55 ? 1 : 0.2;
    else if (m.action === 'wave' || m.action === 'cheer' || m.action === 'flop') smile = 1;
    else if (m.action === 'look') smile = m.t > 0.3 ? 0.85 : 0.1;
    if (m.action === 'dive' && m.t > 0.3 && !m.thrown) { m.thrown = true; this.events.push({ type: 'puff', guest: m.id }); }
    m.yaw += wrapAngle(yaw - m.yaw) * (1 - Math.exp(-6 * dt));
    m.smile = damp(m.smile, smile, 5, dt);
    m.surprise = damp(m.surprise, 0, 2.5, dt);
    // Friends that stand too close shuffle apart.
    for (const o of this.mates) {
      if (o === m) continue;
      const dx = m.x - o.x;
      const dz = m.z - o.z;
      const d = Math.hypot(dx, dz) || 1e-3;
      const need = (m.size + o.size) * 1.05;
      if (d < need) { m.x += (dx / d) * (need - d) * 3 * dt; m.z += (dz / d) * (need - d) * 3 * dt; }
    }
    m.x = clamp(m.x, YARD.left, YARD.right);
    m.z = clamp(m.z, YARD.back, YARD.front);
    if (m.timeS >= m.lengthS) this.next(m, reduced);
  }

  private launch(m: Playmate): void {
    const i = this.balls.findIndex((b) => !b.live);
    if (i < 0 || !m.friend) return;
    this.balls[i]!.live = true;
    this.flights[i] = { t: 0, from: { x: m.x, y: m.size * 1.9, z: m.z }, to: m.friend };
  }

  private fly(dt: number): void {
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i]!;
      if (!b.live) continue;
      const f = this.flights[i]!;
      const to = this.mates.find((o) => o.id === f.to)!;
      f.t += dt / FLIGHT_S;
      const t = clamp01(f.t);
      b.x = f.from.x + (to.x - f.from.x) * t;
      b.z = f.from.z + (to.z - f.from.z) * t;
      b.y = f.from.y + (to.size * 1.8 - f.from.y) * t + Math.sin(Math.PI * t) * 0.7;
      if (f.t < 1) continue;
      b.live = false;
      to.surprise = 1;
      this.events.push({ type: 'hit', guest: to.id });
    }
  }
}
