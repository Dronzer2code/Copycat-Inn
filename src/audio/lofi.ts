/**
 * The lofi band for Snow Day: a composer that never runs out, and a tape that prints one bar at a time.
 * Plain arithmetic without Web Audio. A printed bar is two sounds to play, not sixty, so a hidden tab
 * can hold many seconds of music ready.
 */

/** calm: the timer is being set or is paused. */
export type Kind = 'focus' | 'break' | 'calm';
export type Part = 'rhodes' | 'felt' | 'pad' | 'bass' | 'box' | 'kalimba' | 'kick' | 'brush' | 'rim' | 'hat' | 'open';

export interface Note {
  part: Part;
  /** Seconds after the start of the bar. */
  at: number;
  /** MIDI note. For drums: which of the slightly different hits. */
  note: number;
  level: number;
  lengthS: number;
  pan: number;
}

export interface Bar { kind: Kind; lengthS: number; chord: ChordName; notes: Note[] }

export const BPM: Record<Kind, number> = { focus: 72, break: 76, calm: 72 };
/** Where the second eighth of a beat falls. 0.5 is straight, 0.67 is a full shuffle. */
const SWING: Record<Kind, number> = { focus: 0.56, break: 0.59, calm: 0.5 };

export type ChordName = keyof typeof CHORDS;
/** Root, and the four notes the right hand plays: no root there, the bass has it. In F, like the lullaby. */
const CHORDS = {
  F: { root: 5, hand: [9, 0, 4, 7] }, // Fmaj9
  F6: { root: 5, hand: [9, 0, 2, 7] },
  Dm: { root: 2, hand: [5, 9, 0, 4] }, // Dm9
  Gm: { root: 7, hand: [10, 2, 5, 9] }, // Gm9
  C: { root: 0, hand: [4, 10, 2, 9] }, // C13
  Cs: { root: 0, hand: [5, 7, 10, 2] }, // C9sus
  Am: { root: 9, hand: [0, 4, 7, 9] }, // Am7
  Bb: { root: 10, hand: [2, 5, 9, 0] }, // Bbmaj9
  Bbm: { root: 10, hand: [1, 5, 7, 0] }, // the lullaby's sleepy minor fourth
  G: { root: 7, hand: [11, 5, 9, 4] }, // G13
  D7: { root: 2, hand: [6, 9, 0, 4] }, // D9
} satisfies Record<string, { root: number; hand: readonly number[] }>;

/** Eight bars each. The first eight are bright enough for a break, all but the first two suit studying. */
const PROGRESSIONS: readonly (readonly ChordName[])[] = [
  ['F', 'Am', 'Bb', 'Cs', 'F', 'Am', 'Bb', 'C'],
  ['Bb', 'C', 'Am', 'Dm', 'Bb', 'C', 'F', 'F6'],
  ['F', 'Dm', 'Gm', 'C', 'Am', 'Dm', 'Gm', 'Cs'],
  ['Bb', 'Am', 'Gm', 'F', 'Bb', 'Am', 'Gm', 'Cs'],
  ['Gm', 'C', 'F', 'Dm', 'Gm', 'C', 'Am', 'D7'],
  ['F', 'D7', 'Gm', 'C', 'F', 'Dm', 'Bb', 'Cs'],
  ['Bb', 'F', 'Gm', 'Dm', 'Bb', 'Am', 'Gm', 'C'],
  ['Dm', 'G', 'Bb', 'F', 'Dm', 'G', 'Gm', 'C'],
  ['Gm', 'Am', 'Bb', 'Bb', 'Gm', 'Am', 'Dm', 'Cs'],
  ['Bb', 'Bbm', 'F', 'Dm', 'Gm', 'Bbm', 'F', 'F6'],
  ['Dm', 'Am', 'Bb', 'F', 'Gm', 'Dm', 'Bb', 'Cs'],
  ['F', 'F6', 'Bb', 'Bbm', 'Am', 'D7', 'Gm', 'Cs'],
];
/** A progression rests for this many sections (about half a minute each) before it may return. */
const REST = 6;

