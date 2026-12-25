import type { GameSnapshot, GuestId, GuestSnapshot, SignalState } from '../shared/contracts.ts';
import type { Mixer } from './mixer.ts';
import { panOf } from './place.ts';

/** Two crackle loops of different length, so the pattern takes a minute and a half to come round. */
const CRACKLE_S = [7.3, 11.9] as const;

interface Breather {
  id: GuestId;
  noise: BiquadFilterNode;
  noiseAmp: GainNode;
  tone: OscillatorNode;
  toneAmp: GainNode;
  pan: StereoPannerNode;
  last: number;
  speed: number;
}

interface SnoreStyle { inHz: number; outHz: number; q: number; air: number; toneIn: number; toneOut: number; tone: number }

const SNORE: Record<GuestId, SnoreStyle> = {
  pip: { inHz: 1500, outHz: 1100, q: 2.2, air: 0.05, toneIn: 0, toneOut: 940, tone: 0.012 },
  bramble: { inHz: 330, outHz: 480, q: 1.3, air: 0.3, toneIn: 58, toneOut: 0, tone: 0.11 },
  olive: { inHz: 800, outHz: 600, q: 1.6, air: 0.07, toneIn: 0, toneOut: 330, tone: 0.028 },
  tofu: { inHz: 1300, outHz: 900, q: 2, air: 0.06, toneIn: 0, toneOut: 620, tone: 0.014 },
  mochi: { inHz: 1000, outHz: 720, q: 1.7, air: 0.07, toneIn: 240, toneOut: 0, tone: 0.018 },
};

/** Fire, wind and everybody's breathing: a fixed set of nodes whose levels move slowly. */
export class Ambience {
  private readonly m: Mixer;
  private readonly fire: GainNode;
  private readonly wind: GainNode;
  /** Crackle only. Its pops look like clicks to a measuring tool, so tests turn it down. */
  readonly embers: GainNode;
  private readonly heart: OscillatorNode;
  private readonly heartDepth: GainNode;
  private readonly air: AudioBufferSourceNode;
  private readonly breathers = new Map<GuestId, Breather>();
  private sinceUpdateS = 0;
  private outdoors = false;

  constructor(m: Mixer) {
    this.m = m;
    const { ctx } = m;
    const bus = m.buses.ambience;
    this.air = this.loop(m.noise);

    this.fire = m.gain(0);
    const flicker = m.gain(1);
    this.fire.connect(flicker).connect(bus);
    const rumble = this.filter('lowpass', 210, 0.3);
    const rumbleAmp = m.gain(0.3);
    this.air.connect(this.filter('highpass', 85, 0.3)).connect(rumble).connect(rumbleAmp).connect(this.fire);
    this.embers = m.gain(1);
    this.embers.connect(this.fire);
    CRACKLE_S.forEach((s, i) => {
      const pan = ctx.createStereoPanner();
      pan.pan.value = i === 0 ? -0.18 : 0.14;
      this.loop(this.crackle(s)).connect(pan).connect(this.embers);
    });
    // A pulse, when there is a real one, leans on the flames so lightly that it is felt more than heard.
    this.heart = ctx.createOscillator();
    this.heart.frequency.value = 1;
    this.heartDepth = m.gain(0);
    this.heart.connect(this.heartDepth).connect(flicker.gain);
    this.heart.start();

    this.wind = m.gain(0);
    const outside = this.filter('bandpass', 340, 1.1);
    const wall = this.filter('lowpass', 620, 0.2);
    const gust = m.gain(0.55);
    this.air.connect(outside).connect(wall).connect(gust).connect(this.wind).connect(bus);
    // Two slow waves that never line up make the gusts uneven.
    this.wave(0.071, 130, outside.frequency);
    this.wave(0.113, 0.25, gust.gain);
    this.wave(0.047, 0.16, gust.gain);
  }

  setScene(o: { fire: number; wind: number; morning: boolean }): void {
    this.fire.gain.setTargetAtTime(o.fire, this.m.now, 0.8);
    this.wind.gain.setTargetAtTime(o.wind, this.m.now, 1.2);
    this.outdoors = o.morning;
  }

  update(snapshot: GameSnapshot | null, signal: SignalState, dtS: number): void {
    this.sinceUpdateS += dtS;
    if (this.sinceUpdateS < 0.05) return;
    const dt = this.sinceUpdateS;
    this.sinceUpdateS = 0;
    const now = this.m.now;

    const bpm = signal.tracking === 'ok' ? signal.pulseBpm : null;
    const known = bpm !== null && bpm > 30 && bpm < 200;
    this.heartDepth.gain.setTargetAtTime(known ? 0.16 : 0, now, 0.6);
    if (known) this.heart.frequency.setTargetAtTime(bpm / 60, now, 1.5);

    const heard = new Set<GuestId>();
    if (snapshot && !this.outdoors) {
      for (const g of snapshot.guests) {
        const asleep = g.phase === 'asleep';
        const listening = g.id === snapshot.attending && (g.phase === 'awake' || g.phase === 'drowsy') && signal.breath.ready;
        if (!asleep && !listening) continue;
        heard.add(g.id);
        this.breathe(g, asleep ? 1 : 0.38, dt);
      }
    }
    for (const [id, b] of this.breathers) if (!heard.has(id)) this.release(id, b);
  }

