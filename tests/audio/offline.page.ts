/** Runs inside the browser: renders the sound engine with OfflineAudioContext and measures the result. */
import type { GameEvent, GameSnapshot, NightId, ScreenId, SignalState, StudyState } from '../../src/shared/contracts.ts';
import { createAudio, SoundEngine } from '../../src/audio/index.ts';
import { idleSignal, NORMAL, PLAYERS, playNight } from '../sim/players.ts';

const RATE = 32000;
const STEP = 1 / 30;

export interface Report {
  peak: number;
  bad: number;
  /** Loudness of each second in dBFS. */
  rms: number[];
  /** Isolated jumps in the waveform, [second, size]. */
  clicks: [number, number][];
  maxVoices: number;
  maxNodes: number;
  endVoices: number;
  endNodes: number;
  renderMs: number;
}

interface Cue { at: number; screen?: ScreenId; events?: GameEvent[] }
interface Frame { snapshot: GameSnapshot | null; signal: SignalState; events: readonly GameEvent[] }

async function render(seconds: number, frameAt: (i: number) => Frame | null, cues: Cue[], tail: number, opts: { embers?: boolean } = {}): Promise<Report> {
  const ctx = new OfflineAudioContext(2, Math.ceil((seconds + tail) * RATE), RATE);
  const engine = new SoundEngine(ctx, 3);
  engine.mixer.setVolume(1);
  if (!opts.embers) engine.ambience.embers.gain.value = 0;
  let maxVoices = 0;
  let maxNodes = 0;
  const pending = [...cues];
  const total = Math.floor(seconds / STEP);
  const tick = (i: number): void => {
    while (pending.length > 0 && pending[0]!.at <= i * STEP) {
      const cue = pending.shift()!;
      if (cue.screen) engine.setScreen(cue.screen);
      if (cue.events) engine.handle(cue.events);
    }
    const f = frameAt(i);
    if (f) {
      engine.handle(f.events);
      engine.update(f.snapshot, f.signal, STEP);
    }
    maxVoices = Math.max(maxVoices, engine.mixer.voices);
    maxNodes = Math.max(maxNodes, engine.mixer.nodes);
  };
  tick(0);
  const schedule = (i: number): void => {
    if (i >= total) return;
    void ctx.suspend(i * STEP).then(() => { tick(i); schedule(i + 1); void ctx.resume(); });
  };
  schedule(1);
  const from = performance.now();
  const buffer = await ctx.startRendering();
  const renderMs = performance.now() - from;
  await new Promise((r) => setTimeout(r, 200));
  return { ...measure(buffer), maxVoices, maxNodes, endVoices: engine.mixer.voices, endNodes: engine.mixer.nodes, renderMs };
}

function measure(buffer: AudioBuffer): Pick<Report, 'peak' | 'bad' | 'rms' | 'clicks'> {
  let peak = 0;
  let bad = 0;
  const rms: number[] = [];
  const clicks: [number, number][] = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c);
    const block = 96;
    const jumps: number[] = [];
    for (let i = 1; i + block <= d.length; i += block) {
      let most = 0;
      for (let k = i; k < i + block; k++) {
        const v = d[k]!;
        if (!Number.isFinite(v)) bad++;
        peak = Math.max(peak, Math.abs(v));
        most = Math.max(most, Math.abs(v - d[k - 1]!));
      }
      jumps.push(most);
    }
    // A click is a jump far bigger than any movement in the 15 ms on either side of it.
    const most = (from: number, to: number): number => Math.max(0, ...jumps.slice(Math.max(0, from), to));
    jumps.forEach((j, i) => {
      if (j > 0.02 && j > 4 * Math.max(most(i - 6, i - 1), most(i + 2, i + 7))) clicks.push([+((i * block) / RATE).toFixed(3), +j.toFixed(3)]);
    });
    if (c === 0) {
      for (let s = 0; s + RATE <= d.length; s += RATE) {
        let sum = 0;
        for (let k = s; k < s + RATE; k++) sum += d[k]! ** 2;
        rms.push(Math.round(10 * Math.log10(sum / RATE + 1e-12)));
      }
    }
  }
  return { peak: +peak.toFixed(3), bad, rms, clicks };
}