/** Fragments of the inn's lullaby. */
const MOTIFS: readonly (readonly number[])[] = [
  [72, 77, 81], [79, 77], [74, 77, 81], [84, 81, 77], [81, 79], [77, 74, 79], [77, 76], [86, 84], [84, 81],
  [82, 81], [81, 79, 77], [74, 77, 82], [76, 79, 72], [79, 76], [72, 74],
];
const MOTIF_BEATS: Record<number, readonly (readonly number[])[]> = {
  2: [[0, 1.5], [1, 2.5], [2, 3], [0.5, 2]],
  3: [[0, 1, 2], [0.5, 1.5, 2], [1, 1.5, 2.5], [0, 0.5, 1.5], [1, 2, 3]],
};

/** Right hand: [beat, length in beats]. */
const COMPS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 3.7]],
  [[0, 1.4], [1.5, 2.3]],
  [[0, 2.3], [2.5, 1.4]],
  [[0, 0.9], [1.5, 0.9], [3, 0.9]],
  [[0, 1.3], [2, 1.8]],
  [[0.5, 1.8], [2.5, 1.4]],
];
const BASS: readonly (readonly (readonly [number, number, 'root' | 'fifth' | 'low'])[])[] = [
  [[0, 3.6, 'root']],
  [[0, 2.2, 'root'], [2.5, 1.3, 'root']],
  [[0, 1.4, 'root'], [2.5, 1.3, 'fifth']],
  [[0, 1.3, 'root'], [1.5, 1.8, 'root'], [3.5, 0.45, 'low']],
];
const KICKS: readonly (readonly number[])[] = [[0, 2.5], [0, 2], [0, 1.5, 2.5], [0, 2.5, 3.5], [0]];

/** Beat to seconds, with swing and a hand that is never quite exact. */
type Clock = (beat: number, looseS?: number) => number;

interface Section {
  progression: readonly ChordName[];
  keys: 'rhodes' | 'felt';
  lead: 'box' | 'kalimba';
  comps: readonly [number, number];
  bass: number;
  kick: number;
  snare: 'brush' | 'rim';
  halfTime: boolean;
  /** bare: no drums for the first half. soft: kick and hats only. */
  drums: 'full' | 'soft' | 'bare';
  /** How the eighth bar turns the corner. */
  turn: 'fill' | 'stop' | 'plain';
  /** Which bars the music box plays in. */
  sings: ReadonlySet<number>;
}

export class Composer {
  private readonly rng: () => number;
  private section: Section | null = null;
  private kind: Kind = 'calm';
  private bar = 0;
  private readonly recent: number[] = [];
  private lastDrums: Section['drums'] = 'full';
  private lastMotif = -1;
  /** Middle of the last chord, so that the next one stays close to it. */
  private centre = 63;

  constructor(rng: () => number) { this.rng = rng; }

  next(kind: Kind): Bar {
    // Calm chords stay twice as long.
    const over = this.bar >= (kind === 'calm' ? 16 : 8);
    if (!this.section || kind !== this.kind || over) {
      this.section = this.plan(kind, !this.section || kind !== this.kind);
      this.bar = 0;
    }
    this.kind = kind;
    return this.write(this.section, this.bar++, kind);
  }

  private pick<T>(list: readonly T[]): T { return list[Math.floor(this.rng() * list.length)]!; }
  private chance(p: number): boolean { return this.rng() < p; }

  private plan(kind: Kind, first: boolean): Section {
    const lively = kind === 'break';
    const pool = PROGRESSIONS.map((_, i) => i).filter((i) => (lively ? i < 8 : i > 1) && !this.recent.includes(i));
    const index = this.pick(pool);
    this.recent.push(index);
    if (this.recent.length > REST) this.recent.shift();

    const roll = this.rng();
    let drums: Section['drums'] = roll < (lively ? 0.75 : 0.5) ? 'full' : roll < (lively ? 0.9 : 0.75) ? 'soft' : 'bare';
    // After pressing start the drums come in at once, and they never rest twice in a row.
    if (first || (drums === 'bare' && this.lastDrums === 'bare')) drums = 'full';
    this.lastDrums = drums;
    const sings = new Set<number>();
    for (const phrase of [0, 4]) {
      if (!this.chance(lively ? 0.9 : 0.45)) continue;
      const from = phrase + (this.chance(0.5) ? 0 : 1);
      sings.add(from);
      if (this.chance(lively ? 0.85 : 0.4)) sings.add(from + 2);
    }
    const any = (list: readonly unknown[]): number => Math.floor(this.rng() * list.length);
    return {
      progression: PROGRESSIONS[index]!,
      keys: this.chance(0.65) ? 'rhodes' : 'felt',
      lead: this.chance(0.5) ? 'box' : 'kalimba',
      comps: [any(COMPS), any(COMPS)],
      bass: any(BASS),
      kick: any(KICKS),
      snare: this.chance(0.55) ? 'brush' : 'rim',
      halfTime: !lively && this.chance(0.25),
      drums,
      turn: this.chance(0.45) ? 'fill' : this.chance(0.5) ? 'stop' : 'plain',
      sings,
    };
  }