  /** Loudness follows how fast the chest moves, so the sound is always in step with the picture. */
  private breathe(g: GuestSnapshot, weight: number, dt: number): void {
    const b = this.breathers.get(g.id) ?? this.add(g);
    const now = this.m.now;
    const speed = (g.mirror.breath - b.last) / dt;
    b.last = g.mirror.breath;
    b.speed += (speed - b.speed) * 0.35;
    const s = SNORE[g.id];
    const inhale = b.speed > 0;
    const force = Math.min(1, Math.max(0, Math.abs(b.speed) - 0.04) * 1.9) * weight;
    b.noise.frequency.setTargetAtTime(inhale ? s.inHz : s.outHz, now, 0.09);
    b.noiseAmp.gain.setTargetAtTime(force * s.air * (inhale ? 1 : 0.7), now, 0.07);
    const hz = inhale ? s.toneIn : s.toneOut;
    const singing = hz > 0 && g.phase === 'asleep';
    if (singing) b.tone.frequency.setTargetAtTime(hz * (0.92 + 0.14 * g.mirror.breath), now, 0.05);
    b.toneAmp.gain.setTargetAtTime(singing ? force * s.tone : 0, now, 0.07);
    b.pan.pan.setTargetAtTime(panOf(g.room), now, 0.1);
  }

  private add(g: GuestSnapshot): Breather {
    const { m } = this;
    const b: Breather = {
      id: g.id, noise: this.filter('bandpass', SNORE[g.id].inHz, SNORE[g.id].q), noiseAmp: m.gain(0),
      tone: m.ctx.createOscillator(), toneAmp: m.gain(0), pan: m.ctx.createStereoPanner(),
      last: g.mirror.breath, speed: 0,
    };
    b.tone.setPeriodicWave(g.id === 'bramble' ? m.wave('snore', [0.4, 0.8, 0.8, 0.6, 0.45, 0.3, 0.15]) : m.wave('sigh', [1, 0.12]));
    b.tone.frequency.value = SNORE[g.id].toneOut || SNORE[g.id].toneIn;
    this.air.connect(b.noise).connect(b.noiseAmp).connect(b.pan);
    b.tone.connect(b.toneAmp).connect(b.pan);
    b.pan.connect(m.buses.ambience);
    b.tone.start();
    this.breathers.set(g.id, b);
    return b;
  }

  private release(id: GuestId, b: Breather): void {
    this.breathers.delete(id);
    const now = this.m.now;
    b.noiseAmp.gain.setTargetAtTime(0, now, 0.05);
    b.toneAmp.gain.setTargetAtTime(0, now, 0.05);
    b.tone.stop(now + 0.5);
    b.tone.onended = () => {
      this.air.disconnect(b.noise);
      for (const n of [b.noise, b.noiseAmp, b.tone, b.toneAmp, b.pan]) n.disconnect();
    };
  }

  private filter(type: BiquadFilterType, hz: number, q: number): BiquadFilterNode {
    const f = this.m.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    return f;
  }

  private loop(buffer: AudioBuffer): AudioBufferSourceNode {
    const s = this.m.ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.start();
    return s;
  }

  private wave(hz: number, depth: number, target: AudioParam): void {
    const o = this.m.ctx.createOscillator();
    o.frequency.value = hz;
    o.connect(this.m.gain(depth)).connect(target);
    o.start();
  }

  /** Embers: tiny ticks in loose clusters, with a fuller pop now and then. */
  private crackle(seconds: number): AudioBuffer {
    const { ctx, rng } = this.m;
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(seconds * rate), rate);
    const d = buffer.getChannelData(0);
    let t = 0.1;
    while (t < seconds - 0.2) {
      const pop = rng() < 0.12;
      const level = pop ? 0.2 + rng() * 0.12 : 0.03 + rng() * 0.08;
      const decay = (pop ? 0.011 : 0.0035) * rate;
      const hz = pop ? 500 + rng() * 500 : 1400 + rng() * 2600;
      const start = Math.floor(t * rate);
      const length = Math.floor(decay * 7);
      for (let i = 0; i < length && start + i < d.length; i++) {
        const env = Math.min(1, i / (0.0014 * rate)) * Math.exp(-i / decay) * (1 - i / length);
        d[start + i]! += level * env * (0.6 * Math.sin((2 * Math.PI * hz * i) / rate) + 0.4 * (rng() * 2 - 1));
      }
      t += rng() < 0.45 ? 0.02 + rng() * 0.07 : 0.15 + rng() * 0.75;
    }
    return buffer;
  }
}
