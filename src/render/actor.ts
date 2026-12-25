/** Procedural acting for one guest. Reads a GuestSnapshot; writes bones and morphs. No allocations per frame. */
import { Vector3, type Mesh, type BufferGeometry, type Object3D } from 'three';
import type { CopyFace, GuestId, GuestSnapshot, RoomId, ScreenId } from '../shared/contracts.ts';
import { clamp, clamp01, damp, mix, pulse, ramp, Rng, SpringBank, TAU, wander, wrapAngle } from './mathx.ts';
import type { Rig } from './rig.ts';
import type { ClayMaterial } from './materials.ts';
import type { PlayPose } from './snowPlay.ts';
import { createWalkSample, type WalkPath } from './walkPath.ts';

/** Pose channels. Angles in radians, relative to the authored rest pose. */
const X = 0, Y = 1, Z = 2, PITCH = 3, ROLL = 4, SQUASH = 5;
const BODY_PITCH = 6, BODY_YAW = 7, BODY_ROLL = 8;
const HEAD_PITCH = 9, HEAD_YAW = 10, HEAD_ROLL = 11;
/** Ears: pitch > 0 folds forward, splay > 0 opens outward. */
const EAR_PITCH = 12, EAR_SPLAY = 13, EAR_LEFT = 14, EAR_RIGHT = 15, EAR_TIP = 16;
/** Arms: fwd raises to the front, out raises to the side. */
const ARM_L_FWD = 17, ARM_L_OUT = 18, ARM_R_FWD = 19, ARM_R_OUT = 20;
const LEG_FWD = 21, LEG_SPLIT = 22;
const TAIL_PITCH = 23, TAIL_YAW = 24, TAIL_CURL = 25;
const CHANNELS = 26;

interface Character {
  stride: number;
  /** 0 calm .. 1 fidgety. */
  energy: number;
  /** Seconds per own sleeping breath. */
  sleepPeriod: number;
  /** How far the guest sinks into the bed when asleep, relative to its height. */
  sink: number;
  headTurnHz: number;
}

const CHARACTERS: Readonly<Record<GuestId, Character>> = {
  pip: { stride: 0.34, energy: 0.55, sleepPeriod: 3.6, sink: 0.16, headTurnHz: 2.8 },
  bramble: { stride: 0.52, energy: 0.12, sleepPeriod: 5.4, sink: 0.22, headTurnHz: 1.7 },
  olive: { stride: 0.4, energy: 0.3, sleepPeriod: 4.6, sink: 0.14, headTurnHz: 4.2 },
  tofu: { stride: 0.5, energy: 1, sleepPeriod: 3.9, sink: 0.16, headTurnHz: 3.4 },
  mochi: { stride: 0.42, energy: 0.75, sleepPeriod: 4, sink: 0.16, headTurnHz: 3.2 },
};

export interface StageMap {
  /** Where a guest waits before the door opens (hidden behind it) and where it stands after coming in. */
  enterPath(stride: number): WalkPath;
  walkPath(room: RoomId, stride: number): WalkPath;
  bed(room: RoomId): Vector3;
  /** Morning group photo. */
  groupSpot(index: number, count: number, out: Vector3): Vector3;
}

export interface FrameInfo {
  time: number;
  dt: number;
  screen: ScreenId;
  reduced: boolean;
  frozen: boolean;
  camera: Vector3;
}

export type ActorEffect = 'land' | 'puff' | 'snore' | 'dizzy';
export type EffectSink = (kind: ActorEffect, actor: Actor) => void;

const UNCURL_SWAP = 0.55;

export interface Ball {
  mesh: Mesh<BufferGeometry, ClayMaterial>;
  radius: number;
}

export class Actor {
  readonly id: GuestId;
  readonly rig: Rig;
  readonly ball: Ball | null;
  private readonly stage: StageMap;
  private readonly effect: EffectSink;
  readonly position = new Vector3(0, -50, 0);
  /** Slow-moving point the camera may follow; ignores hops and shakes. */
  readonly anchorPoint = new Vector3();
  readonly headWorld = new Vector3();
  readonly springs = new SpringBank(CHANNELS, 2.6, 0.85);
  readonly traits: Character;
  yaw = 0;
  /** 0..1 blend towards the tucked-in sleeping pose. */
  sleep = 0;
  /** 0..1 sitting on the bed. */
  seated = 0;
  inhale = 0;
  smile = 0;
  blink = 0;
  walking = false;
  present = false;
  moved = true;
  isBall = false;

  private readonly rng: Rng;
  private readonly seed: number;
  private readonly bones: Record<string, Object3D | null>;
  private readonly walk = createWalkSample();
  private readonly goal = new Vector3();
  private readonly carry = new Vector3();
  private path: WalkPath | null = null;
  private pathRoom: RoomId | null = null;
  private walkT = 0;
  private entering: WalkPath | null = null;
  private enterT = 0;
  private phase = 'away';
  private stageKey = '';
  private surprise = 0;
  private sleepy = 0;
  private lidL = 0;
  private lidR = 0;
  private hopY = 0;
  private hopV = 0;
  private lastHop = -1;
  private nextBlink = 2;
  private blinkClock = 9;
  private nextFlick = 3;
  private nextGlance = 1;
  private lookYaw = 0;
  private lookPitch = 0;
  private lookTilt = 0;
  private nextYawn = 6;
  private yawnClock = 9;
  private breathClock = 0;
  private copyClock = 0;
  private copyKey = -1;
  private smiled = false;
  private startled = false;
  private wave = 0;
  private uncurl = 1;
  private pop = 1;
  private ballSpin = 0;
  private ballYaw = 0;
  private gagWeight = 0;
  /** 0 = ears on top, 1 = both ears worn under the nose as a moustache. */
  private moustache = 0;
  private readonly earHome = new Vector3();
  private floorY = 0;

  constructor(id: GuestId, rig: Rig, stage: StageMap, effect: EffectSink, ball: Ball | null = null) {
    this.id = id;
    this.rig = rig;
    this.stage = stage;
    this.effect = effect;
    this.ball = ball;
    this.traits = CHARACTERS[id];
    this.seed = id.charCodeAt(0) + id.length * 3.7;
    this.rng = new Rng(this.seed * 1000);
    const names = ['Root', 'Body', 'Head', 'EarL', 'EarR', 'EarTipL', 'EarTipR', 'ArmL', 'ArmR', 'LegL', 'LegR',
      'Tail', 'Tail2', 'Tail3', 'CapTip'];
    this.bones = Object.fromEntries(names.map((n) => [n, rig.bone(n)]));
    const s = this.springs;
    s.tune(HEAD_YAW, this.traits.headTurnHz, 0.9);
    s.tune(HEAD_PITCH, 3.2, 0.75);
    s.tune(HEAD_ROLL, 3, 0.7);
    s.tune(SQUASH, 4.2, 0.42);
    for (const c of [EAR_PITCH, EAR_SPLAY, EAR_LEFT, EAR_RIGHT]) s.tune(c, 4.2, 0.42);
    s.tune(EAR_TIP, 3.2, 0.3);
    for (const c of [ARM_L_FWD, ARM_L_OUT, ARM_R_FWD, ARM_R_OUT]) s.tune(c, 3.6, 0.65);
    for (const c of [TAIL_PITCH, TAIL_YAW, TAIL_CURL]) s.tune(c, 2.4, 0.45);
    this.hide();
  }