  private write(s: Section, bar: number, kind: Kind): Bar {
    const beatS = 60 / BPM[kind];
    const name = s.progression[kind === 'calm' ? bar >> 1 : bar]!;
    const notes: Note[] = [];
    const swing = SWING[kind];
    const time: Clock = (beat, looseS = 0.006) => {
      const whole = Math.floor(beat);
      const part = beat - whole;
      const swung = part <= 0.5 ? part * 2 * swing : swing + (part - 0.5) * 2 * (1 - swing);
      return (whole + swung) * beatS + this.rng() * looseS;
    };
    const chord = this.voicing(name);
    chord.forEach((note, i) => notes.push({
      part: 'pad', at: 0, note, level: kind === 'calm' ? 0.046 : 0.026, lengthS: beatS * 4, pan: i % 2 === 0 ? -0.5 : 0.5,
    }));
    if (kind !== 'calm') {
      this.comp(s, bar, chord, notes, time, beatS);
      this.low(s, bar, name, notes, time, beatS);
      this.drum(s, bar, kind, notes, time);
      if (s.sings.has(bar)) this.sing(s, name, kind, notes, time, beatS);
    }
    return { kind, lengthS: beatS * 4, chord: name, notes };
  }

  /** The inversion nearest to the previous chord, or now and then the second or third nearest. */
  private voicing(name: ChordName): number[] {
    const hand: readonly number[] = CHORDS[name].hand;
    const options: number[][] = [];
    for (let low = 53; low <= 65; low++) {
      if (!hand.includes(low % 12)) continue;
      const notes = [low];
      while (notes.length < 4) {
        let n = notes.at(-1)! + 1;
        while (!hand.includes(n % 12)) n++;
        notes.push(n);
      }
      // Open position: the second lowest note moves up, which sounds wider and less like an exercise.
      options.push(notes, [notes[0]!, notes[2]!, notes[3]!, notes[1]! + 12]);
    }
    const middle = (c: readonly number[]): number => c.reduce((a, b) => a + b, 0) / c.length;
    const goal = this.centre + (63 - this.centre) * 0.4;
    const ranked = options.filter((c) => c[3]! <= 77).sort((a, b) => Math.abs(middle(a) - goal) - Math.abs(middle(b) - goal));
    const chosen = ranked[this.chance(0.65) ? 0 : this.chance(0.6) ? 1 : 2]!;
    this.centre = middle(chosen);
    return chosen;
  }

  private comp(s: Section, bar: number, chord: readonly number[], notes: Note[], time: Clock, beatS: number): void {
    const { rng } = this;
    const push = (i: number, at: number, level: number, beats: number): void => {
      notes.push({ part: s.keys, at, note: chord[i]!, level: level * (0.88 + rng() * 0.24), lengthS: beats * beatS, pan: (i - 1.5) * 0.16 });
    };
    if (this.chance(0.16)) {
      // One bar of broken chord.
      chord.forEach((_, i) => push(i, time(i * 0.5, 0.012), 0.075, 3.6 - i * 0.5));
      if (this.chance(0.5)) push(1, time(2.5, 0.012), 0.05, 1.3);
      return;
    }
    const pattern = this.chance(0.22) ? this.pick(COMPS) : COMPS[s.comps[bar % 2]!]!;
    pattern.forEach(([beat, length], hit) => {
      const at = time(beat, 0.01);
      const spread = 0.006 + rng() * 0.016;
      // Later hits often leave a note out.
      const skip = hit > 0 && this.chance(0.55) ? Math.floor(rng() * 4) : -1;
      chord.forEach((_, i) => { if (i !== skip) push(i, at + i * spread, hit === 0 ? 0.072 : 0.056, length); });
    });
  }

