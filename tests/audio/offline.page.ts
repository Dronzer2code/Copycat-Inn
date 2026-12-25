/** Runs inside the browser: renders the sound engine with OfflineAudioContext and measures the result. */
import type { GameEvent, GameSnapshot, NightId, ScreenId, SignalState } from '../../src/shared/contracts.ts';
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
