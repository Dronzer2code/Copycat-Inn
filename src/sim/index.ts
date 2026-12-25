import {
  NIGHT_GUESTS, ROOM_ADJACENCY,
  type CopyFace, type GameCommand, type GameEvent, type GameSim, type GameSnapshot,
  type GuestId, type GuestPhase, type NightId, type NightResult, type RoomId,
  type SignalEvent, type SignalState,
} from '../shared/contracts.ts';
import { createRng } from './rng.ts';
import { STEP_S, TUNING as T } from './tuning.ts';

const DT = STEP_S;
const clamp01 = (v: number): number => (v > 0 ? (v < 1 ? v : 1) : 0); // NaN becomes 0
const ramp = (v: number, a: number, b: number): number => clamp01((v - a) / (b - a));

interface Gag {
  index: number;
  stage: 'pause' | 'running' | 'laughing' | 'done';
  timer: number;
  straightS: number;
  smileS: number;
  fails: number;
}

interface Copy {
  sequence: CopyFace[];
  step: number;
  stage: 'show' | 'turn' | 'cheer' | 'tease' | 'done';
  timer: number;
  holdS: number;
  lowBreath: number;
  misses: number;
}

interface Guest {
  id: GuestId;
  phase: GuestPhase;
  room: RoomId | null;
  walkS: number;
  sleepiness: number;
  uncurl: number;
  attendedS: number;
  /** Time with the player since the last thing that worked. */
  lullS: number;
  rememberS: number;
  /** What is left of a yawn. */
  yawnS: number;
  beats: number;
  giggleS: number;
  giggleDepth: number;
  passOnS: number;
  immuneS: number;
  giggles: number;
  quietS: number;
  exposureS: number;
  stirs: number;
  /** Decided the first time the guest falls asleep, so waking someone up can never earn a star. */
  besideSleeper: boolean | null;
  sinceBlinkS: number;
  best: number;
  /** Still has its one false ending to play. */
  fakeOut: boolean;
  closedS: number;
  gag: Gag | null;
  copy: Copy | null;
  idle: number;
  mirror: { smile: number; breath: number; eyesClosed: number; surprise: number };
}

interface Night {
  id: NightId;
  rng: () => number;
  timeS: number;
  guests: Guest[];
  arrived: number;
  knockTimer: number;
  knockAgainS: number;
  sinceArrivalS: number;
  attending: GuestId | null;
  wantAttend: GuestId | null;
  refocusS: number;
  strayGiggles: number;
  /** Time since anything at all happened. */
  dullS: number;
  allAsleep: boolean;
  lightsOut: {
    progress: number; chimed: boolean; timeS: number; openS: number; chimedS: number; sawClosed: boolean;
  } | null;
  result: NightResult | null;
}

const IDLE_BREATH_S: Record<GuestId, number> = { pip: 3.1, bramble: 5.6, olive: 4.4, tofu: 3.5, mochi: 3.8 };

function newGuest(id: GuestId, rng: () => number): Guest {
  let copy: Copy | null = null;
  if (id === 'mochi') {
    const faces: CopyFace[] = ['smile', 'blink', 'breath'];
    for (let i = faces.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [faces[i], faces[j]] = [faces[j]!, faces[i]!];
    }
    // The last face is a trick on both players: eyes shut, and Mochi is asleep when they open.
    copy = { sequence: [...faces, faces[rng() < 0.5 ? 0 : 1]!, 'eyesClosed'], step: 0, stage: 'show', timer: -1, holdS: 0, lowBreath: 1, misses: 0 };
  }
  return {
    id, phase: 'away', room: null, walkS: 0, sleepiness: 0, uncurl: id === 'pip' ? 0 : 1,
    attendedS: 0, lullS: 0, rememberS: T.tofu.rememberMinS, yawnS: 0, beats: 0, giggleS: 0, giggleDepth: 0, passOnS: 0, immuneS: 0, giggles: 0,
    quietS: 99, exposureS: 0, stirs: 0, besideSleeper: null, sinceBlinkS: 0, best: 0, fakeOut: false, closedS: 0,
    gag: id === 'tofu' ? { index: 0, stage: 'pause', timer: 1.2, straightS: 0, smileS: 0, fails: 0 } : null,
    copy, idle: rng(), mirror: { smile: 0, breath: 0.3, eyesClosed: 0, surprise: 0 },
  };
}

const EMPTY: GameSnapshot = {
  night: 1, timeS: 0, frozen: false, guests: [], attending: null, roomOf: {},
  allAsleep: false, lightsOut: null, result: null,
};

/** The guest can only go on with a breath, and none can be read: its belly stays still while it waits. */
function waitsForBreath(g: Guest, s: SignalState): boolean {
  if (s.breath.ready || (g.phase !== 'awake' && g.phase !== 'drowsy')) return false;
  if (g.id === 'pip') return g.uncurl >= 1;
  return g.id === 'bramble' || (g.copy?.stage === 'turn' && g.copy.sequence[g.copy.step] === 'breath');
}