  private low(s: Section, bar: number, name: ChordName, notes: Note[], time: Clock, beatS: number): void {
    const root = 29 + ((CHORDS[name].root + 7) % 12); // F1 to E2
    const high = root > 34;
    const pattern = BASS[this.chance(0.2) ? 0 : s.bass]!;
    const thin = s.drums === 'bare' && bar < 4;
    pattern.forEach(([beat, length, what], i) => {
      if (thin && i > 0) return;
      const step = what === 'root' ? 0 : what === 'fifth' ? (high ? -5 : 7) : high ? -5 : 12;
      notes.push({ part: 'bass', at: time(beat), note: root + step, level: i === 0 ? 0.145 : 0.11, lengthS: length * beatS, pan: 0 });
    });
  }

  private drum(s: Section, bar: number, kind: Kind, notes: Note[], time: Clock): void {
    const { rng } = this;
    if (s.drums === 'bare' && bar < 4) return;
    const last = bar === 7;
    const end = last && s.turn === 'stop' ? 2 : 4;
    const hit = (part: Part, beat: number, level: number, pan = 0, lateS = 0): void => {
      if (beat >= end) return;
      notes.push({ part, at: time(beat, 0.005) + lateS, note: Math.floor(rng() * 4), level: level * (0.85 + rng() * 0.3), lengthS: 1, pan });
    };
    const kicks = this.chance(0.15) ? this.pick(KICKS) : KICKS[s.kick]!;
    kicks.forEach((b, i) => hit('kick', b, i === 0 ? 0.24 : 0.18));
    if (s.drums !== 'soft') {
      // The back beat leans back a little.
      for (const b of s.halfTime ? [2] : [1, 3]) hit(s.snare, b, s.snare === 'brush' ? 0.2 : 0.13, 0.08, 0.012);
      if (this.chance(0.18)) hit(s.snare, 3.75, 0.06, 0.08);
    }
    const lively = kind === 'break';
    for (let b = 0; b < 4; b += 0.5) {
      const off = b % 1 !== 0;
      if (this.chance(off ? 0.1 : lively ? 0.08 : 0.2)) continue;
      hit('hat', b, (off ? 0.115 : 0.08) * (lively ? 1.3 : 1), -0.22);
    }
    if (lively && this.chance(0.4)) hit('hat', 1.75, 0.055, -0.22);
    if (this.chance(lively ? 0.25 : 0.12)) hit('open', 3.5, 0.06, -0.22);
    if (last && s.turn === 'fill') {
      [2.5, 3, 3.5, 3.75].forEach((b, i) => { if (this.chance(0.75)) hit(i % 2 === 0 ? 'rim' : 'brush', b, 0.085 + i * 0.012, -0.15 + i * 0.1); });
    }
  }

  private sing(s: Section, name: ChordName, kind: Kind, notes: Note[], time: Clock, beatS: number): void {
    const { rng } = this;
    const { root } = CHORDS[name];
    const hand: readonly number[] = CHORDS[name].hand;
    // A note may be in the chord, or at least a whole step away from everything in it.
    const fits = (n: number): boolean => hand.includes(n % 12) || (!hand.includes((n + 1) % 12) && !hand.includes((n + 11) % 12));
    const rests = (n: number): boolean => hand.includes(n % 12) || n % 12 === root;
    const usable = MOTIFS.map((_, i) => i).filter((i) => i !== this.lastMotif && MOTIFS[i]!.every(fits) && rests(MOTIFS[i]!.at(-1)!));
    if (usable.length === 0) return;
    this.lastMotif = this.pick(usable);
    const motif = MOTIFS[this.lastMotif]!;
    const beats = this.pick(MOTIF_BEATS[motif.length]!);
    const pan = rng() * 0.5 - 0.25;
    const level = (kind === 'break' ? 0.07 : 0.05) * (0.9 + rng() * 0.2);
    motif.forEach((note, i) => {
      const at = time(beats[i]!, 0.014);
      const loud = level * (i === 0 ? 1 : 0.85);
      notes.push({ part: s.lead, at, note, level: loud, lengthS: 3, pan });
      if (kind === 'break' && i === motif.length - 1 && this.chance(0.5)) {
        notes.push({ part: s.lead, at: at + beatS * 0.75, note, level: loud * 0.3, lengthS: 3, pan: -pan });
      }
    });
  }
}