  hide(): void {
    this.present = false;
    this.rig.visible = false;
    if (this.ball) this.ball.mesh.visible = false;
    this.phase = 'away';
    this.stageKey = '';
    this.path = null;
    this.entering = null;
    this.pathRoom = null;
  }

  /** Outdoors the snow is lower than the floor of the inn. */
  lowerTo(y: number): void {
    this.floorY = y;
  }

  /** Small happy jolt used for confirmed reactions. */
  cheer(strength = 1): void {
    this.springs.kick(SQUASH, 1.6 * strength);
    this.springs.kick(EAR_SPLAY, -5 * strength);
    this.springs.kick(HEAD_PITCH, -1.5 * strength);
  }
  hop(velocity: number): void {
    if (this.hopY > 0.001 || this.sleep > 0.5) {
      this.springs.kick(SQUASH, 1.2);
      return;
    }
    this.hopV = velocity;
  }
  shakeHead(): void {
    this.springs.kick(HEAD_YAW, 14);
  }
  /** Progress through the front door, 0..1; the world opens the door with it. */
  get enterProgress(): number {
    return this.entering ? this.enterT : 0;
  }
  get walkProgress(): number {
    return this.path ? this.walkT : 1;
  }
  get knocking(): boolean {
    return this.phase === 'knocking';
  }

