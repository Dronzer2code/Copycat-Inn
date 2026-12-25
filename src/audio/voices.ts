import type { GuestId } from '../shared/contracts.ts';
import { glide, puff } from './instruments.ts';
import type { Mixer, NoteOptions } from './mixer.ts';

export type Mood = 'hello' | 'happy' | 'sleepy' | 'stir' | 'giggle';

const SQUEAK = [1, 0.1, 0.04];
const HUM = [1, 0.7, 0.45, 0.3, 0.18, 0.1, 0.05];
const HOOT = [1, 0.06, 0.09];
const HEE = [1, 0.5, 0.22, 0.12, 0.05];
const YIP = [1, 0.75, 0.5, 0.25, 0.14, 0.06];

/** Returns how long the sound lasts, so that sounds can be placed one after another. */
export function speak(m: Mixer, id: GuestId, mood: Mood, t: number, pan = 0, level = 1): number {
  if (mood === 'giggle') return giggle(m, id, t, pan, level);
  // Nobody ever says the same thing in quite the same way.
  const k = 1 + (m.rng() - 0.5) * 0.07;
  const o: NoteOptions = { pan };
  if (id === 'pip') {
    const say = (at: number, path: number[], lengthS: number, v: number): void =>
      glide(m, 'pip', { path: path.map((f) => f * k), lengthS, level: v * level, partials: SQUEAK }, t + at, o);
    if (mood === 'hello') { say(0, [1250, 1700, 1500], 0.1, 0.13); say(0.15, [1450, 2050, 1800], 0.13, 0.13); return 0.35; }
    if (mood === 'happy') { say(0, [1400, 2100], 0.09, 0.1); say(0.11, [1700, 2350, 2200], 0.13, 0.1); return 0.3; }
    if (mood === 'sleepy') { say(0, [1300, 1500, 900], 0.55, 0.075); return 0.6; }
    say(0, [1100, 1900], 0.08, 0.12);
    return 0.12;
  }
  if (id === 'bramble') {
    const say = (at: number, path: number[], lengthS: number, v: number): void =>
      glide(m, 'bramble', {
        path: path.map((f) => f * k), lengthS, level: v * level, partials: HUM, attackS: 0.07,
        vibratoHz: 5, vibratoCents: 12, lowpass: 620,
      }, t + at, o);
    if (mood === 'hello') { say(0, [104, 130, 117], 0.45, 0.26); return 0.6; }
    if (mood === 'happy') { say(0, [117, 147], 0.22, 0.22); say(0.26, [147, 175, 165], 0.36, 0.22); return 0.7; }
    if (mood === 'sleepy') { say(0, [130, 140, 98, 82], 1.2, 0.22); return 1.3; }
    say(0, [92, 150, 120], 0.3, 0.26);
    return 0.4;
  }
  if (id === 'olive') {
    const say = (at: number, hz: number, lengthS: number, v: number): void => {
      glide(m, 'olive', { path: [hz * 0.94 * k, hz * k, hz * 0.9 * k], lengthS, level: v * level, partials: HOOT, attackS: 0.05 }, t + at, o);
      puff(m, { from: hz * 1.6, q: 1.6, lengthS, level: v * 0.22 * level, attackS: 0.05 }, t + at, { ...o, optional: true });
    };
    if (mood === 'hello') { say(0, 392, 0.2, 0.17); say(0.28, 349, 0.42, 0.17); return 0.75; }
    if (mood === 'happy') { say(0, 392, 0.14, 0.14); say(0.19, 440, 0.26, 0.14); return 0.5; }
    if (mood === 'sleepy') { say(0, 311, 0.9, 0.12); return 1; }
    say(0, 466, 0.18, 0.16);
    return 0.25;
  }
  if (id === 'tofu') {
    const say = (at: number, path: number[], lengthS: number, v: number): void =>
      glide(m, 'tofu', { path: path.map((f) => f * k), lengthS, level: v * level, partials: HEE, lowpass: 3200 }, t + at, o);
    if (mood === 'hello') { say(0, [700, 980], 0.1, 0.11); say(0.14, [820, 1180, 1040], 0.14, 0.11); return 0.35; }
    if (mood === 'happy') { say(0, [880, 1240, 1100], 0.16, 0.1); return 0.22; }
    if (mood === 'sleepy') { say(0, [820, 900, 520], 0.7, 0.075); return 0.75; }
    say(0, [760, 1150], 0.1, 0.11);
    return 0.15;
  }
  const say = (at: number, path: number[], lengthS: number, v: number): void =>
    glide(m, 'mochi', { path: path.map((f) => f * k), lengthS, level: v * level, partials: YIP, lowpass: 2300 }, t + at, o);
  if (mood === 'hello') { say(0, [480, 860, 620], 0.12, 0.12); say(0.18, [560, 1020, 700], 0.15, 0.12); return 0.4; }
  if (mood === 'happy') { say(0, [560, 1050, 900], 0.13, 0.12); return 0.2; }
  if (mood === 'sleepy') { say(0, [560, 640, 330], 0.75, 0.085); return 0.8; }
  say(0, [420, 900], 0.1, 0.12);
  return 0.15;
}

const LAUGH: Record<GuestId, { hz: number; everyS: number; partials: number[]; key: string; level: number; lowpass: number }> = {
  pip: { hz: 1450, everyS: 0.095, partials: SQUEAK, key: 'pip', level: 0.085, lowpass: 5000 },
  bramble: { hz: 165, everyS: 0.2, partials: HUM, key: 'bramble', level: 0.24, lowpass: 750 },
  olive: { hz: 470, everyS: 0.15, partials: HOOT, key: 'olive', level: 0.14, lowpass: 2500 },
  tofu: { hz: 860, everyS: 0.115, partials: HEE, key: 'tofu', level: 0.11, lowpass: 3200 },
  mochi: { hz: 620, everyS: 0.12, partials: YIP, key: 'mochi', level: 0.1, lowpass: 2300 },
};

/** "Hee-hee-hee": starts high, tumbles down and runs out of breath. */
function giggle(m: Mixer, id: GuestId, t: number, pan: number, level: number): number {
  const v = LAUGH[id];
  const count = 5 + Math.floor(m.rng() * 3);
  let at = 0;
  for (let i = 0; i < count; i++) {
    const fall = 1.12 - (0.34 * i) / count + (m.rng() - 0.5) * 0.06;
    const hz = v.hz * fall;
    glide(m, v.key, {
      path: [hz * 1.16, hz, hz * 0.84], lengthS: v.everyS * 0.72, partials: v.partials, lowpass: v.lowpass,
      level: v.level * level * (1 - (0.5 * i) / count),
    }, t + at, { pan, optional: i > 3 });
    at += v.everyS * (1 + (0.35 * i) / count);
  }
  return at;
}
