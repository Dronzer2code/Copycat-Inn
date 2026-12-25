import { feltPiano, musicBox } from './instruments.ts';
import type { Mixer } from './mixer.ts';

export type Mode = 'evening' | 'night' | 'lightsOut' | 'morning';

interface Bar {
  /** Felt piano: a bass note and the chord above it (MIDI). */
  bass: number;
  chord: readonly number[];
  /** Music box: beat, note. Three beats to the bar. */
  tune: readonly (readonly [number, number])[];
}

// F major, 3/4. Four sections of four bars. The minor fourth in bar 14 is the sleepy one.
const SONG: readonly Bar[] = [
  { bass: 41, chord: [57, 60, 65], tune: [[0, 72], [1, 77], [2, 81]] }, // F
  { bass: 38, chord: [57, 60, 65], tune: [[0, 79], [2, 77]] }, // Dm7
  { bass: 46, chord: [57, 62, 65], tune: [[0, 74], [1, 77], [2, 81]] }, // Bbmaj7
  { bass: 36, chord: [55, 60, 64], tune: [[0, 79]] }, // C
  { bass: 45, chord: [57, 60, 65], tune: [[0, 84], [1, 81], [2, 77]] }, // F/A
  { bass: 38, chord: [57, 60, 65], tune: [[0, 81], [2, 79]] }, // Dm7
  { bass: 43, chord: [58, 62, 65], tune: [[0, 77], [1, 74], [2, 79]] }, // Gm7
  { bass: 36, chord: [58, 60, 64], tune: [[0, 77], [1, 76]] }, // C7, the tune leans on F and lets go
  { bass: 46, chord: [57, 62, 65], tune: [[0, 86], [2, 84]] }, // Bbmaj7
  { bass: 45, chord: [55, 60, 64], tune: [[0, 84], [1, 81]] }, // Am7
  { bass: 43, chord: [58, 62, 65], tune: [[0, 82], [2, 81]] }, // Gm7
  { bass: 41, chord: [57, 60, 65], tune: [[0, 81], [1, 79], [2, 77]] }, // F
  { bass: 46, chord: [58, 62, 65], tune: [[0, 74], [1, 77], [2, 82]] }, // Bb
  { bass: 46, chord: [55, 61, 65], tune: [[0, 79], [2, 77]] }, // Bbm6
  { bass: 36, chord: [58, 60, 64], tune: [[0, 76], [1, 79], [2, 72]] }, // C7
  { bass: 41, chord: [57, 60, 65], tune: [[0, 77]] }, // F
];

const TEMPO: Record<Mode, number> = { evening: 72, night: 68, lightsOut: 50, morning: 88 };

/**
 * The inn's lullaby, written a bar at a time just before it is heard.
 * calm runs from 0 (everyone up) to 1 (everyone asleep): fewer notes, lower, slower, darker.
 */
export class Lullaby {
  private readonly m: Mixer;
  private mode: Mode = 'evening';
  private bar = 0;
  private pass = 0;
  private nextBarAt = -1;
  private pan = 0.12;

  constructor(m: Mixer) { this.m = m; }

  setMode(mode: Mode): void {
    if (mode === this.mode) return;
    const fresh = mode === 'morning' || this.mode === 'morning';
    this.mode = mode;
    if (fresh) {
      this.bar = 0;
      this.pass = 0;
      if (this.nextBarAt >= 0) this.nextBarAt = Math.max(this.nextBarAt, this.m.now + 0.9);
    }
  }

  /** Call often. Keeps a quarter of a second of music ready. */
  update(calm: number): void {
    const now = this.m.now;
    // First bar, or the tab was asleep: start again gently instead of rushing to catch up.
    if (this.nextBarAt < now) this.nextBarAt = now + 0.15;
    if (this.nextBarAt > now + 0.25) return;
    const quiet = this.mode === 'lightsOut' ? 1 : this.mode === 'night' ? calm : 0;
    const beatS = 60 / (TEMPO[this.mode] * (1 - 0.14 * quiet));
    this.play(this.nextBarAt, beatS, quiet);
    this.nextBarAt += beatS * 3;
    this.bar++;
    if (this.bar === SONG.length) { this.bar = 0; this.pass++; }
  }