  /** `play`: outside on Snow Day, where SnowPlay decides place and action. */
  update(g: GuestSnapshot, f: FrameInfo, attended: boolean, groupIndex: number, groupCount: number, play: PlayPose | null = null): void {
    const morning = f.screen === 'morning';
    if (g.phase === 'away' && !morning) {
      if (this.present) this.hide();
      return;
    }
    const { dt, time } = f;
    const calm = f.reduced ? 0.25 : 1;
    const T = this.springs.target;
    T.fill(0);
    const wasPresent = this.present;
    this.present = true;

    // ---------- where the guest is ----------
    const ox = this.position.x, oy = this.position.y, oz = this.position.z;
    let yawGoal = 0;
    let sit = 0;
    let lift = 0;
    let planted = 0;
    let air = 0;
    let climbing = false;
    this.walking = false;
    if (play) {
      this.goal.set(play.x, this.floorY, play.z);
      this.path = null;
      this.pathRoom = null;
      this.entering = null;
      yawGoal = play.yaw;
      // Whoever carries or builds turns a little to the audience, or its back would hide the snow.
      if (play.holding !== null || play.action === 'place') yawGoal = Math.atan2(Math.sin(yawGoal), Math.cos(yawGoal) + 0.6);
      if (play.moving) {
        this.walking = true;
        const rolling = play.uncurl < UNCURL_SWAP;
        lift = rolling ? 0 : play.lift;
        air = play.air;
        planted = play.ground;
        this.walk.lift = lift;
        this.walk.hop = play.hop;
        this.walk.distance = play.distance;
        this.walk.yaw = play.yaw;
        if (play.hop !== this.lastHop) {
          this.lastHop = play.hop;
          this.springs.kick(SQUASH, -1.2);
          if (!rolling) this.effect('land', this);
        }
      }
    } else if (morning) {
      this.stage.groupSpot(groupIndex, groupCount, this.goal);
      this.goal.y = this.floorY;
      this.path = null;
      this.pathRoom = null;
      this.entering = null;
      yawGoal = clamp(-this.goal.x * 0.06, -0.3, 0.3);
    } else if (g.phase === 'knocking' || g.phase === 'choosing') {
      if (this.phase !== g.phase && g.phase === 'choosing') this.enterT = this.phase === 'knocking' ? -0.28 : 0;
      this.entering ??= this.stage.enterPath(this.traits.stride);
      if (g.phase === 'choosing') this.enterT = Math.min(1, this.enterT + dt / 1.25);
      else this.enterT = 0;
      this.entering.sample(this.enterT, this.walk);
      this.goal.set(this.walk.x, this.walk.y, this.walk.z);
      if (this.enterT > 0 && this.enterT < 1) {
        this.walking = true;
        lift = this.walk.lift;
        air = this.walk.air;
        planted = this.walk.ground;
      }
      this.path = null;
      this.pathRoom = null;
    } else if (g.room) {
      if (this.pathRoom !== g.room) {
        this.pathRoom = g.room;
        const walkNow = g.phase === 'walking';
        this.path = walkNow ? this.stage.walkPath(g.room, this.traits.stride) : null;
        this.walkT = 0;
        this.lastHop = -1;
      }
      this.entering = null;
      if (this.path) {
        const goal = g.phase === 'walking' ? g.walk : 1;
        // Follow the 30 Hz simulation smoothly; finish the last hop at a natural pace.
        const next = damp(this.walkT, goal, 16, dt);
        this.walkT = Math.max(this.walkT, Math.min(next, this.walkT + dt * 0.6));
        if (goal === 1 && this.walkT > 0.9985) this.path = null;
      }
      if (this.path) {
        const w = this.path.sample(this.walkT, this.walk);
        this.goal.set(w.x, w.y, w.z);
        this.walking = true;
        lift = w.lift * (f.reduced ? 0.6 : 1);
        air = w.air;
        planted = w.ground;
        climbing = w.climbing;
        yawGoal = climbing ? Math.PI : Number.isNaN(w.yaw) ? this.yaw : w.yaw;
        // Cheat the walk a little towards the audience so the face stays visible.
        if (!climbing) yawGoal = Math.atan2(Math.sin(yawGoal), Math.cos(yawGoal) + 0.55);
        if (w.hop !== this.lastHop) {
          this.lastHop = w.hop;
          this.springs.kick(SQUASH, -1.5);
          this.effect('land', this);
        }
        const lastLeap = w.hop === this.path.hops - 1 ? air : 0;
        sit = ramp(0.5, 1, lastLeap);
        yawGoal *= 1 - sit;
      } else {
        this.goal.copy(this.stage.bed(g.room));
        sit = 1;
      }
    }
    const key = play ? 'snow' : morning ? 'morning' : 'inn';
    const jump = !wasPresent || key !== this.stageKey;
    if (jump) {
      this.carry.set(0, 0, 0);
    } else if (this.phase !== g.phase) {
      this.carry.set(ox - this.goal.x, oy - this.goal.y, oz - this.goal.z);
      if (this.carry.lengthSq() > 2.5) this.carry.set(0, 0, 0);
    }
    this.stageKey = key;
    this.phase = g.phase;
    this.carry.multiplyScalar(Math.exp(-9 * dt));
    this.position.copy(this.goal).add(this.carry);
    this.moved = jump || this.walking || this.position.distanceToSquared(this.anchorPoint) > 1e-5 || this.hopY > 0;
    this.seated = sit;

    // ---------- signals ----------
    const m = g.mirror;
    const asleep = g.phase === 'asleep' && !morning;
    const drowsy = morning ? 0 : clamp01(g.phase === 'drowsy' ? 0.55 + g.sleepiness * 0.3 : g.sleepiness * 0.55);
    this.sleep = damp(this.sleep, asleep ? 1 : 0, asleep ? 1.7 : 4, dt);
    const z = this.sleep;
    const awake = 1 - z;
    let smile = m.smile * (1 - z * 0.75) + (morning ? 0.35 * (1 - m.smile) : 0);
    let surprise = m.surprise * awake;
    let closed = Math.max(m.eyesClosed * awake, z);
    let breath = m.breath;
    let lids = drowsy * 0.42 * awake;
    let sleepyFace = drowsy * 0.5 * awake + z * 0.55;

    this.breathClock += dt / this.traits.sleepPeriod;
    const snore = 0.5 - 0.5 * Math.cos(TAU * (this.breathClock % 1) - Math.sin(TAU * (this.breathClock % 1)) * 0.5);
    if (f.frozen && !asleep) breath = 0.18 + 0.12 * snore;
    breath = mix(breath, snore * 0.85, z);
    if (z > 0.8 && this.breathClock >= 1) this.effect('snore', this);
    if (this.breathClock >= 1) this.breathClock -= 1;

    // ---------- idle life ----------
    const live = awake * calm;
    T[ROLL] = 0.018 * wander(time * 0.8, this.seed) * live;
    T[BODY_YAW] = 0.05 * wander(time * 0.6, this.seed + 3) * live;
    T[BODY_ROLL] = 0.025 * wander(time * 0.9, this.seed + 5) * live;
    T[TAIL_YAW] = 0.22 * wander(time * 1.6, this.seed + 8) * live;
    T[TAIL_CURL] = 0.18 * wander(time * 1.3, this.seed + 11) * live;
    const facing = play !== null && !play.moving && !['pat', 'scoop', 'place'].includes(play.action) && play.action !== 'throw' && play.action !== 'dive';
    this.glance(f, attended || morning || f.screen === 'setup' || facing, awake, play ? this.yaw : 0);
    T[HEAD_YAW] = this.lookYaw * 0.78;
    T[BODY_YAW] = T[BODY_YAW]! + this.lookYaw * 0.22;
    T[HEAD_PITCH] = this.lookPitch;
    T[HEAD_ROLL] = this.lookTilt;
    this.nextFlick -= dt;
    if (this.nextFlick < 0) {
      this.nextFlick = this.rng.range(2.2, 6.5) / (0.6 + this.traits.energy);
      if (z < 0.5 || this.rng.next() < 0.3) this.springs.kick(this.rng.next() < 0.5 ? EAR_LEFT : EAR_RIGHT, 9 * calm);
    }

    // ---------- mirrored signals ----------
    const tilt = this.seed % 2 < 1 ? 1 : -1;
    T[HEAD_ROLL] = T[HEAD_ROLL]! + smile * 0.12 * tilt * awake;
    T[EAR_SPLAY] = T[EAR_SPLAY]! - smile * 0.16 + drowsy * 0.35 + z * 0.55;
    T[EAR_PITCH] = -surprise * 0.2 + drowsy * 0.15;
    T[SQUASH] = (breath - 0.4) * 0.028 + surprise * 0.05;
    T[HEAD_PITCH] = T[HEAD_PITCH]! - breath * 0.055 * awake - surprise * 0.1;
    const arms = breath * 0.16 + smile * 0.2 + surprise * 0.9;
    T[ARM_L_OUT] = arms;
    T[ARM_R_OUT] = arms;
    if (smile > 0.5 && !this.smiled && awake > 0.6) this.cheer(0.7 * calm);
    this.smiled = smile > (this.smiled ? 0.35 : 0.5);
    if (surprise > 0.55 && !this.startled && !f.frozen) this.hop(1.5 * calm);
    this.startled = surprise > (this.startled ? 0.35 : 0.55);

    // ---------- posture ----------
    const h = this.rig.metrics.height;
    T[LEG_FWD] = sit * 1.32;
    T[ARM_L_FWD] = sit * 0.45;
    T[ARM_R_FWD] = sit * 0.45;
    T[Y] = -sit * h * 0.035 - z * h * this.traits.sink;
    T[PITCH] = -z * 0.2;
    T[Z] = z * h * 0.1;
    if (drowsy > 0.05 && awake > 0.3) {
      // Nodding off: the head sinks slowly, then jerks back up.
      const nod = (time * 0.21 + this.seed) % 1;
      const droop = ramp(0, 0.82, nod) * (1 - ramp(0.86, 0.93, nod)) * calm;
      T[HEAD_PITCH] = T[HEAD_PITCH]! + drowsy * (0.1 + 0.3 * droop) * awake;
      T[HEAD_ROLL] = T[HEAD_ROLL]! + drowsy * 0.14 * wander(time * 0.5, this.seed) * awake;
      T[BODY_PITCH] = drowsy * 0.05 * awake;
      T[SQUASH] = T[SQUASH]! - 0.035 * drowsy;
      lids = Math.min(0.72, lids + droop * 0.3 * drowsy);
    }
    if (z > 0.001) {
      T[HEAD_ROLL] = T[HEAD_ROLL]! + z * 0.3 * tilt;
      T[HEAD_PITCH] = T[HEAD_PITCH]! + z * (0.08 - snore * 0.05);
      T[BODY_ROLL] = T[BODY_ROLL]! + z * 0.05 * tilt;
      T[EAR_PITCH] = T[EAR_PITCH]! + z * 0.1;
      if (this.id === 'mochi') {
        T[TAIL_YAW] = T[TAIL_YAW]! + z * 0.75;
        T[TAIL_CURL] = T[TAIL_CURL]! + z * 0.8;
      }
    }

    // ---------- hopping along ----------
    if (this.walking) {
      const side = this.walk.hop % 2 ? 1 : -1;
      const up = Math.sin(Math.PI * air);
      if (climbing) {
        T[ARM_L_FWD] = 1.9 + side * 0.6;
        T[ARM_R_FWD] = 1.9 - side * 0.6;
        T[LEG_SPLIT] = side * 0.35;
        T[TAIL_YAW] = side * 0.4;
        T[HEAD_PITCH] = -0.2;
        T[HEAD_YAW] = side * 0.25;
      } else {
        T[ROLL] = side * 0.1 * up;
        T[BODY_PITCH] = 0.07;
        T[LEG_SPLIT] = side * 0.55 * up;
        T[ARM_L_OUT] = 0.25 + 0.5 * up;
        T[ARM_R_OUT] = 0.25 + 0.5 * up;
        T[ARM_L_FWD] = side * 0.4 * up;
        T[ARM_R_FWD] = -side * 0.4 * up;
        T[EAR_SPLAY] = T[EAR_SPLAY]! + 0.3 * up;
        T[HEAD_YAW] = T[HEAD_YAW]! * 0.5;
        T[SQUASH] = -0.07 * Math.sin(Math.PI * planted) * (1 - ramp(0, 0.05, air)) + 0.05 * up;
      }
    } else if (play) {
      const t = play.t;
      const on = ramp(0, 0.12, t) * (1 - ramp(0.88, 1, t));
      const waving = 2.05 + 0.4 * Math.sin((this.wave += dt * (5.4 + this.traits.energy * 2.5) * calm));
      switch (play.action) {
        case 'look':
          T[HEAD_ROLL] = T[HEAD_ROLL]! + 0.2 * tilt * on;
          T[BODY_PITCH] = 0.07 * on;
          break;
        case 'wave':
          T[ARM_R_OUT] = 0.3 + on * waving;
          T[BODY_ROLL] = T[BODY_ROLL]! + 0.06 * on;
          break;
        case 'cheer':
          lift += h * 0.24 * Math.abs(Math.sin(time * 6.2 + this.seed)) * on * calm;
          T[ARM_L_OUT] = 0.3 + 2.1 * on;
          T[ARM_R_OUT] = 0.3 + on * waving;
          break;
        case 'sit':
          T[LEG_FWD] = 1.32 * on;
          T[ARM_L_FWD] = 0.45 * on;
          T[ARM_R_FWD] = 0.45 * on;
          T[Y] = -h * 0.1 * on;
          T[ROLL] = T[ROLL]! + 0.05 * Math.sin(time * 1.5 + this.seed) * on * calm;
          break;
        case 'pat': {
          const beat = Math.sin(time * 7.5 + this.seed) * on;
          T[ARM_L_FWD] = 1.25 * on + 0.35 * beat;
          T[ARM_R_FWD] = 1.25 * on - 0.35 * beat;
          T[BODY_PITCH] = 0.16 * on;
          T[HEAD_PITCH] = T[HEAD_PITCH]! + 0.08 * on;
          T[SQUASH] = T[SQUASH]! + 0.03 * beat;
          break;
        }
        case 'scoop': {
          // Down on the paws, dig, then up again with an armful.
          const down = pulse(0, 0.18, 0.6, 0.85, t);
          const dig = Math.sin(time * 11 + this.seed) * down * calm;
          T[BODY_PITCH] = 0.62 * down;
          T[HEAD_PITCH] = T[HEAD_PITCH]! + 0.1 * down;
          T[SQUASH] = T[SQUASH]! - 0.07 * down;
          T[ARM_L_FWD] = 1.3 + 0.35 * dig - 0.35 * down;
          T[ARM_R_FWD] = 1.3 - 0.35 * dig - 0.35 * down;
          T[TAIL_YAW] = 0.3 * dig;
          break;
        }
        case 'place': {
          const reach = pulse(0.12, 0.42, 0.6, 0.85, t);
          lift += h * 0.22 * Math.sin(Math.PI * ramp(0.3, 0.6, t)) * calm;
          T[ARM_L_FWD] = 1.35 + 0.95 * reach;
          T[ARM_R_FWD] = 1.35 + 0.95 * reach;
          T[BODY_PITCH] = -0.08 * reach + 0.14 * pulse(0.55, 0.65, 0.75, 0.9, t);
          T[HEAD_PITCH] = T[HEAD_PITCH]! - 0.2 * reach;
          break;
        }
        case 'buried': {
          // Trip, thud, wriggling feet, and out again with a shake.
          const trip = pulse(0, 0.07, 0.13, 0.18, t);
          const under = pulse(0.14, 0.18, 0.64, 0.7, t);
          const kick = Math.sin(time * 15) * under * (0.4 + 0.6 * ramp(-0.2, 0.3, Math.sin(time * 2.7)));
          const out = pulse(0.68, 0.72, 0.76, 0.84, t);
          // Flat on its back with the feet towards the player, so they stick out of the snow.
          T[PITCH] = 0.55 * trip - 1.5 * under;
          T[Y] = h * 0.2 * under;
          T[Z] = h * 0.42 * under;
          T[ARM_L_OUT] = 2.2 * trip + under * (1.3 + 0.4 * kick) + 2 * out;
          T[ARM_R_OUT] = 2.2 * trip + under * (1.3 - 0.4 * kick) + 2 * out;
          T[LEG_SPLIT] = 0.75 * kick;
          T[LEG_FWD] = 0.15 * under;
          T[TAIL_YAW] = 0.5 * kick;
          T[SQUASH] = -0.12 * under;
          lift += h * 0.5 * Math.sin(Math.PI * ramp(0.67, 0.78, t));
          T[HEAD_YAW] = 0.7 * Math.sin(time * 24) * pulse(0.78, 0.81, 0.88, 0.93, t);
          T[HEAD_ROLL] = T[HEAD_ROLL]! + 0.2 * tilt * ramp(0.9, 0.96, t);
          closed = Math.max(closed, pulse(0.78, 0.8, 0.88, 0.92, t));
          break;
        }
        case 'throw': {
          const wind = ramp(0, 0.3, t) * (1 - ramp(0.38, 0.46, t));
          const fling = pulse(0.38, 0.46, 0.6, 0.9, t);
          T[ARM_R_OUT] = 1.7 * wind + 0.4 * fling;
          T[ARM_R_FWD] = -0.7 * wind + 2.1 * fling;
          T[BODY_YAW] = -0.35 * wind + 0.3 * fling;
          T[BODY_PITCH] = -0.1 * wind + 0.22 * fling;
          break;
        }
        case 'flake': {
          const leap = Math.sin(Math.PI * ramp(0.5, 0.66, t));
          lift += h * 0.38 * leap * calm;
          T[HEAD_PITCH] = -0.42 * on * (1 - ramp(0.68, 0.76, t));
          T[ARM_L_OUT] = 0.5 * on + 1.5 * leap;
          T[ARM_R_OUT] = 0.5 * on + 1.5 * leap;
          break;
        }
        case 'dive': {
          // The fox pounce: crouch, leap, and nose first into the snow with a wagging tail.
          const inside = pulse(0.2, 0.3, 0.74, 0.82, t);
          lift += h * 0.95 * Math.sin(Math.PI * ramp(0.13, 0.3, t)) * calm;
          T[SQUASH] = -0.18 * pulse(0, 0.08, 0.12, 0.15, t);
          T[PITCH] = 1.3 * inside;
          T[Y] = h * 0.06 * inside;
          T[LEG_SPLIT] = 0.5 * Math.sin(time * 13) * inside * calm;
          T[TAIL_YAW] = 0.6 * Math.sin(time * 12) * inside;
          T[HEAD_YAW] = 0.6 * Math.sin(time * 26) * pulse(0.82, 0.85, 0.92, 0.97, t) * calm;
          closed = Math.max(closed, inside);
          break;
        }
        case 'flop': {
          // A snow angel.
          const down = pulse(0.05, 0.12, 0.88, 0.95, t);
          const sweep = Math.sin(time * 2.6) * calm;
          T[PITCH] = -1.36 * down;
          T[Y] = h * 0.13 * down;
          T[ARM_L_OUT] = down * (1.1 + 0.75 * sweep);
          T[ARM_R_OUT] = down * (1.1 + 0.75 * sweep);
          T[HEAD_PITCH] = 0.25 * down;
          closed = Math.max(closed, down * ramp(-0.2, 0.2, Math.sin(time * 0.9)));
          break;
        }
        default: break;
      }
    } else if (g.phase === 'choosing' && !morning) {
      // Waiting to be given a room: hopeful, paw up, looking at the innkeeper.
      const beg = 0.5 + 0.5 * Math.sin(time * 5.2);
      T[ARM_R_OUT] = 1.9 + 0.35 * beg * calm;
      T[HEAD_ROLL] = T[HEAD_ROLL]! + 0.12;
      smile = Math.max(smile, 0.45);
    } else if (morning) {
      this.wave += dt * (5.4 + this.traits.energy * 2.5) * calm;
      const on = ramp(-0.2, 0.4, Math.sin(time * 0.7 + this.seed * 2.1));
      T[groupIndex % 2 ? ARM_L_OUT : ARM_R_OUT] = 0.3 + on * (2.05 + 0.4 * Math.sin(this.wave));
      T[BODY_ROLL] = T[BODY_ROLL]! + on * 0.05 * (groupIndex % 2 ? -1 : 1);
    }

    if (play?.holding != null && play.overhead && play.action !== 'buried') {
      // Like an ant with a crumb: arms up, knees soft, swaying under it.
      const sway = Math.sin(time * 3.1 + this.seed) * play.strain * calm;
      T[ARM_L_FWD] = 0;
      T[ARM_R_FWD] = 0;
      T[ARM_L_OUT] = 2.55;
      T[ARM_R_OUT] = 2.55;
      T[BODY_ROLL] = T[BODY_ROLL]! + 0.17 * sway;
      T[ROLL] = T[ROLL]! - 0.07 * sway;
      T[SQUASH] = T[SQUASH]! - 0.06 * play.strain;
    } else if (play?.holding != null && play.action !== 'place' && play.action !== 'buried') {
      // Both arms around the load, leaning back a little against its weight.
      T[ARM_L_FWD] = 1.35;
      T[ARM_R_FWD] = 1.35;
      T[ARM_L_OUT] = 0.12;
      T[ARM_R_OUT] = 0.12;
      T[BODY_PITCH] = T[BODY_PITCH]! - 0.1 - 0.12 * play.strain;
      T[BODY_ROLL] = T[BODY_ROLL]! + 0.12 * Math.sin(time * 3.1 + this.seed) * play.strain * calm;
    }

    // ---------- yawns ----------
    this.nextYawn -= dt * (drowsy > 0.3 && !asleep ? 1 : 0);
    if (this.nextYawn < 0 && m.smile < 0.4 && m.eyesClosed < 0.4) {
      this.nextYawn = this.rng.range(8, 14);
      this.yawnClock = 0;
    }
    this.yawnClock += dt / 2.3;
    if (this.yawnClock < 1 && awake > 0.5 && !this.walking) {
      const y = pulse(0, 0.3, 0.66, 1, this.yawnClock);
      surprise = Math.max(surprise, y);
      closed = Math.max(closed, ramp(0.3, 0.8, y));
      smile *= 1 - y;
      sleepyFace *= 1 - y;
      T[HEAD_PITCH] = T[HEAD_PITCH]! - 0.3 * y;
      T[ARM_L_OUT] = T[ARM_L_OUT]! + 1.7 * y;
      T[ARM_R_OUT] = T[ARM_R_OUT]! + 1.5 * y;
      T[SQUASH] = T[SQUASH]! + 0.05 * y;
      // A visited guest's belly belongs to the player's breath, so its yawn must not look like one.
      if (!attended) breath = Math.max(breath, y);
    }

    // ---------- looking for a lost player ----------
    if (f.frozen && awake > 0.5 && !this.walking && !morning) {
      T[HEAD_YAW] = 0.5 * Math.sin(time * 1.15 + this.seed) * calm;
      T[EAR_SPLAY] = T[EAR_SPLAY]! - 0.15;
    }

    // ---------- giggles ----------
    let shake = 0;
    if (g.giggling && !asleep) {
      shake = calm;
      smile = 1;
      closed = Math.max(closed, ramp(-0.3, 0.3, Math.sin(time * 1.9 + this.seed)));
      T[HEAD_PITCH] = T[HEAD_PITCH]! - 0.1;
      T[ARM_L_FWD] = 1;
      T[ARM_R_FWD] = 1;
      T[ARM_L_OUT] = 0.1;
      T[ARM_R_OUT] = 0.1;
    }

    if (g.giggling && asleep) {
      // Chuckling in a dream: a small belly shake and a curled mouth, eyes stay shut.
      shake = 0.35 * calm;
      smile = Math.max(smile, 0.6);
      sleepyFace *= 0.4;
      breath = clamp01(breath * 0.6 + 0.3 * Math.abs(Math.sin(time * 9)) * calm);
      T[SQUASH] = T[SQUASH]! + 0.018 * Math.sin(time * 18) * calm;
    }

    // ---------- special acts ----------
    let earSpin = 0;
    let turn = 0;
    let drop = 0;
    let whiskers = 0;
    this.gagWeight = damp(this.gagWeight, g.gag && !g.giggling ? 1 : 0, 14, dt);
    if (g.gag && !g.giggling) {
      const t = g.gag.t;
      closed = 0;
      lids = 0;
      sleepyFace = 0;
      if (g.gag.index === 0) {
        // The Helicopter: ears become rotors, a proud hover, then the engine stops.
        const spinning = pulse(0.1, 0.2, 0.68, 0.72, t);
        const flying = ramp(0.16, 0.36, t) * (1 - ramp(0.765, 0.8, t));
        earSpin = spinning > 0 ? time * 26 : 0;
        T[EAR_SPLAY] = 1.5 * ramp(0.04, 0.12, t) * (1 - ramp(0.8, 0.9, t));
        T[EAR_TIP] = 0;
        drop = h * (0.36 * flying + 0.05 * Math.sin(time * 7) * flying * spinning);
        T[SQUASH] = t < 0.14 ? -0.22 * ramp(0, 0.12, t) : t > 0.8 ? -0.3 * (1 - ramp(0.84, 0.95, t)) : 0.06;
        T[ROLL] = 0.17 * Math.sin(time * 3.1) * flying * spinning;
        T[LEG_FWD] = flying * 0.1;
        T[LEG_SPLIT] = 0.7 * Math.sin(time * 11) * flying * spinning;
        T[ARM_L_OUT] = 1.35 * flying;
        T[ARM_R_OUT] = 1.35 * flying;
        smile = t < 0.7 ? 1 : 0;
        surprise = t > 0.7 && t < 0.83 ? 1 : 0;
        closed = t > 0.82 ? 1 - ramp(0.92, 0.98, t) : pulse(0.735, 0.742, 0.748, 0.756, t);
        T[HEAD_PITCH] = t > 0.7 && t < 0.8 ? 0.25 : -0.1;
        if (t > 0.8 && this.lastHop !== -2) {
          this.lastHop = -2;
          this.springs.kick(SQUASH, -3);
          this.effect('dizzy', this);
        }
        if (t < 0.5) this.lastHop = -1;
      } else if (g.gag.index === 1) {
        // The Grand Walrus: the ears slide down under the nose as a huge moustache, chest out, and then a sneeze
        // blows them back up.
        whiskers = pulse(0.05, 0.2, 0.8, 0.84, t);
        const pose = pulse(0.02, 0.14, 0.8, 0.84, t);
        const tickle = pulse(0.6, 0.76, 0.79, 0.82, t);
        const sneeze = pulse(0.81, 0.83, 0.87, 0.95, t);
        T[EAR_PITCH] = -0.5 * sneeze;
        T[EAR_SPLAY] = 0.13 * Math.sin(time * 13) * pulse(0.3, 0.36, 0.5, 0.56, t) - 0.12 * tickle + 0.5 * sneeze;
        T[EAR_TIP] = -0.4 * sneeze;
        T[BODY_PITCH] = -0.17 * pose + 0.4 * sneeze;
        T[ARM_L_OUT] = 0.95 * pose;
        T[ARM_R_OUT] = 0.95 * pose;
        T[ARM_L_FWD] = 0.3 * pose + sneeze;
        T[ARM_R_FWD] = 0.3 * pose + sneeze;
        T[ROLL] = 0.13 * Math.sin(t * TAU * 3) * pose * (1 - tickle);
        T[HEAD_PITCH] = -0.16 * pose - 0.35 * tickle + 0.6 * sneeze;
        T[SQUASH] = 0.07 * pose + 0.08 * tickle - 0.2 * sneeze;
        breath = pose;
        sleepyFace = 0.7 * pose * (1 - tickle);
        lids = 0.4 * pose * (1 - tickle);
        surprise = Math.max(tickle, sneeze * 0.6);
        smile = 0;
        closed = Math.max(sneeze, tickle * 0.6);
        if (t > 0.82 && this.lastHop !== -3) {
          this.lastHop = -3;
          this.springs.kick(EAR_PITCH, -26);
          this.effect('puff', this);
        }
        if (t < 0.5) this.lastHop = -1;
      } else {
        // The Bottom Boogie: turn around, wiggle, spin back, fall over like a plank.
        const back = ramp(0.03, 0.13, t) * (1 - ramp(0.56, 0.66, t));
        const boogie = pulse(0.12, 0.17, 0.52, 0.57, t);
        const beat = time * 15;
        turn = Math.PI * back + (t > 0.56 ? Math.PI * 2 * ramp(0.56, 0.68, t) : 0);
        T[BODY_ROLL] = 0.34 * Math.sin(beat) * boogie;
        T[HEAD_ROLL] = -0.3 * Math.sin(beat) * boogie;
        T[TAIL_YAW] = 0.9 * Math.sin(beat) * boogie;
        T[EAR_LEFT] = 0.5 * Math.sin(beat) * boogie;
        T[EAR_RIGHT] = -0.5 * Math.sin(beat) * boogie;
        T[ARM_L_OUT] = (1.1 + 0.5 * Math.sin(beat)) * boogie;
        T[ARM_R_OUT] = (1.1 - 0.5 * Math.sin(beat)) * boogie;
        T[HEAD_YAW] = 1.15 * pulse(0.28, 0.33, 0.42, 0.47, t);
        drop = h * 0.05 * Math.abs(Math.sin(beat)) * boogie;
        const plank = ramp(0.74, 0.83, t) * (1 - ramp(0.93, 0.98, t));
        T[ROLL] = -1.42 * plank;
        T[X] = -h * 0.45 * plank;
        T[Y] = h * 0.2 * plank;
        T[LEG_FWD] = sit * 1.32 * (1 - ramp(0.66, 0.72, t)) + 0.0;
        T[LEG_SPLIT] = 0.5 * Math.sin(time * 22) * pulse(0.86, 0.87, 0.9, 0.92, t);
        smile = t < 0.66 ? 1 : 0;
        surprise = pulse(0.66, 0.69, 0.8, 0.84, t);
        closed = Math.max(plank > 0.95 ? 1 : 0, 0);
        if (t > 0.82 && this.lastHop !== -4) {
          this.lastHop = -4;
          this.springs.kick(SQUASH, -2);
          this.effect('dizzy', this);
        }
        if (t < 0.5) this.lastHop = -1;
      }
    }
    if (g.copy?.showing && !asleep) {
      const face = g.copy.sequence[g.copy.step];
      const keyNow = g.copy.step;
      if (this.copyKey !== keyNow) this.copyClock = 0;
      this.copyKey = keyNow;
      this.copyClock += dt;
      if (face) {
        lids = 0;
        sleepyFace = 0;
        const c = this.copyPose(face, T, tilt);
        smile = face === 'smile' ? c : 0;
        closed = face === 'blink' || face === 'eyesClosed' ? c : 0;
        surprise = 0;
        breath = face === 'breath' ? c : 0.25;
      }
    } else {
      this.copyKey = -1;
    }

    // ---------- pip uncurling ----------
    if (this.ball) this.updateBall(g.uncurl, T, f, smile, breath, sit);
    else this.rig.visible = true;
    const popScale = this.pop < 1 ? mix(0.55, 1, ramp(0.25, 0.75, this.pop)) : 1;

    // ---------- integrate ----------
    const s = this.springs;
    if (jump) s.snap();
    s.step(dt);
    if (jump) this.yaw = yawGoal;
    this.yaw += wrapAngle(yawGoal - this.yaw) * (1 - Math.exp(-10 * dt));
    this.hopV -= 9 * dt;
    this.hopY += this.hopV * dt;
    if (this.hopY <= 0) {
      if (this.hopV < -0.6) s.kick(SQUASH, this.hopV * 1.4);
      this.hopY = 0;
      this.hopV = 0;
    }

    this.smile = damp(this.smile, clamp01(smile), smile > this.smile ? 18 : 9, dt);
    this.surprise = damp(this.surprise, clamp01(surprise), surprise > this.surprise ? 20 : 9, dt);
    this.sleepy = damp(this.sleepy, clamp01(sleepyFace), 6, dt);
    this.inhale = damp(this.inhale, clamp01(breath), 13, dt);
    this.updateLids(closed, lids, attended, asleep, dt);

    this.moustache = damp(this.moustache, whiskers, 16, dt);
    this.applyFace();
    this.applyBones(lift + this.hopY + drop, turn, earSpin, shake * Math.sin(time * 46) * h * 0.012, popScale, time);
    this.anchorPoint.copy(this.position);
  }