class Sim implements GameSim {
  snapshot: GameSnapshot = EMPTY;
  private n: Night | null = null;
  private out: GameEvent[] = [];
  private frozen = false;

  // What the player is doing, derived from the signals.
  private broadS = 0;
  private broadArmed = true;
  private talkS = 0;
  private sinceBreathS = 99;
  private blinkS = 0;
  private eyesEverRead = false;
  private hopArmed = true;
  private hopWaitS = 0;
  private resumeS = 0;

  dispatch(cmd: GameCommand): void {
    if (cmd.type === 'startNight') {
      const rng = createRng(Math.imul(cmd.seed | 0, 31) + cmd.night);
      this.n = {
        id: cmd.night, rng, timeS: 0,
        guests: NIGHT_GUESTS[cmd.night].map((id) => {
          const g = newGuest(id, rng);
          g.fakeOut = (id === 'bramble' || id === 'olive') && (cmd.night === 1 || rng() < T.falseEnding.laterChance);
          return g;
        }),
        arrived: 0, knockTimer: T.arrivals.firstKnockS, knockAgainS: 0, sinceArrivalS: 0,
        attending: null, wantAttend: null, refocusS: 0,
        strayGiggles: 0, dullS: 0, allAsleep: false, lightsOut: null, result: null,
      };
      this.out = [];
      this.broadS = this.talkS = this.blinkS = this.hopWaitS = this.resumeS = 0;
      this.sinceBreathS = 99;
      this.broadArmed = this.hopArmed = true;
      this.eyesEverRead = false;
      this.frozen = false;
      this.publish();
      return;
    }
    const n = this.n;
    if (!n || n.result) return;
    if (cmd.type === 'openDoor') {
      const g = n.guests.find((x) => x.phase === 'knocking');
      if (g) g.phase = 'choosing';
    } else if (cmd.type === 'assignRoom') {
      const g = n.guests.find((x) => x.id === cmd.guest);
      const waiting = g && (g.phase === 'choosing' || g.phase === 'knocking');
      if (waiting && ROOM_ADJACENCY[cmd.room] && !n.guests.some((x) => x.room === cmd.room)) {
        g.room = cmd.room;
        g.phase = 'walking';
        g.walkS = 0;
        this.out.push({ type: 'roomAssigned', guest: g.id, room: cmd.room });
      }
    } else if (cmd.type === 'attend') {
      this.attend(n, cmd.guest);
    } else if (n.allAsleep && !n.lightsOut) {
      n.lightsOut = { progress: 0, chimed: false, timeS: 0, openS: 0, chimedS: 0, sawClosed: false };
      n.attending = null;
    }
    this.publish();
  }

  step(signal: SignalState, events: readonly SignalEvent[]): GameEvent[] {
    const n = this.n;
    if (n) {
      const wasFrozen = this.frozen;
      const seen = signal.tracking === 'ok';
      // Lights Out goes on without the player in view, so the chime always comes.
      this.frozen = !seen && !n.lightsOut;
      if (!seen) this.broadS = this.talkS = this.blinkS = 0;
      if (this.frozen) {
        // Everything waits.
      } else if (!n.result) {
        // A face that has just come back into view gets a moment before it can spoil a gag.
        if (wasFrozen) this.resumeS = 0.8;
        n.timeS += DT;
        if (seen) this.sense(n, signal, events);
        if (n.lightsOut) this.lightsOut(n, signal);
        else if (!n.allAsleep) this.play(n, signal, events);
      }
      this.reflect(n, signal);
      this.publish();
    }
    const out = this.out;
    this.out = [];
    return out;
  }

  // ---------- player ----------

  private sense(n: Night, s: SignalState, events: readonly SignalEvent[]): void {
    this.resumeS = Math.max(0, this.resumeS - DT);
    this.blinkS = Math.max(0, this.blinkS - DT);
    this.sinceBreathS += DT;
    if (events.some((e) => e.type === 'blink')) {
      this.blinkS = T.mirror.blinkS;
      this.eyesEverRead = true;
    }
    if (s.eyesClosed) this.eyesEverRead = true;

    const smile = clamp01(s.smile);
    if (smile >= T.giggle.broadSmile) this.broadS += DT;
    else if (smile < T.giggle.rearmBelow) this.broadS = 0;
    this.talkS = s.talking ? this.talkS + DT : 0;

    const surprise = clamp01(s.surprise);
    this.hopWaitS = Math.max(0, this.hopWaitS - DT);
    if (surprise < T.hop.rearmBelow) this.hopArmed = true;
    if (surprise >= T.hop.surprise && this.hopArmed && this.hopWaitS === 0 && !n.lightsOut) {
      this.hopArmed = false;
      this.hopWaitS = T.hop.cooldownS;
      this.out.push({ type: 'innHop' });
      // A good gasp cures the giggles, like hiccups.
      for (const g of n.guests) {
        if (g.giggleS > 0 && !(g.gag?.stage === 'laughing')) { g.giggleS = 0; g.passOnS = 0; }
        g.exposureS = 0;
      }
    }
  }

