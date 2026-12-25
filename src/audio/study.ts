import type { StudyState } from '../shared/contracts.ts';
import { feltPiano, glide, musicBox } from './instruments.ts';
import { type Bar, BPM, Composer, type Job, type Kind, printSeconds, Tape, TAPE_RATE, type Track } from './lofi.ts';
import type { Mixer } from './mixer.ts';

export type Bell = 'focusDone' | 'breakDone';

/** Hidden tabs get timers once per second or worse. This much music is always ready, and this much is the goal. */
const LEAST_S = 5;
const AHEAD_S = 12;
/** Crossfade between focus, break and calm. */
const FADE_S = 2.2;
/** The whole band, set by measurement to sit just below the title music. */
const LEVEL = 1;
/** A smaller, cheaper room than the inn's, because it is never silent. */
const ROOM_S = 0.6;
const ROOM = 0.22;
/** While timers are quick, a bar is mixed a few notes at a time, so that no frame is lost. */
const NOTES_PER_TICK = 10;
/** Two dust loops of different length: together they take a quarter of an hour to come round. */
const DUST_S = [7.9, 12.7] as const;

interface Printing { dry: AudioBuffer; wet: AudioBuffer; job: Job }
interface Written { at: number; source: AudioBufferSourceNode; free: () => void }

/** Bars that belong together and fade together. */
interface Deck {
  kind: Kind;
  dry: GainNode;
  wet: GainNode;
  bars: Written[];
  print: Printing | null;
  nextAt: number;
  ramp: { from: number; to: number; at: number; until: number };
  /** When it is silent. Infinity while it plays. */
  goneAt: number;
}

/** One visit to Snow Day. Builds its own nodes and gives all of them back after close(). */
export class StudyMusic {
  private readonly m: Mixer;
  private readonly composer: Composer;
  private readonly tape: Tape;
  private readonly out: GainNode;
  private readonly dryIn: BiquadFilterNode;
  private readonly wetIn: DelayNode;
  /** Vinyl crackle only. Tests turn it down, because its ticks look like clicks. */
  readonly dust: GainNode;
  /** Sources that run for the whole visit, and the nodes behind them. */
  private readonly always: AudioScheduledSourceNode[] = [];
  private readonly fixed: AudioNode[] = [];
  private deck: Deck;
  private leaving: Deck[] = [];
  private farAt: number;
  private tickedAt: number;

  constructor(m: Mixer, kind: Kind) {
    this.m = m;
    this.composer = new Composer(m.rng);
    this.tape = new Tape(m.rng);
    const { ctx } = m;
    this.out = m.gain(0);
    this.out.connect(m.input);
    this.level(1, m.now, 0.25);

    this.dryIn = this.lowpass(5000);
    this.dryIn.connect(this.out);
    // A tired tape machine: two slow waves and a little flutter bend the pitch by about five cents.
    this.wetIn = ctx.createDelay(0.05);
    this.wetIn.delayTime.value = 0.012;
    this.wobble(0.11, 0.0022);
    this.wobble(0.37, 0.0005);
    this.wobble(5.3, 0.00002);
    const tone = this.lowpass(3800);
    this.wetIn.connect(tone).connect(this.out);
    const room = ctx.createConvolver();
    room.buffer = m.makeRoom(ROOM_S);
    const back = m.gain(ROOM);
    tone.connect(room).connect(back).connect(this.out);

    this.dust = m.gain(1.1);
    this.dust.connect(this.dryIn);
    DUST_S.forEach((s, i) => {
      const pan = ctx.createStereoPanner();
      pan.pan.value = i === 0 ? -0.3 : 0.35;
      const loop = ctx.createBufferSource();
      loop.buffer = this.crackle(s);
      loop.loop = true;
      loop.connect(pan).connect(this.dust);
      loop.start();
      this.always.push(loop);
      this.fixed.push(pan);
    });
    this.fixed.push(this.out, this.dryIn, this.wetIn, tone, room, back, this.dust);

    this.farAt = m.now + 12 + m.rng() * 20;
    this.deck = this.start(kind, m.now + 0.12);
    this.tickedAt = m.now;
    this.tick();
  }