const still = (): Frame => ({ snapshot: null, signal: idleSignal(), events: [] });

/** Every event, 1.2 s apart in the "events" scene. */
const ALL: GameEvent[] = [
  { type: 'knock', guest: 'pip' }, { type: 'knock', guest: 'bramble' }, { type: 'knock', guest: 'tofu' },
  { type: 'roomAssigned', guest: 'pip', room: 'moon' }, { type: 'arrived', guest: 'pip', room: 'moon' },
  { type: 'arrived', guest: 'bramble', room: 'hearth' }, { type: 'arrived', guest: 'olive', room: 'attic' },
  { type: 'arrived', guest: 'tofu', room: 'pantry' }, { type: 'arrived', guest: 'mochi', room: 'quilt' },
  { type: 'caught', guest: 'pip', what: 'smile' }, { type: 'caught', guest: 'olive', what: 'blink' },
  { type: 'caught', guest: 'bramble', what: 'breath' }, { type: 'caught', guest: 'olive', what: 'eyesClosed' },
  { type: 'uncurled' }, { type: 'gagStart', index: 0 }, { type: 'gagSurvived', index: 0 }, { type: 'gagStart', index: 1 },
  { type: 'gagFailed', index: 1 }, { type: 'gagStart', index: 2 }, { type: 'copyShow', face: 'smile' }, { type: 'copyShow', face: 'blink' },
  { type: 'copyShow', face: 'breath' }, { type: 'copyShow', face: 'eyesClosed' }, { type: 'copyOk', step: 0 }, { type: 'copyOk', step: 4 },
  { type: 'copyMiss', step: 1 }, { type: 'giggleSpread', from: 'tofu', to: 'bramble' }, { type: 'giggleSpread', from: 'tofu', to: 'olive' },
  { type: 'drowsy', guest: 'bramble' }, { type: 'stirred', guest: 'olive' }, { type: 'asleep', guest: 'tofu' }, { type: 'innHop' },
  { type: 'allAsleep' }, { type: 'chime' },
  { type: 'morning', result: { night: 1, stars: 3, strayGiggles: 0, goodNeighbours: 2, keepsakes: ['pip'] } },
];

// ---------- Snow Day ----------

export interface StudyReport extends Report {
  /** Perceived loudness (BS.1770 weighting, no gate) of the whole and of each second. */
  lufs: number;
  lufsS: number[];
  /** Share of energy in dB per band: below 60, 60-120, 120-250, 250-500, 500-1k, 1k-2k, 2k-4k, 4k-8k, above. */
  bands: number[];
  /** Fewest seconds of music that were ready when a tick began. */
  leastReady: number;
  /** When each bar starts. */
  bars: number[];
  rate: number;
  /** 16-bit stereo, base64, only when asked for. */
  pcm?: string;
}
type Step = 'focus' | 'break' | 'pause' | 'leave' | 'focusDone' | 'breakDone';
interface StudyCue { at: number; step: Step }

const STUDY: Record<'ready' | 'focus' | 'break', StudyState> = {
  ready: { phase: 'ready', running: false, progress: 0, remainingS: 1500, round: 1 },
  focus: { phase: 'focus', running: true, progress: 0.3, remainingS: 1000, round: 1 },
  break: { phase: 'break', running: true, progress: 0.3, remainingS: 200, round: 1 },
};

function take(engine: SoundEngine, step: Step): void {
  if (step === 'leave') engine.setScreen('morning'); // the quietest: no wind, little fire
  else if (step === 'pause') engine.setStudy({ ...STUDY.focus, running: false });
  else if (step === 'focusDone') engine.setStudy(STUDY.break, 'focusDone');
  else if (step === 'breakDone') engine.setStudy(STUDY.focus, 'breakDone');
  else engine.setStudy(STUDY[step]);
}