  private get spreading(): boolean {
    return this.broadS > T.giggle.spreadAfterS && this.broadS < T.giggle.spreadUntilS;
  }

  // ---------- night ----------

  private play(n: Night, s: SignalState, events: readonly SignalEvent[]): void {
    this.arrivals(n);
    for (const g of n.guests) {
      g.sinceBlinkS += DT;
      g.quietS += DT;
      g.immuneS = Math.max(0, g.immuneS - DT);
    }

    const a = n.attending ? this.guest(n, n.attending) : null;
    if (a && (a.phase === 'awake' || a.phase === 'drowsy')) {
      a.attendedS += DT;
      this.breathe(n, a, s, events);
      if (a.id === 'pip') this.pip(a, s);
      else if (a.id === 'bramble') this.bramble(a);
      else if (a.id === 'olive') this.olive(n, a, s, events);
      else if (a.id === 'tofu') this.tofu(n, a, s);
      else this.mochi(a, s, events);
      this.patience(a);
      this.falseEnding(a);
    }
    for (const e of events) if (e.type === 'breath') this.sinceBreathS = 0;

    const tofu = n.guests.find((g) => g.gag && g.gag.stage !== 'done');
    if (tofu && tofu !== a && (tofu.phase === 'awake' || tofu.phase === 'drowsy')) this.rememberJoke(n, tofu);

    this.contagion(n, a);
    this.cosiness(n);
    this.phases(n);
    this.refocus(n, a);
    this.yawn(n, a);

    if (n.guests.every((g) => g.phase === 'asleep')) {
      n.allAsleep = true;
      for (const g of n.guests) g.giggleS = 0;
      this.out.push({ type: 'allAsleep' });
    }
  }

  private arrivals(n: Night): void {
    n.sinceArrivalS += DT;
    const waiting = n.guests.find((g) => g.phase === 'knocking' || g.phase === 'choosing' || g.phase === 'walking');
    if (waiting) {
      if (waiting.phase === 'knocking') {
        n.knockAgainS -= DT;
        if (n.knockAgainS <= 0) this.knock(n, waiting);
      } else if (waiting.phase === 'walking' && waiting.room) {
        waiting.walkS += DT;
        if (waiting.walkS >= T.arrivals.walkS[waiting.room]) {
          waiting.phase = 'awake';
          n.arrived++;
          n.sinceArrivalS = 0;
          n.knockTimer = T.arrivals.nextKnockS;
          this.out.push({ type: 'arrived', guest: waiting.id, room: waiting.room });
          const now = n.attending ? this.guest(n, n.attending) : null;
          if (n.wantAttend === waiting.id || !now || now.phase === 'asleep') this.attend(n, waiting.id);
        }
      }
      return;
    }
    const next = n.guests[n.arrived];
    if (!next || next.phase !== 'away') return;
    const last = n.guests[n.arrived - 1];
    const calm = !last || last.phase === 'drowsy' || last.phase === 'asleep';
    const wideAwake = n.guests.filter((g) => g.phase === 'awake').length;
    if (calm || (n.sinceArrivalS > T.arrivals.impatientS && wideAwake < T.arrivals.maxWideAwake)) {
      n.knockTimer -= DT;
      if (n.knockTimer <= 0) this.knock(n, next);
    }
  }

  private knock(n: Night, g: Guest): void {
    g.phase = 'knocking';
    n.knockAgainS = T.arrivals.knockAgainS;
    this.out.push({ type: 'knock', guest: g.id });
  }

  private attend(n: Night, id: GuestId | null): void {
    if (n.lightsOut) return;
    n.wantAttend = null;
    if (id !== null) {
      const g = n.guests.find((x) => x.id === id);
      if (!g) return;
      if (g.phase === 'walking') { n.wantAttend = id; return; }
      if (g.phase !== 'awake' && g.phase !== 'drowsy' && g.phase !== 'asleep') return;
    }
    if (n.attending === id) return;
    // Walking out in the middle of a joke is not a failure. It simply starts over later.
    const left = n.attending ? this.guest(n, n.attending) : null;
    if (left?.gag && left.gag.stage === 'running') {
      left.gag.stage = 'pause';
      left.gag.timer = 1;
    }
    if (left?.copy && left.copy.stage === 'turn') {
      left.copy.stage = 'show';
      left.copy.timer = -1;
    }
    n.attending = id;
    n.refocusS = 0;
    this.broadS = 0;
  }

  private refocus(n: Night, a: Guest | null): void {
    if (a && a.phase !== 'asleep') { n.refocusS = 0; return; }
    n.refocusS += DT;
    if (n.refocusS < (a ? T.arrivals.refocusS : T.arrivals.refocusFromNobodyS)) return;
    const next = n.guests.find((g) => g.phase === 'awake') ?? n.guests.find((g) => g.phase === 'drowsy');
    if (next) this.attend(n, next.id);
  }