  /** The old music starts to fade now; the new one comes in on the next beat after delayS. */
  play(kind: Kind, delayS = 0): void {
    const { m, deck } = this;
    if (kind === deck.kind) return;
    const beatS = 60 / BPM[deck.kind];
    const soonest = m.now + delayS + 0.06;
    const at = deck.nextAt + Math.ceil((soonest - deck.nextAt) / beatS) * beatS;
    // Someone playing with the button must not pile up music.
    for (const d of this.leaving) this.fade(d, 0.3);
    this.fade(deck, FADE_S);
    this.leaving.push(deck);
    this.deck = this.start(kind, at);
    this.tick();
  }

  /** Call ten times per second, or as often as a hidden tab allows. */
  tick(): void {
    const { m, deck } = this;
    const now = m.now;
    // Later than all the music there was: go on from here, never catch up.
    if (deck.nextAt < now + 0.03) deck.nextAt = now + 0.25;
    const slow = now - this.tickedAt > 0.4;
    this.tickedAt = now;
    while (deck.nextAt < now + LEAST_S) this.write(deck);
    if (deck.nextAt < now + AHEAD_S) this.write(deck, slow ? undefined : NOTES_PER_TICK);
    this.tape.warm(slow ? 6 : 1);
    this.leaving = this.leaving.filter((d) => {
      if (d.goneAt + 0.1 > now) return true;
      this.drop(d);
      return false;
    });
    if (now >= this.farAt) {
      this.farAt = now + 45 + m.rng() * 75;
      this.farAway(now + 0.1);
    }
  }

  /** The music steps back under a bell and returns by itself. */
  duck(holdS: number): void {
    this.level(0.35, this.m.now, 0.09);
    this.level(1, this.m.now + holdS, 0.7);
  }

  /** Silent within half a second, whatever was written ahead. */
  close(): void {
    const now = this.m.now;
    this.out.gain.cancelScheduledValues(now);
    this.level(0, now, 0.1);
    const decks = [...this.leaving, this.deck];
    for (const d of decks) this.fade(d, 0.8);
    this.always[0]!.onended = () => {
      for (const d of decks) this.drop(d);
      for (const n of [...this.always, ...this.fixed]) n.disconnect();
    };
    for (const s of this.always) s.stop(now + 1);
  }

  private level(value: number, at: number, tauS: number): void {
    this.out.gain.setTargetAtTime(value * LEVEL, at, tauS);
  }

  private start(kind: Kind, at: number): Deck {
    const dry = this.m.gain(0);
    const wet = this.m.gain(0);
    dry.connect(this.dryIn);
    wet.connect(this.wetIn);
    // Not from zero: the first beat should be heard to begin.
    const ramp = { from: 0.45, to: 1, at, until: at + FADE_S };
    for (const g of [dry.gain, wet.gain]) {
      g.setValueAtTime(ramp.from, at);
      g.linearRampToValueAtTime(ramp.to, ramp.until);
    }
    return { kind, dry, wet, bars: [], print: null, nextAt: at, ramp, goneAt: Infinity };
  }

  /** Works on the next bar, and schedules it when it is finished. */
  private write(d: Deck, notes?: number): void {
    const { m } = this;
    const print = d.print ??= this.blank(this.composer.next(d.kind));
    if (!this.tape.print(print.job, notes)) return;
    d.print = null;
    d.bars = d.bars.filter((b) => b.at > m.now - 12);
    for (const [buffer, to] of [[print.wet, d.wet], [print.dry, d.dry]] as const) {
      // Calm bars have no drums and no bass.
      if (d.kind === 'calm' && to === d.dry) continue;
      const source = m.ctx.createBufferSource();
      source.buffer = buffer;
      source.start(d.nextAt);
      d.bars.push({ at: d.nextAt, source, free: m.voice([source], [], source, { to }) });
    }
    d.nextAt += print.job.bar.lengthS;
  }

  private blank(bar: Bar): Printing {
    const buffer = (): AudioBuffer => this.m.ctx.createBuffer(2, Math.ceil(printSeconds(bar) * TAPE_RATE), TAPE_RATE);
    const [dry, wet] = [buffer(), buffer()];
    const track = (b: AudioBuffer): Track => [b.getChannelData(0), b.getChannelData(1)];
    return { dry, wet, job: { bar, dry: track(dry), wet: track(wet), done: 0 } };
  }