// ---------- the tape ----------

/** Enough for music that passes a 4 kHz low-pass, at half the work. */
export const TAPE_RATE = 24000;
/** Notes ring this long into the next bar. */
const TAIL_S = 2.4;

const RELEASE_S: Partial<Record<Part, number>> = { rhodes: 0.22, felt: 0.25, pad: 1.8, bass: 0.09 };
const DRY: ReadonlySet<Part> = new Set<Part>(['bass', 'kick', 'brush', 'rim', 'hat', 'open']);

type Samples = Float32Array<ArrayBuffer>;
/** Left and right, all zeros at first, printSeconds() long. */
export type Track = readonly [Samples, Samples];
export const printSeconds = (bar: Bar): number => bar.lengthS + TAIL_S;

/** A bar on its way to tape. */
export interface Job {
  bar: Bar;
  /** Drums and bass. */
  dry: Track;
  /** Everything that belongs in the room: keys, pad, music box. */
  wet: Track;
  done: number;
}

/** Makes every needed note once, then mixes bars from them. */
export class Tape {
  private readonly rng: () => number;
  private readonly sounds = new Map<string, Samples>();
  /** What a band is sure to need, as [part, note]. */
  private readonly shelf: [Part, number][] = [];

  constructor(rng: () => number) {
    this.rng = rng;
    const stock = (part: Part, from: number, to: number): void => { for (let n = from; n <= to; n++) this.shelf.push([part, n]); };
    for (const part of ['kick', 'brush', 'rim', 'hat'] as const) stock(part, 0, 3);
    stock('bass', 29, 41);
    stock('rhodes', 53, 77);
    stock('felt', 53, 77);
  }

  /** Makes a few sounds in advance, so that pressing start does not cost a frame. */
  warm(count = 4): void {
    for (const [part, note] of this.shelf.splice(0, count)) this.sound(part, note);
  }

  /** Mixes the next few notes of a bar. Returns true once the bar is finished. */
  print(job: Job, count = Infinity): boolean {
    const { notes } = job.bar;
    const until = Math.min(notes.length, job.done + count);
    for (; job.done < until; job.done++) {
      const n = notes[job.done]!;
      this.add(DRY.has(n.part) ? job.dry : job.wet, n);
    }
    if (job.done < notes.length) return false;
    // Whatever still rings at the end of the tape leaves quietly.
    const fade = Math.floor(0.3 * TAPE_RATE);
    for (const d of [...job.dry, ...job.wet]) for (let i = 0; i < fade; i++) d[d.length - 1 - i]! *= i / fade;
    return true;
  }

  private add([left, right]: Track, n: Note): void {
    const sound = this.sound(n.part, n.note);
    const from = Math.round(n.at * TAPE_RATE);
    const hold = Math.floor(n.lengthS * TAPE_RATE);
    const release = Math.floor((RELEASE_S[n.part] ?? 0.05) * TAPE_RATE);
    const count = Math.min(sound.length, hold + release, left.length - from);
    const angle = (n.pan + 1) * (Math.PI / 4);
    const l = n.level * Math.cos(angle) * Math.SQRT2;
    const r = n.level * Math.sin(angle) * Math.SQRT2;
    for (let i = 0; i < count; i++) {
      let v = sound[i]!;
      if (i > hold) { const k = 1 - (i - hold) / release; v *= k * k * (3 - 2 * k); }
      left[from + i]! += v * l;
      right[from + i]! += v * r;
    }
  }

  private sound(part: Part, note: number): Samples {
    const key = `${part}${note}`;
    let sound = this.sounds.get(key);
    if (!sound) this.sounds.set(key, sound = this.make(part, note));
    return sound;
  }