  // ---------- guest mechanics ----------

  private breathe(n: Night, g: Guest, s: SignalState, events: readonly SignalEvent[]): void {
    if (!s.breath.ready) return;
    for (const e of events) {
      if (e.type !== 'breath') continue;
      const seconds = Math.min(Math.max(0, e.durationMs / 1000 || 0), T.breath.maxCreditS, this.sinceBreathS + 0.5);
      const calm = T.breath.rushedFactor + (1 - T.breath.rushedFactor) * clamp01(e.pace);
      if (g.uncurl < 1) {
        this.uncurl(g, seconds * calm * T.pip.uncurlPerBreathS);
      } else {
        this.addSleep(g, seconds * calm * T.breath.perSecond * T.breath.share[g.id] * T.nightPace[n.id]);
      }
      this.caught(g, 'breath');
    }
  }

  private pip(g: Guest, s: SignalState): void {
    if (g.uncurl >= 1 || s.smile < T.pip.minSmile) return;
    this.uncurl(g, (clamp01(s.smile / T.pip.fullSmile) * DT) / T.pip.uncurlS);
    // Three little wins on the way out of the ball.
    if (g.uncurl < 1 && Math.floor(g.uncurl * 4) > g.beats) {
      g.beats = Math.floor(g.uncurl * 4);
      this.caught(g, 'smile');
    }
  }

  private uncurl(g: Guest, amount: number): void {
    if (g.uncurl >= 1) return;
    g.uncurl = clamp01(g.uncurl + amount);
    if (g.uncurl > 0.9999) {
      g.uncurl = 1;
      this.out.push({ type: 'uncurled' });
    }
    g.sleepiness = Math.max(g.sleepiness, g.uncurl * T.pip.uncurledSleepiness);
  }

  private bramble(g: Guest): void {
    if (this.broadS > 0.3 && this.broadS < T.bramble.smileLossMaxS) {
      g.sleepiness = clamp01(g.sleepiness - T.bramble.smileLoss * DT);
    }
  }

  private olive(n: Night, g: Guest, s: SignalState, events: readonly SignalEvent[]): void {
    const o = T.olive;
    if (events.some((e) => e.type === 'blink') && g.sinceBlinkS >= o.minGapS) {
      const lazy = 0.5 + 0.5 * ramp(g.sinceBlinkS, o.minGapS, o.lazyGapS);
      g.sinceBlinkS = 0;
      if (g.sleepiness < o.blinkCap) {
        g.sleepiness = Math.min(o.blinkCap, g.sleepiness + o.blinkGain * lazy * T.nightPace[n.id]);
      }
      this.caught(g, 'blink');
    }
    if (s.eyesClosed) {
      g.sinceBlinkS = 0;
      const before = Math.floor(g.closedS);
      g.closedS += DT;
      if (Math.floor(g.closedS) > before) this.caught(g, 'eyesClosed');
      this.addSleep(g, (g.sleepiness >= o.blinkCap - 1e-6 ? o.closedLate : o.closedEarly) * DT);
    } else {
      g.closedS = 0;
      // A staring contest wakes an owl, but never past the last notch she reached.
      if (this.eyesEverRead && g.sinceBlinkS > o.stareAfterS) {
        const floor = Math.floor(g.best / o.notch + 1e-6) * o.notch;
        if (g.sleepiness > floor) g.sleepiness = Math.max(floor, g.sleepiness - o.stareLoss * DT);
      }
    }
    g.best = Math.max(g.best, g.sleepiness);
  }

  private tofu(n: Night, g: Guest, s: SignalState): void {
    const gag = g.gag!;
    const t = T.tofu;
    if (gag.stage === 'done') return;
    gag.timer -= DT;
    if (gag.stage === 'laughing') {
      if (gag.timer > 0) return;
      // Even Tofu gets tired of a joke after telling it this often.
      if (gag.fails >= t.failsUntilTired) this.gagDone(n, g, gag);
      else this.gagPause(n, gag);
      return;
    }
    const limit = t.smileLimit + gag.fails * t.easierLimit;
    const smiling = s.smile >= limit;
    if (gag.stage === 'pause') {
      // Laughing between gags is free. Tofu waits for a straight face before trying again.
      gag.straightS = smiling || s.talking ? 0 : gag.straightS + DT;
      if (gag.timer <= 0 && (gag.straightS >= t.straightFaceS || gag.timer < -t.composeMaxS)) {
        gag.stage = 'running';
        gag.timer = this.gagLength(gag);
        gag.smileS = 0;
        this.out.push({ type: 'gagStart', index: gag.index });
      }
      return;
    }
    const inGrace = this.gagLength(gag) - gag.timer < t.graceS || this.resumeS > 0;
    gag.smileS = smiling && !inGrace ? gag.smileS + DT : 0;
    if (gag.smileS >= t.smileHoldS || (!inGrace && this.talkS >= t.talkHoldS)) {
      gag.fails++;
      this.out.push({ type: 'gagFailed', index: gag.index });
      g.giggleS = t.laughS;
      g.giggleDepth = 0;
      g.passOnS = 0.8;
      gag.stage = 'laughing';
      gag.timer = t.laughS;
    } else if (gag.timer <= 0) {
      this.gagDone(n, g, gag);
    }
  }