  private play(t: number, beatS: number, quiet: number): void {
    const { m, mode } = this;
    const b = SONG[this.bar]!;
    const morning = mode === 'morning';
    const late = (): number => (m.rng() - 0.5) * 0.018 + 0.01;
    const level = (morning ? 1.05 : 1) - 0.3 * quiet;
    const long = beatS * 3;

    // Mostly the octave above: laptop speakers cannot play the low string, and headphones need little of it.
    feltPiano(m, b.bass, t + late(), 0.06 * level, long * 1.2);
    feltPiano(m, b.bass + 12, t + late(), 0.085 * level, long * 1.1);
    if (morning) {
      // A slow waltz: low, then two light chords.
      for (const beat of [1, 2]) {
        for (const n of b.chord) feltPiano(m, n, t + beat * beatS + late(), 0.055 * level, beatS * 1.3, { optional: true });
      }
    } else if (quiet > 0.75) {
      // Almost asleep: one soft chord, and only in every other bar.
      if (this.bar % 2 === 0) b.chord.forEach((n, i) => feltPiano(m, n, t + 0.09 * (i + 1), 0.075 * level, long * 1.5));
    } else {
      const order = this.pass % 2 === 0 ? [0, 1, 2, 1] : [0, 2, 1, 2];
      const beats = [0.5, 1, 1.5, 2.5];
      order.forEach((k, i) => {
        if (i > 0 && m.rng() < quiet * 0.8) return;
        feltPiano(m, b.chord[k]!, t + beats[i]! * beatS + late(), (0.085 - i * 0.006) * level, beatS * 2.2, { optional: i > 1 });
      });
    }
    this.sing(b, t, beatS, quiet, level, late);
  }

  private sing(b: Bar, t: number, beatS: number, quiet: number, level: number, late: () => number): void {
    const { m } = this;
    const morning = this.mode === 'morning';
    // Every third time round the music box rests for half the song and lets the piano think.
    if (!morning && this.pass % 3 === 2 && this.bar < 8) return;
    if (this.mode === 'lightsOut' && this.bar % 4 !== 0) return;
    const drop = quiet > 0.55 ? -12 : 0;
    this.pan = -this.pan;
    b.tune.forEach(([beat, note], i) => {
      if (i > 0 && m.rng() < quiet * 0.65) return;
      const at = t + beat * beatS + late();
      const loud = (i === 0 ? 0.16 : 0.13) * level * (0.92 + m.rng() * 0.16);
      musicBox(m, note + drop, at, loud, { pan: this.pan });
      if (morning && i === 0) musicBox(m, note + 12, at + beatS * 0.5, loud * 0.3, { pan: -this.pan, optional: true });
      // Now and then a small turn on the way to the next note.
      const next = b.tune[i + 1];
      if (next && next[0] - beat >= 1 && quiet < 0.5 && this.pass > 0 && m.rng() < 0.3) {
        musicBox(m, stepTowards(note, next[1]) + drop, at + (next[0] - beat - 0.5) * beatS, loud * 0.55, { pan: this.pan, optional: true });
      }
    });
    // An echo from another shelf when a phrase ends.
    if (this.bar % 4 === 3 && quiet < 0.8) {
      const echo = b.chord.map((n) => n + 24);
      echo.forEach((n, i) => {
        if (m.rng() < 0.75) musicBox(m, n + drop, t + (1.5 + i * 0.5) * beatS + late(), 0.035 * level, { pan: 0.35, optional: true });
      });
    }
  }
}

const F_MAJOR = new Set([5, 7, 9, 10, 0, 2, 4]);

/** The scale note just beside `from`, on the side of `to`. */
function stepTowards(from: number, to: number): number {
  const d = to >= from ? 1 : -1;
  let n = from + d;
  while (!F_MAJOR.has(((n % 12) + 12) % 12)) n += d;
  return n;
}
