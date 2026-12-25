import { createRng } from '../sim/rng.ts';

export type Bus = 'music' | 'sfx' | 'ambience';

const MAX_VOICES = 36;
/** Quiet, repeating voices leave room for the ones that carry meaning. */
const RESERVED = 10;

export const midi = (note: number): number => 440 * 2 ** ((note - 69) / 12);

export interface NoteOptions {
  bus?: Bus;
  /** Goes here instead of to a bus. */
  to?: AudioNode;
  pan?: number;
  /** 0..1, how much goes to the room reverb. */
  wet?: number;
  /** Dropped first when many voices are sounding. */
  optional?: boolean;
}

/**
 * Buses, reverb, compressor and voice book-keeping for one AudioContext.
 * Works with OfflineAudioContext too, which is how it is tested.
 */
export class Mixer {
  readonly ctx: BaseAudioContext;
  readonly noise: AudioBuffer;
  readonly rng: () => number;
  /** One-shot voices sounding or scheduled now. */
  voices = 0;
  /** Nodes that belong to those voices. */
  nodes = 0;
  readonly buses: Record<Bus, GainNode>;
  readonly musicTone: BiquadFilterNode;
  private readonly wetIn: GainNode;
  /** Everything meets here, before the glue and the limiter. */
  readonly input: AudioNode;
  private readonly volume: GainNode;
  private readonly waves = new Map<string, PeriodicWave>();

  constructor(ctx: BaseAudioContext, seed = 7) {
    this.ctx = ctx;
    this.rng = createRng(seed);
    this.noise = this.makeNoise(3.7);

    this.volume = this.gain(0);
    this.volume.connect(ctx.destination);
    // Gentle glue first, then a curve that cannot pass 0.97, whatever happens at once.
    const limit = ctx.createWaveShaper();
    limit.curve = softCurve();
    limit.connect(this.volume);
    const squeeze = ctx.createDynamicsCompressor();
    squeeze.threshold.value = -20;
    squeeze.knee.value = 18;
    squeeze.ratio.value = 3.5;
    squeeze.attack.value = 0.006;
    squeeze.release.value = 0.25;
    squeeze.connect(limit);
    this.input = squeeze;

    this.wetIn = this.gain(1);
    const room = ctx.createConvolver();
    room.buffer = this.makeRoom(1.7);
    const back = this.gain(0.55);
    this.wetIn.connect(room).connect(back).connect(squeeze);

    this.musicTone = ctx.createBiquadFilter();
    this.musicTone.type = 'lowpass';
    this.musicTone.frequency.value = 5200;
    this.musicTone.Q.value = 0.3;
    this.musicTone.connect(squeeze);
    this.buses = { music: this.gain(0.8), sfx: this.gain(0.9), ambience: this.gain(0.58) };
    this.buses.music.connect(this.musicTone);
    this.buses.sfx.connect(squeeze);
    this.buses.ambience.connect(squeeze);
  }

  get now(): number { return this.ctx.currentTime; }

  setVolume(value: number, tauS = 0.05): void {
    this.volume.gain.setTargetAtTime(value, this.now, tauS);
  }

  gain(value: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = value;
    return g;
  }

  /** Harmonic amplitudes 1..n as a reusable wave. */
  wave(key: string, partials: readonly number[]): PeriodicWave {
    let w = this.waves.get(key);
    if (!w) {
      const imag = new Float32Array(partials.length + 1);
      partials.forEach((p, i) => { imag[i + 1] = p; });
      w = this.ctx.createPeriodicWave(new Float32Array(imag.length), imag, { disableNormalization: true });
      this.waves.set(key, w);
    }
    return w;
  }

  room(optional: boolean): boolean {
    return this.voices < MAX_VOICES - (optional ? RESERVED : 0);
  }

  /**
   * Joins the end of a voice to its bus, and frees every node once the last source has stopped.
   * The returned function frees them at once, for a voice that is not wanted any more.
   */
  voice(sources: readonly AudioScheduledSourceNode[], chain: readonly AudioNode[], out: AudioNode, o: NoteOptions): () => void {
    const owned: AudioNode[] = [...sources, ...chain];
    let tail = out;
    if (o.pan) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      tail.connect(p);
      owned.push(p);
      tail = p;
    }
    tail.connect(o.to ?? this.buses[o.bus ?? 'sfx']);
    if (o.wet) {
      const send = this.gain(o.wet);
      tail.connect(send).connect(this.wetIn);
      owned.push(send);
    }
    this.voices++;
    this.nodes += owned.length;
    let left = sources.length;
    let freed = false;
    const free = (): void => {
      if (freed) return;
      freed = true;
      for (const n of owned) n.disconnect();
      this.voices--;
      this.nodes -= owned.length;
    };
    for (const s of sources) s.onended = () => { if (--left === 0) free(); };
    return free;
  }

  private makeNoise(seconds: number): AudioBuffer {
    const buffer = this.ctx.createBuffer(1, Math.floor(seconds * this.ctx.sampleRate), this.ctx.sampleRate);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = this.rng() * 2 - 1;
    return buffer;
  }

  /** A small wooden room: short, dark and slightly different in each ear. */
  makeRoom(seconds: number): AudioBuffer {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(seconds * rate);
    const buffer = this.ctx.createBuffer(2, length, rate);
    for (let c = 0; c < 2; c++) {
      const d = buffer.getChannelData(c);
      let low = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // The tail gets darker as it fades, as soft furniture does to a real room.
        low += (this.rng() * 2 - 1 - low) * (0.45 - 0.35 * t);
        d[i] = low * (1 - t) ** 3.2 * Math.min(1, i / (0.006 * rate));
      }
    }
    return buffer;
  }
}

/** Straight up to 0.6, then bends towards 0.97. */
function softCurve(): Float32Array<ArrayBuffer> {
  const n = 2049;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    const a = Math.abs(x);
    curve[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.34 * Math.tanh((a - 0.6) / 0.34));
  }
  return curve;
}

/** Attack, optional hold, then a natural decay that really reaches zero before the source stops. */
export function shape(p: AudioParam, t: number, peak: number, attackS: number, holdS: number, decayS: number): number {
  const end = t + attackS + holdS + decayS;
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(peak, t + attackS);
  if (holdS > 0) p.setValueAtTime(peak, t + attackS + holdS);
  p.exponentialRampToValueAtTime(Math.max(1e-5, peak * 0.004), end - 0.02);
  p.linearRampToValueAtTime(0, end);
  return end + 0.01;
}