  private glance(f: FrameInfo, focus: boolean, awake: number, yaw: number): void {
    this.nextGlance -= f.dt;
    if (this.nextGlance < 0) {
      const lively = this.traits.energy;
      this.nextGlance = this.rng.range(1.4, 4.5) / (0.7 + lively * 0.6);
      const atPlayer = focus ? this.rng.next() < 0.88 : this.rng.next() < 0.4;
      const wide = f.reduced ? 0.3 : 1;
      if (atPlayer) {
        const dx = f.camera.x - this.position.x;
        const dz = f.camera.z - this.position.z;
        const dy = f.camera.y - (this.position.y + this.rig.metrics.height * 0.75);
        this.lookYaw = clamp(wrapAngle(Math.atan2(dx, dz) - yaw), -0.55, 0.55) * 0.8;
        this.lookPitch = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.25, 0.2) * 0.7;
      } else {
        this.lookYaw = this.rng.range(-0.6, 0.6) * wide;
        this.lookPitch = this.rng.range(-0.16, 0.1) * wide;
      }
      const odd = this.id === 'olive' ? 0.3 : 0.1;
      this.lookTilt = this.rng.next() < 0.45 ? this.rng.range(-odd, odd) * wide : 0;
    }
    if (awake < 0.5) {
      this.lookYaw = damp(this.lookYaw, 0, 3, f.dt);
      this.lookPitch = damp(this.lookPitch, 0, 3, f.dt);
      this.lookTilt = 0;
    }
  }

  /** Exaggerated demonstration of one face. Returns the strength of the matching morph. */
  private copyPose(face: CopyFace, T: Float32Array, tilt: number): number {
    const t = this.copyClock;
    T[ARM_R_FWD] = 0.5;
    T[ARM_L_FWD] = 0.5;
    switch (face) {
      case 'smile': {
        const s = pulse(0.05, 0.3, 1.5, 1.8, t % 2);
        T[HEAD_ROLL] = 0.3 * s * tilt;
        T[EAR_SPLAY] = -0.25 * s;
        T[ARM_L_FWD] = 1.5 * s;
        T[ARM_R_FWD] = 1.5 * s;
        T[TAIL_YAW] = 0.7 * Math.sin(t * 11) * s;
        return s;
      }
      case 'blink': {
        const p = t % 1.5;
        const b = Math.max(pulse(0.15, 0.24, 0.36, 0.48, p), pulse(0.68, 0.77, 0.89, 1.01, p));
        T[HEAD_PITCH] = 0.16 * b;
        T[SQUASH] = -0.05 * b;
        return b;
      }
      case 'breath': {
        const b = 0.5 - 0.5 * Math.cos((TAU * t) / 3.2);
        T[SQUASH] = 0.13 * b - 0.03;
        T[ARM_L_OUT] = 0.2 + 1.15 * b;
        T[ARM_R_OUT] = 0.2 + 1.15 * b;
        T[HEAD_PITCH] = -0.22 * b;
        return b;
      }
      case 'eyesClosed': {
        const c = ramp(0.05, 0.3, t);
        T[HEAD_PITCH] = -0.12 * c;
        T[ROLL] = 0.06 * Math.sin(t * 1.7) * c;
        T[ARM_L_FWD] = 1.1 * c;
        T[ARM_R_FWD] = 1.1 * c;
        return c;
      }
    }
  }

  private updateBall(uncurl: number, T: Float32Array, f: FrameInfo, smile: number, breath: number, sit: number): void {
    const ball = this.ball!;
    const was = this.uncurl;
    this.uncurl = f.screen === 'morning' ? 1 : uncurl;
    const before = this.isBall;
    this.isBall = this.uncurl < UNCURL_SWAP;
    if (before && !this.isBall && this.present && was > 0) {
      this.pop = 0;
      this.effect('puff', this);
    }
    if (this.pop < 1) this.pop = Math.min(1, this.pop + f.dt / 0.42);
    const showBall = this.isBall || this.pop < 0.3;
    ball.mesh.visible = showBall;
    this.rig.visible = !this.isBall && this.pop >= 0.22;
    if (!this.isBall) {
      const tuck = 1 - ramp(UNCURL_SWAP, 1, this.uncurl);
      T[BODY_PITCH] = T[BODY_PITCH]! + 0.35 * tuck;
      T[HEAD_PITCH] = T[HEAD_PITCH]! + 0.34 * tuck;
      T[ARM_L_FWD] = T[ARM_L_FWD]! + 1.1 * tuck;
      T[ARM_R_FWD] = T[ARM_R_FWD]! + 1.1 * tuck;
      T[SQUASH] = T[SQUASH]! - 0.13 * tuck;
    }
    if (!showBall) return;
    const r = ball.radius;
    const mesh = ball.mesh;
    const { time, dt } = f;
    const open = ramp(0, UNCURL_SWAP, this.uncurl);
    let roll = 0;
    if (this.walking) {
      this.ballSpin = this.walk.distance / r;
      roll = this.ballSpin;
      this.ballYaw += wrapAngle((Number.isNaN(this.walk.yaw) ? this.ballYaw : this.walk.yaw) - this.ballYaw) * (1 - Math.exp(-12 * dt));
    } else {
      // Settle the rolled angle back to nose-forward by the shortest way.
      this.ballSpin = damp(wrapAngle(this.ballSpin), 0, 7, dt);
      this.ballYaw = damp(wrapAngle(this.ballYaw), 0, 7, dt);
      roll = this.ballSpin;
    }
    const nervous = (1 - open) * 0.012 * Math.sin(time * 31) * (Math.sin(time * 1.4) > 0.55 ? 1 : 0);
    const jiggle = smile * 0.07 * Math.sin(time * 12);
    const knock = this.phase === 'knocking' ? Math.max(0, Math.sin(time * 9)) * 0.08 : 0;
    const shrink = this.pop < 1 && !this.isBall ? 1 - ramp(0, 0.3, this.pop) * 0.55 : 1;
    const swell = 1 + breath * 0.035;
    const sq = this.springs.x[SQUASH]!;
    mesh.rotation.set(roll - 0.42 * open - smile * 0.12, this.ballYaw + jiggle, nervous + jiggle * 0.6, 'YXZ');
    mesh.scale.set(shrink * swell * (1 - sq * 0.4), shrink * swell * (1 + sq * 0.6), shrink * swell * (1 - sq * 0.4));
    const lift = this.walking ? this.walk.lift : 0;
    mesh.position.set(
      this.position.x,
      this.position.y + r * mesh.scale.y + lift + this.hopY + open * smile * 0.02 * Math.abs(Math.sin(time * 6)) - sit * 0.01,
      this.position.z + knock,
    );
  }

  private updateLids(closed: number, lids: number, attended: boolean, asleep: boolean, dt: number): void {
    // Own blinks. Rarer on the attended guest, so its blinks read as the player's.
    this.nextBlink -= dt;
    if (this.nextBlink < 0) {
      this.nextBlink = this.rng.range(2.4, 5.5) * (attended ? 2.4 : 1);
      this.blinkClock = 0;
    }
    this.blinkClock += dt;
    const auto = this.blinkClock < 0.13 ? 1 : 0;
    const goal = asleep ? 1 : Math.max(clamp01(closed), auto, lids);
    this.lidL = damp(this.lidL, goal, goal > this.lidL ? 32 : 12, dt);
    this.lidR = damp(this.lidR, goal, goal > this.lidR ? 32 : 11, dt);
    this.blink = this.lidL;
  }

  private applyFace(): void {
    const r = this.rig;
    r.setMorph('blinkL', this.lidL);
    r.setMorph('blinkR', this.lidR);
    // The mouth can only be one shape at a time; surprise wins, then smile, then sleepy.
    const o = this.surprise;
    const s = this.smile * (1 - o);
    r.setMorph('surprise', o);
    r.setMorph('smile', s);
    r.setMorph('sleepy', this.sleepy * (1 - o) * (1 - s * 0.85));
    r.setMorph('inhale', this.inhale);
  }

  private applyBones(up: number, turn: number, earSpin: number, shakeY: number, scale: number, time: number): void {
    const p = this.springs.x;
    const b = this.bones;
    const root = b.Root!;
    const sq = clamp(p[SQUASH]!, -0.4, 0.3);
    root.position.set(this.position.x + p[X]!, this.position.y + p[Y]! + up + shakeY, this.position.z + p[Z]!);
    root.rotation.set(p[PITCH]!, this.yaw + turn, p[ROLL]!);
    root.scale.set(scale * (1 - sq * 0.5), scale * (1 + sq), scale * (1 - sq * 0.5));
    b.Body!.rotation.set(p[BODY_PITCH]!, p[BODY_YAW]!, p[BODY_ROLL]!);
    b.Head!.rotation.set(p[HEAD_PITCH]!, p[HEAD_YAW]!, p[HEAD_ROLL]!);
    // Ears trail behind vertical movement and head turns.
    const drag = clamp(this.hopV * 0.12, -0.5, 0.5);
    const el = p[EAR_SPLAY]! + p[EAR_LEFT]! + drag;
    const er = p[EAR_SPLAY]! + p[EAR_RIGHT]! + drag;
    b.EarL!.rotation.set(p[EAR_PITCH]!, earSpin, -el);
    b.EarR!.rotation.set(p[EAR_PITCH]!, -earSpin, er);
    // Seams open beyond about 20 degrees (assets-src/characters/REPORT.md).
    const tip = clamp(p[EAR_TIP]! + p[EAR_PITCH]! * 0.12, -0.28, 0.28);
    b.EarTipL?.rotation.set(tip, 0, clamp(-el * 0.35, -0.2, 0.2));
    b.EarTipR?.rotation.set(tip, 0, clamp(er * 0.35, -0.2, 0.2));
    if (b.EarTipL && b.EarTipR) this.wearMoustache(b.EarL!, b.EarR!, b.EarTipL, b.EarTipR, el, er);
    b.ArmL!.rotation.set(-p[ARM_L_FWD]!, 0, p[ARM_L_OUT]!);
    b.ArmR!.rotation.set(-p[ARM_R_FWD]!, 0, -p[ARM_R_OUT]!);
    b.LegL!.rotation.set(-(p[LEG_FWD]! + p[LEG_SPLIT]!), 0, 0);
    b.LegR!.rotation.set(-(p[LEG_FWD]! - p[LEG_SPLIT]!), 0, 0);
    const wag = this.smile * 0.32 * Math.sin(time * 11) * (1 - this.sleep);
    b.Tail!.rotation.set(p[TAIL_PITCH]!, clamp(p[TAIL_YAW]! + wag, b.Tail2 ? 0 : -0.6, 0.6), 0);
    b.Tail2?.rotation.set(0, clamp(p[TAIL_CURL]! + p[TAIL_YAW]! * 0.6 + wag * 0.8, -0.05, 0.32), 0);
    b.Tail3?.rotation.set(0, clamp(p[TAIL_CURL]! + p[TAIL_YAW]! * 0.8 + wag, -0.05, 0.32), 0);
    b.CapTip?.rotation.set(-p[HEAD_PITCH]! * 0.8 + drag, 0, clamp(-p[HEAD_ROLL]! * 1.2 + 0.1 * Math.sin(time * 1.3) * (1 - this.sleep), -0.14, 0.5));
    root.updateWorldMatrix(false, true);
    b.Head!.getWorldPosition(this.headWorld);
  }

  /** Tofu only. The path bows forward so the ears travel around the head, never through it. */
  private wearMoustache(left: Object3D, right: Object3D, tipL: Object3D, tipR: Object3D, el: number, er: number): void {
    if (this.earHome.lengthSq() === 0) this.earHome.copy(left.position);
    const k = this.moustache < 0.002 ? 0 : this.moustache;
    const home = this.earHome;
    const x = mix(home.x, 0.014, k);
    const y = mix(home.y, 0.056, k * k);
    const z = mix(home.z, 0.146, Math.sqrt(k)) + 0.05 * Math.sin(Math.PI * k);
    left.position.set(x, y, z);
    right.position.set(-x, y, z);
    left.rotation.z = -el - 1.75 * k;
    right.rotation.z = er + 1.75 * k;
    left.scale.setScalar(1 - 0.12 * k);
    right.scale.setScalar(1 - 0.12 * k);
    tipL.rotation.z = mix(tipL.rotation.z, 0.3, k);
    tipR.rotation.z = mix(tipR.rotation.z, -0.3, k);
  }
}