/** As in a hidden tab: no update(), only the timer, at the given moments. */
async function study(seconds: number, ticks: readonly number[], cues: StudyCue[], opts: { dust?: boolean; pcm?: boolean; seed?: number } = {}): Promise<StudyReport> {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  const engine = new SoundEngine(ctx, opts.seed ?? 3);
  engine.mixer.setVolume(1);
  engine.ambience.embers.gain.value = 0;
  const bars = new Set<number>();
  let readyUntil = 0;
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, at = 0, ...rest: number[]): void {
    if (!this.loop && this.context === ctx) {
      bars.add(+at.toFixed(3));
      readyUntil = Math.max(readyUntil, at + this.buffer!.duration - 2.4);
    }
    (start as (...a: number[]) => void).call(this, at, ...rest);
  };
  let maxVoices = 0;
  let maxNodes = 0;
  let leastReady = Infinity;
  const count = (): void => {
    maxVoices = Math.max(maxVoices, engine.mixer.voices);
    maxNodes = Math.max(maxNodes, engine.mixer.nodes);
  };
  const act = (at: number): void => {
    for (const c of cues) if (c.at === at) take(engine, c.step);
    if (ticks.includes(at) && engine.study) {
      leastReady = Math.min(leastReady, readyUntil - ctx.currentTime);
      engine.study.tick();
    }
    count();
  };
  for (const c of cues) if (c.at === 0) take(engine, c.step);
  engine.setScreen('snowday');
  if (!opts.dust) engine.study!.dust.gain.value = 0;
  count();
  for (const at of new Set([...ticks, ...cues.map((c) => c.at)])) {
    if (at > 0 && at < seconds) void ctx.suspend(at).then(() => { act(at); void ctx.resume(); });
  }
  const from = performance.now();
  const buffer = await ctx.startRendering();
  const renderMs = performance.now() - from;
  await new Promise((r) => setTimeout(r, 200));
  AudioBufferSourceNode.prototype.start = start;
  return {
    ...measure(buffer), ...await loudness(buffer), maxVoices, maxNodes, endVoices: engine.mixer.voices, endNodes: engine.mixer.nodes, renderMs,
    rate: RATE, leastReady, bars: [...bars].sort((a, b) => a - b), ...(opts.pcm ? { pcm: pcm(buffer) } : {}),
  };
}

const db = (power: number): number => +(10 * Math.log10(power + 1e-12)).toFixed(1);

async function filtered(buffer: AudioBuffer, chain: [BiquadFilterType, number, number, number][]): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, buffer.length, RATE);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  let tail: AudioNode = src;
  for (const [type, hz, q, gain] of chain) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    f.gain.value = gain;
    tail = tail.connect(f);
  }
  tail.connect(ctx.destination);
  src.start();
  return ctx.startRendering();
}

function power(buffer: AudioBuffer, from = 0, to = buffer.length): number {
  let sum = 0;
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c);
    for (let i = from; i < to; i++) sum += d[i]! ** 2;
  }
  return sum / Math.max(1, to - from);
}

async function loudness(buffer: AudioBuffer): Promise<Pick<StudyReport, 'lufs' | 'lufsS' | 'bands'>> {
  const k = await filtered(buffer, [['highshelf', 1682, 1, 4], ['highpass', 38, -6, 0]]);
  const lufsS: number[] = [];
  for (let s = 0; s + RATE <= k.length; s += RATE) lufsS.push(+(db(power(k, s, s + RATE)) - 0.7).toFixed(1));
  const edges = [60, 120, 250, 500, 1000, 2000, 4000, 8000];
  const below: number[] = [];
  for (const hz of edges) below.push(power(await filtered(buffer, [['lowpass', hz, -5.33, 0], ['lowpass', hz, 2.32, 0]])));
  const all = power(buffer);
  below.push(all);
  const bands = below.map((p, i) => db(Math.max(0, p - (below[i - 1] ?? 0)) / all));
  return { lufs: +(db(power(k)) - 0.7).toFixed(1), lufsS, bands };
}