  private rememberJoke(n: Night, g: Guest): void {
    g.rememberS -= DT;
    if (g.rememberS > 0) return;
    g.rememberS = T.tofu.rememberMinS + n.rng() * (T.tofu.rememberMaxS - T.tofu.rememberMinS);
    g.giggleS = T.tofu.laughS;
    g.giggleDepth = 0;
    g.passOnS = 0.8;
  }

  private gagLength(gag: Gag): number {
    return Math.max(2, T.tofu.durationS[gag.index]! - gag.fails * T.tofu.easierS);
  }

  private gagPause(n: Night, gag: Gag): void {
    gag.stage = 'pause';
    gag.straightS = 0;
    // Uneven waits: not knowing when the next one lands is half the joke.
    gag.timer = T.tofu.pauseMinS + n.rng() * (T.tofu.pauseMaxS - T.tofu.pauseMinS);
  }

  private gagDone(n: Night, g: Guest, gag: Gag): void {
    this.out.push({ type: 'gagSurvived', index: gag.index });
    g.lullS = 0;
    g.sleepiness = clamp01(g.sleepiness + T.tofu.gain[gag.index]!);
    gag.fails = 0;
    if (gag.index === 2) {
      gag.stage = 'done';
      g.sleepiness = 1;
      g.giggleS = 0;
    } else {
      gag.index++;
      this.gagPause(n, gag);
    }
  }

  private mochi(g: Guest, s: SignalState, events: readonly SignalEvent[]): void {
    const c = g.copy!;
    const m = T.mochi;
    if (c.stage === 'done') return;
    if (c.timer === -1) this.showFace(c, s);
    c.timer -= DT;
    const face = c.sequence[c.step]!;
    if (c.stage !== 'turn') {
      if (c.timer > 0) return;
      if (c.stage === 'show') {
        c.stage = 'turn';
        c.timer = m.turnS[face];
        c.holdS = 0;
        c.lowBreath = 1;
      } else {
        c.stage = 'show';
        c.timer = -1;
      }
      return;
    }

    const elapsed = m.turnS[face] - c.timer;
    c.lowBreath = Math.min(c.lowBreath, clamp01(s.breath.level));
    let copied = false;
    if (face === 'smile') {
      c.holdS = s.smile >= m.smileLevel ? c.holdS + DT : 0;
      copied = c.holdS >= m.smileHoldS;
    } else if (face === 'eyesClosed') {
      c.holdS = s.eyesClosed ? c.holdS + DT : 0;
      copied = c.holdS >= m.closedS;
    } else if (face === 'blink') {
      copied = elapsed >= m.blinkDelayS && events.some((e) => e.type === 'blink');
    } else {
      copied = s.breath.ready && (
        (s.breath.phase === 'inhale' && s.breath.level - c.lowBreath >= m.breathRise)
        || (elapsed > 1.2 && events.some((e) => e.type === 'breath')));
    }

    if (!copied && c.timer <= 0) {
      this.out.push({ type: 'copyMiss', step: c.step });
      c.misses++;
      if (c.misses < m.missesUntilMercy) {
        // Mochi enjoys winning a point, then plays the same step again, easier if it keeps going wrong.
        if (c.misses % m.missesUntilSwap === 0) {
          c.sequence[c.step] = this.easierFace(face, s);
        }
        g.giggleS = m.teaseS;
        g.giggleDepth = 0;
        g.passOnS = 0.8;
        c.stage = 'tease';
        c.timer = m.teaseS;
        return;
      }
      copied = true;
    } else if (copied) {
      this.caught(g, face);
    }
    if (!copied) return;

    this.out.push({ type: 'copyOk', step: c.step });
    g.lullS = 0;
    g.sleepiness = clamp01(g.sleepiness + m.gain[c.step]!);
    c.misses = 0;
    if (c.step === c.sequence.length - 1) {
      c.stage = 'done';
      g.sleepiness = 1;
    } else {
      c.step++;
      c.stage = 'cheer';
      c.timer = m.cheerS;
    }
  }

  private showFace(c: Copy, s: SignalState): void {
    if (c.sequence[c.step] === 'breath' && !s.breath.ready) c.sequence[c.step] = 'blink';
    c.stage = 'show';
    c.timer = T.mochi.showS[c.step]!;
    this.out.push({ type: 'copyShow', face: c.sequence[c.step]! });
  }

