import { type Mixer, type NoteOptions, midi, shape } from './mixer.ts';

/** A plucked steel tine: nearly pure, with a short bright tick at the start. */
export function musicBox(m: Mixer, note: number, t: number, level: number, o: NoteOptions = {}): void {
  if (!m.room(!!o.optional)) return;
  const f = midi(note);
  const out = m.gain(1);
  const body = m.ctx.createOscillator();
  body.setPeriodicWave(m.wave('tine', [1, 0.16, 0.05, 0.025]));
  body.frequency.value = f;
  const amp = m.gain(0);
  body.connect(amp).connect(out);
  body.start(t);
  body.stop(shape(amp.gain, t, level, 0.004, 0, Math.min(3.2, 2.6 * (900 / f) ** 0.45)));

  const tick = m.ctx.createOscillator();
  tick.frequency.value = Math.min(8000, f * 5.4);
  const tickAmp = m.gain(0);
  tick.connect(tickAmp).connect(out);
  tick.start(t);
  tick.stop(shape(tickAmp.gain, t, level * 0.08, 0.003, 0, 0.16));
  m.voice([body, tick], [amp, tickAmp], out, { bus: 'music', wet: 0.35, ...o });
}

/** An upright piano with the practice felt down: slow attack, dark, and darker as it fades. */
export function feltPiano(m: Mixer, note: number, t: number, level: number, lengthS: number, o: NoteOptions = {}): void {
  if (!m.room(!!o.optional)) return;
  const f = midi(note);
  const wave = m.wave('felt', [1, 0.42, 0.16, 0.09, 0.05, 0.02]);
  const dark = m.ctx.createBiquadFilter();
  dark.type = 'lowpass';
  dark.Q.value = 0.2;
  dark.frequency.setValueAtTime(Math.min(2600, f * 5 + 300), t);
  dark.frequency.exponentialRampToValueAtTime(Math.max(180, f * 1.4), t + lengthS * 0.8);
  const amp = m.gain(0);
  const end = shape(amp.gain, t, level, 0.014, 0, lengthS);
  dark.connect(amp);
  // Two strings, a hair apart, so the note breathes.
  const strings = [-2.5, 2.5].map((cents) => {
    const s = m.ctx.createOscillator();
    s.setPeriodicWave(wave);
    s.frequency.value = f;
    s.detune.value = cents;
    s.connect(dark);
    s.start(t);
    s.stop(end);
    return s;
  });
  m.voice(strings, [dark, amp], amp, { bus: 'music', wet: 0.3, ...o });
}

export interface Glide {
  /** Frequencies in Hz, spread evenly over the length. */
  path: readonly number[];
  lengthS: number;
  level: number;
  partials: readonly number[];
  attackS?: number;
  vibratoHz?: number;
  vibratoCents?: number;
  lowpass?: number;
}

/** A small sung or whistled tone that slides through a few pitches. */
export function glide(m: Mixer, key: string, g: Glide, t: number, o: NoteOptions = {}): void {
  if (!m.room(!!o.optional)) return;
  const osc = m.ctx.createOscillator();
  osc.setPeriodicWave(m.wave(key, g.partials));
  osc.frequency.setValueAtTime(g.path[0]!, t);
  for (let i = 1; i < g.path.length; i++) {
    osc.frequency.exponentialRampToValueAtTime(g.path[i]!, t + (g.lengthS * i) / (g.path.length - 1));
  }
  const amp = m.gain(0);
  const attack = Math.min(g.attackS ?? 0.012, g.lengthS * 0.4);
  const end = shape(amp.gain, t, g.level, attack, g.lengthS * 0.35, Math.max(0.05, g.lengthS * 0.65 - attack));
  const sources: AudioScheduledSourceNode[] = [osc];
  const chain: AudioNode[] = [amp];
  if (g.vibratoCents) {
    const lfo = m.ctx.createOscillator();
    lfo.frequency.value = g.vibratoHz ?? 6;
    const depth = m.gain(g.vibratoCents);
    lfo.connect(depth).connect(osc.detune);
    lfo.start(t);
    lfo.stop(end);
    sources.push(lfo);
    chain.push(depth);
  }
  if (g.lowpass) {
    const soft = m.ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = g.lowpass;
    osc.connect(soft).connect(amp);
    chain.push(soft);
  } else {
    osc.connect(amp);
  }
  osc.start(t);
  osc.stop(end);
  m.voice(sources, chain, amp, { wet: 0.2, ...o });
}

export interface Puff {
  from: number;
  to?: number;
  q?: number;
  lengthS: number;
  level: number;
  attackS?: number;
  type?: BiquadFilterType;
}

/** A shaped breath of noise: footsteps, cloth, whooshes, wood. */
export function puff(m: Mixer, p: Puff, t: number, o: NoteOptions = {}): void {
  if (!m.room(!!o.optional)) return;
  const src = m.ctx.createBufferSource();
  src.buffer = m.noise;
  src.loop = true;
  const band = m.ctx.createBiquadFilter();
  band.type = p.type ?? 'bandpass';
  band.Q.value = p.q ?? 0.8;
  band.frequency.setValueAtTime(p.from, t);
  if (p.to) band.frequency.exponentialRampToValueAtTime(p.to, t + p.lengthS);
  const amp = m.gain(0);
  const attack = p.attackS ?? 0.004;
  const end = shape(amp.gain, t, p.level, attack, 0, Math.max(0.03, p.lengthS - attack));
  src.connect(band).connect(amp);
  src.start(t, m.rng() * 3);
  src.stop(end);
  m.voice([src], [band, amp], amp, { wet: 0.15, ...o });
}

/** A soft wooden or padded bump. */
export function thump(m: Mixer, hz: number, t: number, level: number, lengthS = 0.16, o: NoteOptions = {}): void {
  glide(m, 'thump', { path: [hz * 1.7, hz, hz * 0.9], lengthS, level, partials: [1, 0.2, 0.06], attackS: 0.004 }, t, o);
}