function pcm(buffer: AudioBuffer): string {
  const out = new Int16Array(buffer.length * 2);
  for (let c = 0; c < 2; c++) buffer.getChannelData(c).forEach((v, i) => { out[i * 2 + c] = Math.round(Math.max(-1, Math.min(1, v)) * 32767); });
  const bytes = new Uint8Array(out.buffer);
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

const every = (stepS: number, seconds: number): number[] => Array.from({ length: Math.floor(seconds / stepS) }, (_, i) => (i + 1) * stepS);

const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });

const scenes = {
  /** The real page life cycle on a real AudioContext. Returns its state after each action. */
  async life(): Promise<string[]> {
    const seen: string[] = [];
    let ctx: AudioContext | undefined;
    const Native = globalThis.AudioContext;
    globalThis.AudioContext = class extends Native { constructor(o?: AudioContextOptions) { super(o); ctx = this; } };
    /** Notes the state once it has changed; a busy computer may take a while. */
    const look = async (expected: string): Promise<void> => {
      const state = (): string => ctx?.state ?? 'none';
      for (let i = 0; i < 80 && state() !== expected; i++) await wait(50);
      seen.push(state());
    };
    const audio = createAudio();
    const on = { muted: false, volume: 0.1, reducedMotion: false };
    audio.setSettings(on);
    audio.setScreen('title');
    audio.handle(ALL);
    audio.update(null, idleSignal(), STEP);
    await look('none');
    await audio.unlock();
    await look('running');
    audio.handle(ALL.slice(0, 3));
    audio.update(null, idleSignal(), STEP);
    audio.setSettings({ ...on, muted: true });
    await look('suspended');
    audio.handle(ALL);
    audio.setSettings(on);
    await look('running');
    audio.setSettings({ ...on, volume: NaN });
    await look('suspended');
    audio.setSettings(on);
    await look('running');
    globalThis.AudioContext = Native;
    await ctx!.close();
    return seen;
  },
  study: (seconds: number, tickS: number, cues: StudyCue[], opts?: { dust?: boolean; pcm?: boolean; seed?: number }) => study(seconds, every(tickS, seconds), cues, opts),
  /** One gap of 10 s and one of 20 s between timers that otherwise come once per second. */
  gaps: () => study(75, every(1, 75).filter((t) => !(t > 20 && t < 30) && !(t > 40 && t < 60)), [{ at: 0, step: 'focus' }]),
  /** Loudness of the title music, for comparison. */
  async titleLoudness(): Promise<number> {
    const ctx = new OfflineAudioContext(2, 40 * RATE, RATE);
    const engine = new SoundEngine(ctx, 3);
    engine.mixer.setVolume(1);
    engine.setScreen('title');
    for (let t = 0.1; t < 40; t += 0.1) void ctx.suspend(t).then(() => { engine.update(null, idleSignal(), 0.1); void ctx.resume(); });
    engine.update(null, idleSignal(), 0.1);
    return (await loudness(await ctx.startRendering())).lufs;
  },
  /** Snow Day in a hidden tab, on a real AudioContext. Returns the context's state and the number of running intervals. */
  async hidden(): Promise<Record<string, string>> {
    const seen: Record<string, string> = {};
    let ctx: AudioContext | undefined;
    const Native = globalThis.AudioContext;
    const native = { set: globalThis.setInterval.bind(globalThis), clear: globalThis.clearInterval.bind(globalThis) };
    const running = new Set<unknown>();
    let rung = 0;
    globalThis.AudioContext = class extends Native {
      constructor(o?: AudioContextOptions) { super(o); ctx = this; }
      override createOscillator(): OscillatorNode { rung++; return super.createOscillator(); }
    };
    globalThis.setInterval = ((f: () => void, ms: number) => { const id = native.set(f, ms); running.add(id); return id; }) as typeof setInterval;
    globalThis.clearInterval = ((id: number) => { running.delete(id); native.clear(id); }) as typeof clearInterval;
    const look = async (name: string, expected: string): Promise<void> => {
      for (let i = 0; i < 80 && ctx!.state !== expected; i++) await wait(50);
      seen[name] = `${ctx!.state} ${running.size}`;
    };
    const hide = (hidden: boolean): void => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    const audio = createAudio();
    const on = { muted: false, volume: 0.1, reducedMotion: false };
    audio.setSettings(on);
    await audio.unlock();
    await look('title', 'running');
    hide(true);
    await look('title hidden', 'suspended');
    hide(false);
    audio.setScreen('snowday');
    audio.setStudy(STUDY.focus);
    await look('snowday', 'running');
    hide(true);
    await wait(700);
    await look('snowday hidden', 'running');
    audio.setSettings({ ...on, muted: true });
    await look('muted', 'suspended');
    rung = 0;
    audio.setStudy(STUDY.break, 'focusDone');
    seen['bell while muted'] = String(rung);
    audio.setSettings(on);
    await look('unmuted', 'running');
    rung = 0;
    audio.setStudy(STUDY.focus, 'breakDone');
    seen['bell while hidden'] = String(rung > 0);
    audio.setScreen('title');
    await look('left while hidden', 'suspended');
    hide(false);
    await look('title again', 'running');
    delete (document as { hidden?: boolean }).hidden;
    globalThis.AudioContext = Native;
    globalThis.setInterval = native.set;
    globalThis.clearInterval = native.clear;
    await ctx!.close();
    return seen;
  },
  /** Proves that the detector works: a tone cut off in the middle of a wave. */
  async cut(): Promise<number> {
    const ctx = new OfflineAudioContext(2, RATE, RATE);
    const osc = ctx.createOscillator();
    osc.frequency.value = 220;
    const amp = ctx.createGain();
    amp.gain.value = 0.2;
    osc.connect(amp).connect(ctx.destination);
    osc.start(0.2);
    osc.stop(0.50125);
    return measure(await ctx.startRendering()).clicks.length;
  },
  title: () => render(12, still, [{ at: 0, screen: 'title' }], 1),
  events: () => render(ALL.length * 1.2 + 1, still,
    [{ at: 0, screen: 'night' }, ...ALL.map((e, i) => ({ at: 0.5 + i * 1.2, events: [e] }))], 6),
  /** Far worse than the game can produce: every event at the same moment, three times. */
  storm: () => render(3, still, [{ at: 0, screen: 'night' }, ...[0.5, 0.8, 1.1].map((at) => ({ at, events: ALL }))], 6, { embers: true }),
  screens: () => render(16, still, (['title', 'night', 'lightsOut', 'morning', 'guestbook'] as const).map((screen, i) => ({ at: i * 3, screen })), 1),
  /** Lights Out with eyes closed: the player must hear the way to the chime. */
  dark: () => render(9, (i) => {
    const t = Math.max(0, i * STEP - 1);
    const snapshot: GameSnapshot = {
      night: 1, timeS: 100 + t, frozen: false, guests: [], attending: null, roomOf: {}, allAsleep: true, result: null,
      lightsOut: { progress: Math.min(1, t / 4), chimed: t >= 4 },
    };
    return { snapshot, signal: idleSignal({ eyesClosed: true }), events: Math.abs(t - 4) < STEP / 2 ? [{ type: 'chime' }] : [] };
  }, [{ at: 0, screen: 'lightsOut' }], 5),
  async night(n: NightId, fromS: number, seconds: number, who?: string): Promise<Report & { events: number }> {
    const frames: Frame[] = [];
    playNight(n, who ? PLAYERS[who]! : NORMAL, 4, {}, fromS + seconds, (snapshot, signal, events) => {
      frames.push({ snapshot, signal: { ...signal, pulseBpm: 66 }, events });
    });
    const first = Math.floor(fromS / STEP);
    const report = await render(seconds, (i) => frames[first + i] ?? null, [{ at: 0, screen: 'night' }], 0.5);
    return { ...report, events: frames.slice(first).reduce((sum, f) => sum + f.events.length, 0) };
  },
};
export type Scenes = typeof scenes;

(globalThis as unknown as { scenes: Scenes }).scenes = scenes;