  private fade(d: Deck, seconds: number): void {
    const now = this.m.now;
    const end = Math.min(d.goneAt, now + seconds);
    if (end <= now) return;
    const { from, to, at, until } = d.ramp;
    const value = from + (to - from) * Math.min(1, Math.max(0, (now - at) / (until - at)));
    for (const g of [d.dry.gain, d.wet.gain]) {
      g.cancelScheduledValues(now);
      g.setValueAtTime(value, now);
      g.linearRampToValueAtTime(0, end);
    }
    d.ramp = { from: value, to: 0, at: now, until: end };
    d.goneAt = end;
    for (const b of d.bars) {
      b.source.stop(end + 0.02);
      if (b.at >= end) b.free();
    }
  }

  private drop(d: Deck): void {
    for (const b of d.bars) b.free();
    d.dry.disconnect();
    d.wet.disconnect();
  }

  /** Once in a minute or two something small, far across the snow. */
  private farAway(t: number): void {
    const { m } = this;
    const pan = m.rng() < 0.5 ? -0.6 : 0.6;
    if (m.rng() < 0.6) {
      const hz = 1900 + m.rng() * 500;
      const calls = 2 + Math.floor(m.rng() * 2);
      for (let i = 0; i < calls; i++) {
        glide(m, 'far', { path: [hz * 1.12, hz, hz * 1.04], lengthS: 0.16, level: 0.009, partials: [1, 0.05], attackS: 0.03 },
          t + i * 0.27, { to: this.wetIn, pan, wet: 0 });
      }
    } else {
      for (let i = 0; i < 6; i++) musicBox(m, i % 2 === 0 ? 96 : 101, t + i * 0.21, 0.006, { to: this.wetIn, pan, wet: 0 });
    }
  }

  private lowpass(hz: number): BiquadFilterNode {
    const f = this.m.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = hz;
    f.Q.value = 0.2;
    return f;
  }

  private wobble(hz: number, depthS: number): void {
    const lfo = this.m.ctx.createOscillator();
    lfo.frequency.value = hz;
    const depth = this.m.gain(depthS);
    lfo.connect(depth).connect(this.wetIn.delayTime);
    lfo.start();
    this.always.push(lfo);
    this.fixed.push(depth);
  }

  /** Quiet surface noise with specks of dust. */
  private crackle(seconds: number): AudioBuffer {
    const { ctx, rng } = this.m;
    const d = new Float32Array(Math.floor(seconds * TAPE_RATE));
    let soft = 0;
    for (let i = 0; i < d.length; i++) {
      soft += (rng() * 2 - 1 - soft) * 0.3;
      d[i] = soft * 0.004;
    }
    let t = 0.05;
    while (t < seconds - 0.05) {
      const level = 0.012 + rng() ** 4 * 0.05;
      const w = (2 * Math.PI * (900 + rng() * 2300)) / TAPE_RATE;
      const decay = (0.0008 + rng() * 0.0015) * TAPE_RATE;
      const from = Math.floor(t * TAPE_RATE);
      for (let i = 0; i < decay * 6; i++) d[from + i]! += level * Math.min(1, i / 8) * Math.exp(-i / decay) * Math.sin(w * i);
      t += rng() < 0.3 ? 0.01 + rng() * 0.05 : 0.08 + rng() * 0.5;
    }
    const buffer = ctx.createBuffer(1, d.length, TAPE_RATE);
    buffer.copyToChannel(d, 0);
    return buffer;
  }
}

export function kindOf(s: StudyState): Kind {
  return s.running && s.phase !== 'ready' ? s.phase : 'calm';
}

/** Rings on the effects bus. Returns how long the music should wait underneath. */
export function ring(m: Mixer, bell: Bell): number {
  const t = m.now + 0.04;
  if (bell === 'focusDone') {
    // An F chord opening upwards.
    feltPiano(m, 53, t, 0.1, 3, { bus: 'sfx' });
    feltPiano(m, 60, t + 0.02, 0.085, 2.8, { bus: 'sfx' });
    [72, 77, 81, 84].forEach((n, i) => musicBox(m, n, t + 0.05 + i * 0.32, 0.175 - i * 0.013, { bus: 'sfx', pan: -0.15 + i * 0.1 }));
    return 2;
  }
  feltPiano(m, 60, t, 0.09, 1.4, { bus: 'sfx' });
  musicBox(m, 72, t, 0.12, { bus: 'sfx', pan: -0.1 });
  musicBox(m, 77, t + 0.32, 0.12, { bus: 'sfx', pan: 0.1 });
  return 1.1;
}