  private easierFace(face: CopyFace, s: SignalState): CopyFace {
    const order: CopyFace[] = [];
    if (this.eyesEverRead) order.push('blink');
    if (s.breath.ready) order.push('breath');
    order.push('smile', 'blink');
    return order.find((f) => f !== face)!;
  }

  /** Bramble is woken by his own snore; Olive opens one eye to see whether the player is peeking. */
  private falseEnding(g: Guest): void {
    if (!g.fakeOut || g.phase !== 'drowsy' || (g.id !== 'bramble' && g.id !== 'olive')) return;
    const f = T.falseEnding[g.id];
    if (g.sleepiness < f.at) return;
    g.fakeOut = false;
    g.sleepiness = f.to;
    g.closedS = 0;
    g.lullS = 0;
    this.out.push({ type: 'stirred', guest: g.id, reason: 'falseEnding' });
  }

  /** A guest left without news yawns by itself. Nothing is credited to the player for it. */
  private yawn(n: Night, g: Guest | null): void {
    for (const x of n.guests) x.yawnS = Math.max(0, x.yawnS - DT);
    n.dullS = this.out.length > 0 ? 0 : n.dullS + DT;
    if (!g || n.dullS < T.yawn.afterS || (g.phase !== 'awake' && g.phase !== 'drowsy')) return;
    if (g.gag?.stage === 'running' || (g.copy !== null && g.copy.stage !== 'done')) return;
    n.dullS = 0;
    g.yawnS = T.yawn.lastsS;
  }

  private patience(g: Guest): void {
    g.lullS += DT;
    const over = Math.max(g.attendedS - T.patience.afterS, g.lullS - T.patience.lullS);
    if (over <= 0) return;
    const amount = Math.min(T.patience.max, T.patience.rate + over * T.patience.growth) * DT;
    if (g.uncurl < 1) this.uncurl(g, amount * 3);
    else g.sleepiness = clamp01(g.sleepiness + amount);
  }

  // ---------- contagion ----------

  private contagion(n: Night, a: Guest | null): void {
    const exposed = new Set<Guest>();
    if (a && this.spreading) {
      this.neighbours(n, a).forEach((b, i) => {
        exposed.add(b);
        if (this.broadS > T.giggle.spreadAfterS + i * T.giggle.staggerS) this.catchGiggle(n, a, b, 1);
      });
    }
    for (const g of n.guests) {
      if (g.giggleS <= 0) continue;
      g.giggleS = Math.max(0, g.giggleS - DT);
      if (g.phase === 'asleep') continue;
      g.quietS = 0;
      for (const b of this.neighbours(n, g)) exposed.add(b);
      if (g.passOnS > 0) {
        g.passOnS -= DT;
        if (g.passOnS <= 0 && g.giggleDepth < T.giggle.maxDepth) {
          for (const b of this.neighbours(n, g)) if (b !== a) this.catchGiggle(n, g, b, g.giggleDepth + 1);
        }
      }
    }
    for (const g of n.guests) {
      if (g.phase !== 'asleep') { g.exposureS = 0; continue; }
      g.exposureS = exposed.has(g)
        ? g.exposureS + DT
        : Math.max(0, g.exposureS - T.giggle.exposureDecay * DT);
      // Each time a guest is woken, it sleeps more soundly afterwards.
      if (g.stirs < T.giggle.maxStirs && g.exposureS >= T.giggle.stirExposureS * (g.stirs + 1)) {
        g.stirs++;
        g.exposureS = 0;
        g.phase = 'drowsy';
        g.sleepiness = T.phase.stirredTo;
        g.giggleS = T.giggle.stirGiggleS;
        g.giggleDepth = T.giggle.maxDepth;
        g.quietS = 0;
        g.immuneS = T.giggle.immuneS;
        n.strayGiggles++;
        this.out.push({ type: 'stirred', guest: g.id, reason: 'giggle' });
      }
    }
  }

  /**
   * Sleeping guests do not pass giggles on, so a sleeper between two rooms works as a firebreak.
   * They only chuckle in their sleep: a free warning before they really wake up.
   */
  private catchGiggle(n: Night, from: Guest, to: Guest, depth: number): void {
    if (to.immuneS > 0 || to.giggleS > 0) return;
    if (to.phase === 'asleep') {
      to.giggleS = T.giggle.dreamS;
      to.immuneS = T.giggle.immuneS;
      this.out.push({ type: 'giggleSpread', from: from.id, to: to.id });
      return;
    }
    if (to.phase !== 'awake' && to.phase !== 'drowsy') return;
    if (to.gag?.stage === 'laughing') return;
    to.giggleS = T.giggle.lastsS;
    to.giggleDepth = depth;
    to.passOnS = T.giggle.passOnAfterS;
    to.immuneS = T.giggle.immuneS;
    this.out.push({ type: 'giggleSpread', from: from.id, to: to.id });
    if (to.uncurl < 1) {
      this.uncurl(to, T.pip.neighbourUncurl);
      return;
    }
    to.sleepiness = clamp01(to.sleepiness - T.giggle.loss * T.giggle.lossDecay ** to.giggles);
    to.giggles++;
    n.strayGiggles++;
  }