  private make(part: Part, note: number): Samples {
    const hz = 440 * 2 ** ((note - 69) / 12);
    /** Higher notes die sooner. */
    const k = Math.sqrt(262 / hz);
    switch (part) {
      // Two tines a hair apart, a soft body and a short bright touch.
      case 'rhodes': return tones(3.4, hz, 0.007, [[1, 0.75, 1.5 * k], [1.0016, 0.3, 1.7 * k], [2, 0.2, 0.8 * k], [3, 0.07, 0.45 * k], [5.03, 0.05, 0.09]]);
      case 'felt': return tones(3.4, hz, 0.014, [[0.9987, 0.5, 0.95 * k], [1.0013, 0.5, 1.1 * k], [2, 0.3, 0.6 * k], [3, 0.1, 0.35 * k], [4.01, 0.05, 0.22 * k]]);
      case 'pad': return tones(5.4, hz, 1.1, [[0.9985, 0.5, 60], [1.0017, 0.5, 60], [2.001, 0.16, 60], [2.996, 0.06, 60]]);
      // The overtones let laptop speakers hint at the note they cannot play.
      case 'bass': return tones(3.4, hz, 0.012, [[1, 0.85, 1.4], [2, 0.26, 0.9], [3, 0.07, 0.4]]);
      case 'box': return tones(2.6, hz, 0.004, [[1, 0.95, 0.75], [2.001, 0.1, 0.4], [3.01, 0.04, 0.2], [5.4, 0.05, 0.05]]);
      case 'kalimba': return tones(1.8, hz, 0.004, [[1, 0.95, 0.42], [2.003, 0.12, 0.18], [5.7, 0.07, 0.035]]);
      case 'kick': return kick(46 + note, 0.105);
      case 'rim': {
        const wood = tones(0.12, 790 + note * 12, 0.0015, [[1, 0.7, 0.014], [2.09, 0.35, 0.008]]);
        const air = this.hiss(0.12, 0.0015, 0.01, 0.35, 0.8);
        return wood.map((v, i) => v + air[i]! * 0.3);
      }
      case 'brush': return this.hiss(0.5, 0.009, 0.075, 0.18, 0.62);
      case 'hat': return this.hiss(0.16, 0.002, 0.02, 0.55, 0.9);
      case 'open': return this.hiss(0.5, 0.004, 0.085, 0.55, 0.9);
    }
  }

  /** Noise between two one-pole filters: low is how much bottom is taken away, high how much top is kept. */
  private hiss(seconds: number, attackS: number, decayS: number, low: number, high: number): Samples {
    const d = new Float32Array(Math.floor(seconds * TAPE_RATE));
    let a = 0;
    let b = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / TAPE_RATE;
      a += (this.rng() * 2 - 1 - a) * high;
      b += (a - b) * low;
      d[i] = (a - b) * Math.min(1, t / attackS) * Math.exp(-t / decayS) * (1 - i / d.length);
    }
    return d;
  }
}

/** A sum of fading sines, [ratio, level, seconds to fall to a third]. Rotation instead of Math.sin keeps it quick. */
function tones(seconds: number, hz: number, attackS: number, partials: readonly (readonly [number, number, number])[]): Samples {
  // Float64 for the recurrence, so that five seconds stay in tune.
  const sum = new Float64Array(Math.floor(seconds * TAPE_RATE));
  for (const [ratio, level, decayS] of partials) {
    const w = (2 * Math.PI * hz * ratio) / TAPE_RATE;
    if (w > 2.4) continue;
    const fall = Math.exp(-1 / (decayS * TAPE_RATE));
    const cos = Math.cos(w) * fall;
    const sin = Math.sin(w) * fall;
    let x = level;
    let y = 0;
    for (let i = 0; i < sum.length; i++) {
      sum[i]! += y;
      const nx = x * cos - y * sin;
      y = x * sin + y * cos;
      x = nx;
    }
  }
  const attack = Math.floor(attackS * TAPE_RATE);
  for (let i = 0; i < attack; i++) sum[i]! *= 0.5 - 0.5 * Math.cos((Math.PI * i) / attack);
  const fade = Math.min(sum.length, Math.floor(0.05 * TAPE_RATE));
  for (let i = 0; i < fade; i++) sum[sum.length - 1 - i]! *= i / fade;
  return Float32Array.from(sum);
}

function kick(hz: number, decayS: number): Samples {
  const d = new Float32Array(Math.floor(0.6 * TAPE_RATE));
  let phase = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / TAPE_RATE;
    phase += (2 * Math.PI * (hz + 62 * Math.exp(-t / 0.03))) / TAPE_RATE;
    d[i] = Math.sin(phase) * Math.min(1, t / 0.006) * Math.exp(-t / decayS) * (1 - i / d.length);
  }
  return d;
}