  private cosiness(n: Night): void {
    const c = T.cosy;
    for (const g of n.guests) {
      if ((g.phase !== 'awake' && g.phase !== 'drowsy') || g.uncurl < 1 || g.giggleS > 0) continue;
      const attended = g.id === n.attending;
      const sleepers = Math.min(2, this.neighbours(n, g).filter((b) => b.phase === 'asleep').length);
      if (attended) this.addSleep(g, sleepers * c.attended * DT);
      else if (g.phase === 'drowsy') this.addSleep(g, sleepers * c.unattended * DT);
      else if (g.sleepiness < c.unattendedCap) this.addSleep(g, sleepers * c.unattended * DT);
      if (!attended && g.phase === 'drowsy' && g.quietS > c.settleQuietS) {
        g.sleepiness = clamp01(g.sleepiness + c.settle * DT);
      }
    }
  }

  /** Slow, general sleepiness. It never skips the end of Tofu's or Mochi's game. */
  private addSleep(g: Guest, amount: number): void {
    const playing = (g.gag && g.gag.stage !== 'done') || (g.copy && g.copy.stage !== 'done');
    const cap = playing ? T.cosy.stepGuestCap : 1;
    if (g.sleepiness < cap) g.sleepiness = Math.min(cap, g.sleepiness + amount);
  }

  private phases(n: Night): void {
    for (const g of n.guests) {
      if (g.phase === 'awake' && g.sleepiness >= T.phase.drowsyAt) {
        g.phase = 'drowsy';
        this.out.push({ type: 'drowsy', guest: g.id });
      }
      if (g.phase === 'drowsy' && g.sleepiness >= 1 - 1e-9) {
        g.sleepiness = 1;
        g.phase = 'asleep';
        g.giggleS = 0;
        g.exposureS = 0;
        if (g.gag) g.gag.stage = 'done';
        if (g.copy) g.copy.stage = 'done';
        g.besideSleeper ??= this.neighbours(n, g).some((b) => b.phase === 'asleep');
        this.out.push({ type: 'asleep', guest: g.id });
      } else if (g.phase === 'drowsy' && g.sleepiness < T.phase.awakeBelow) {
        g.phase = 'awake';
        this.out.push(g.quietS < 3 ? { type: 'stirred', guest: g.id, reason: 'giggle' } : { type: 'stirred', guest: g.id });
      }
    }
  }

  // ---------- lights out ----------

  private lightsOut(n: Night, s: SignalState): void {
    const l = n.lightsOut!;
    const t = T.lightsOut;
    l.timeS += DT;
    const seen = s.tracking === 'ok';
    const closed = seen && s.eyesClosed;
    if (closed) l.sawClosed = true;
    if (!l.chimed) {
      if (closed) l.progress += DT / t.closedS;
      else if (l.timeS > (seen && this.eyesEverRead ? t.readGraceS : t.unreadGraceS)) l.progress += DT / t.unaidedS;
      else if (seen) l.progress = Math.max(0, l.progress - (t.reopenDecay * DT) / t.closedS);
      if (l.progress >= 1) {
        l.progress = 1;
        l.chimed = true;
        this.out.push({ type: 'chime' });
      }
      return;
    }
    l.chimedS += DT;
    l.openS = closed ? 0 : l.openS + DT;
    const opened = l.openS >= (seen && l.sawClosed ? t.openHoldS : t.unreadMorningS);
    if (opened || l.chimedS > t.longestWaitS) {
      n.result = this.score(n);
      this.out.push({ type: 'morning', result: n.result });
    }
  }

  private score(n: Night): NightResult {
    const goodNeighbours = n.guests.filter((g) => g.besideSleeper).length;
    let stars = 1;
    if (goodNeighbours >= T.stars.goodNeighbours[n.id]) stars++;
    if (n.strayGiggles <= T.stars.strayGiggles[n.id]) stars++;
    const rested = n.guests.filter((g) => g.stirs === 0).map((g) => g.id);
    return {
      night: n.id,
      stars: stars as 1 | 2 | 3,
      strayGiggles: n.strayGiggles,
      goodNeighbours,
      keepsakes: rested.length > 0 ? rested : [n.guests[0]!.id],
    };
  }

  // ---------- output ----------

  private guest(n: Night, id: GuestId): Guest {
    return n.guests.find((g) => g.id === id)!;
  }

  private neighbours(n: Night, g: Guest): Guest[] {
    if (!g.room) return [];
    const near = ROOM_ADJACENCY[g.room];
    return n.guests.filter((b) => b.room !== null && b.phase !== 'walking' && near.includes(b.room));
  }

  private caught(g: Guest, what: CopyFace): void {
    g.lullS = 0;
    this.out.push({ type: 'caught', guest: g.id, what });
  }

  /** What each face shows. Runs while frozen too, so guests keep breathing while they wait. */
  private reflect(n: Night, s: SignalState): void {
    const live = s.tracking === 'ok';
    const k = 1 - Math.exp(-DT / T.mirror.tauS);
    const a = n.attending ? this.guest(n, n.attending) : null;
    const near = a ? this.neighbours(n, a) : [];
    const closed = live && (s.eyesClosed || this.blinkS > 0) ? 1 : 0;

    for (const g of n.guests) {
      g.idle = (g.idle + DT / (IDLE_BREATH_S[g.id] * (g.phase === 'asleep' ? 1.25 : 1))) % 1;
      const own = 0.5 - 0.5 * Math.cos(g.idle * Math.PI * 2);
      const asleep = g.phase === 'asleep';
      const weight = !live ? 0 : g === a ? 1 : near.includes(g) ? T.mirror.neighbour : 0;
      const face = asleep ? weight * 0.35 : weight;

      let smile = clamp01(s.smile) * face;
      let surprise = clamp01(s.surprise) * face;
      let breath = s.breath.ready ? own + (clamp01(s.breath.level) - own) * weight : own;
      const heavy = ramp(g.sleepiness, 0.25, 1) * 0.55;
      // Blinks pass at full strength to the attended guest; neighbours only get heavier lids.
      let eyes = asleep ? 1 : Math.max(heavy, closed * weight);

      // Breathing by itself here would look as if the guest had caught a breath that nobody read.
      if (live && g === a && waitsForBreath(g, s)) breath = T.mirror.waitingBreath;

      const acting = live && g === a ? this.mochiFace(g.copy) : null;
      if (acting) {
        const { act, t } = acting;
        const hump = Math.sin(Math.PI * clamp01(t)) ** 0.5;
        smile = act === 'smile' ? hump : 0.1;
        surprise = 0;
        eyes = act === 'eyesClosed' ? hump : act === 'blink' ? (t > 0.3 && t < 0.5 ? 1 : 0) : 0;
        if (act === 'breath') breath = Math.sin(Math.PI * clamp01(t));
      }
      if (live && g === a && g.yawnS > 0) {
        const wide = Math.sin(Math.PI * clamp01(1 - g.yawnS / T.yawn.lastsS));
        surprise = Math.max(surprise, 0.75 * wide);
        eyes = Math.max(eyes, 0.85 * wide);
        // A deep sigh too, but never over the player's own breath, nor in place of one the guest waits for.
        if (!s.breath.ready && !waitsForBreath(g, s)) breath = Math.max(breath, wide);
      }
      if (g.giggleS > 0) smile = Math.max(smile, 0.9);

      g.mirror.smile += (smile - g.mirror.smile) * k;
      g.mirror.surprise += (surprise - g.mirror.surprise) * k;
      g.mirror.breath += (breath - g.mirror.breath) * k;
      g.mirror.eyesClosed += (eyes - g.mirror.eyesClosed) * k;
    }
  }

  /** The face Mochi performs: its own turn, or, right after a point, the player's face copied straight back. */
  private mochiFace(c: Copy | null): { act: CopyFace; t: number } | null {
    if (!c || c.timer <= 0) return null;
    if (c.stage === 'show') return { act: c.sequence[c.step]!, t: 1 - c.timer / T.mochi.showS[c.step]! };
    if (c.stage === 'cheer') return { act: c.sequence[c.step - 1]!, t: 1 - c.timer / T.mochi.cheerS };
    return null;
  }

  /** A new object every step, so the view may keep the previous one to interpolate. */
  private publish(): void {
    const n = this.n;
    if (!n) return;
    const roomOf: GameSnapshot['roomOf'] = {};
    for (const g of n.guests) if (g.room) roomOf[g.room] = g.id;
    this.snapshot = {
      night: n.id,
      timeS: n.timeS,
      frozen: this.frozen,
      attending: n.attending,
      roomOf,
      allAsleep: n.allAsleep,
      lightsOut: n.lightsOut ? { progress: n.lightsOut.progress, chimed: n.lightsOut.chimed } : null,
      result: n.result,
      guests: n.guests.map((g) => ({
        id: g.id,
        phase: g.phase,
        room: g.room,
        walk: g.phase === 'walking' && g.room ? clamp01(g.walkS / T.arrivals.walkS[g.room]) : g.room ? 1 : 0,
        sleepiness: g.sleepiness,
        uncurl: g.uncurl,
        mirror: { ...g.mirror },
        giggling: g.giggleS > 0,
        gag: g.gag?.stage === 'running'
          ? { index: g.gag.index, t: clamp01(1 - g.gag.timer / this.gagLength(g.gag)) }
          : null,
        copy: g.copy && g.copy.stage !== 'done'
          ? { sequence: [...g.copy.sequence], step: g.copy.step, showing: g.copy.stage === 'show' }
          : null,
      })),
    };
  }
}

export function createSim(): GameSim {
  return new Sim();
}
