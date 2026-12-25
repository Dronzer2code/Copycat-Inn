import type {
  AudioView, GameEvent, GameSnapshot, GuestPhase, GuestId, ScreenId, Settings, SignalState, StudyState,
} from '../shared/contracts.ts';
import { Ambience } from './ambience.ts';
import { Effects } from './effects.ts';
import { Mixer } from './mixer.ts';
import { Lullaby, type Mode } from './music.ts';
import { type Bell, kindOf, ring, StudyMusic } from './study.ts';

interface Scene { mode: Mode; music: number; fire: number; wind: number }

const SCENES: Record<ScreenId, Scene> = {
  title: { mode: 'evening', music: 0.8, fire: 0.75, wind: 0.6 },
  // Quieter while the player is reading or being looked at.
  consent: { mode: 'evening', music: 0.45, fire: 0.6, wind: 0.45 },
  setup: { mode: 'evening', music: 0.45, fire: 0.6, wind: 0.4 },
  night: { mode: 'night', music: 0.62, fire: 0.7, wind: 0.5 },
  lightsOut: { mode: 'lightsOut', music: 0.5, fire: 0.45, wind: 0.35 },
  morning: { mode: 'morning', music: 0.8, fire: 0.25, wind: 0 },
  guestbook: { mode: 'evening', music: 0.65, fire: 0.65, wind: 0.4 },
  // Outside in the snow. The lullaby rests, StudyMusic plays.
  snowday: { mode: 'evening', music: 0, fire: 0, wind: 0.35 },
};

const NOT_STUDYING: StudyState = { phase: 'ready', running: false, progress: 0, remainingS: 0, round: 1 };
const STUDY_TICK_MS = 100;

/** Everything that sounds, on any AudioContext. createAudio() adds the page life cycle; tests render it offline. */
export class SoundEngine {
  readonly mixer: Mixer;
  private readonly music: Lullaby;
  readonly ambience: Ambience;
  private readonly effects: Effects;
  private scene: Scene = SCENES.title;
  private screen: ScreenId | null = null;
  private readonly phases = new Map<GuestId, GuestPhase>();
  private hushed = false;
  private duck = 1;
  private gagT = 0;
  private darkness = 0;
  private yawning = false;
  private birdS = 2.5;
  private studying = NOT_STUDYING;
  /** Exists only on Snow Day. */
  study: StudyMusic | null = null;

  constructor(ctx: BaseAudioContext, seed?: number) {
    this.mixer = new Mixer(ctx, seed);
    this.music = new Lullaby(this.mixer);
    this.ambience = new Ambience(this.mixer);
    this.effects = new Effects(this.mixer);
  }

  setScreen(screen: ScreenId): void {
    if (screen === this.screen) return;
    if (screen === 'night') { this.phases.clear(); this.effects.reset(); }
    this.screen = screen;
    this.scene = SCENES[screen];
    this.birdS = 2.5;
    this.music.setMode(this.scene.mode);
    this.ambience.setScene({ fire: this.scene.fire, wind: this.scene.wind, morning: screen === 'morning' });
    this.duck = 1;
    this.darkness = 0;
    this.mixer.buses.music.gain.setTargetAtTime(this.scene.music, this.mixer.now, 0.5);
    this.study?.close();
    this.study = screen === 'snowday' ? new StudyMusic(this.mixer, kindOf(this.studying)) : null;
  }

  setStudy(study: StudyState, bell?: Bell): void {
    this.studying = study;
    const waitS = bell ? ring(this.mixer, bell) : 0;
    if (waitS > 0) this.study?.duck(waitS);
    this.study?.play(kindOf(study), waitS);
  }

  handle(events: readonly GameEvent[]): void {
    for (const e of events) this.effects.handle(e);
  }

  update(snapshot: GameSnapshot | null, signal: SignalState, dtS: number): void {
    const guests = snapshot?.guests ?? [];
    const playing = this.screen === 'night' || this.screen === 'lightsOut';
    // On Snow Day the lullaby writes nothing.
    if (!this.study) this.music.update(guests.length > 0 ? guests.filter((g) => g.phase === 'asleep').length / guests.length : 0);
    this.ambience.update(snapshot, signal, dtS);

    // While the player is out of sight the music steps into the next room.
    const hush = playing && !!snapshot?.frozen;
    if (hush !== this.hushed) {
      this.hushed = hush;
      this.mixer.musicTone.frequency.setTargetAtTime(hush ? 520 : 5200, this.mixer.now, 0.35);
    }
    if (playing) {
      const attended = guests.find((g) => g.id === snapshot!.attending);
      const gag = attended?.gag ?? null;
      // An open mouth that is not the player's is the guest's own yawn.
      const yawning = !!attended && attended.mirror.surprise > 0.35 && signal.surprise < 0.2;
      if (yawning && !this.yawning) this.effects.yawn(attended.id);
      this.yawning = yawning;
      // A joke needs a silence around it, and Mochi's notes have to be heard.
      const duck = gag ? 0.3 : attended?.copy ? 0.65 : 1;
      if (duck !== this.duck) {
        this.duck = duck;
        this.mixer.buses.music.gain.setTargetAtTime(this.scene.music * duck, this.mixer.now, duck < 1 ? 0.12 : 0.6);
      }
      if (gag && gag.t >= 0.72 && this.gagT < 0.72) this.effects.snicker();
      this.gagT = gag ? gag.t : 0;
      for (const g of guests) {
        if (g.phase === 'choosing' && this.phases.get(g.id) === 'knocking') this.effects.doorOpened();
        if (g.phase === 'walking' && !hush && dtS > 0) this.effects.walk(g.id, g.room, g.walk, dtS);
        this.phases.set(g.id, g.phase);
      }
    }
    // With closed eyes this is the only sign that it is working: one note per second, then the chime.
    const dark = snapshot?.lightsOut;
    if (dark && !dark.chimed && !hush) {
      const step = Math.floor(dark.progress * 4 + 0.92);
      if (step > this.darkness && step <= 4) this.effects.countdown(step - 1);
      this.darkness = step;
    }
    // Birds in the morning, and earlier for anyone who slept through the chime.
    if (this.screen === 'morning' || (dark?.chimed && !hush)) {
      this.birdS -= dtS;
      if (this.birdS <= 0) {
        this.birdS = 1.6 + this.mixer.rng() * 4;
        this.effects.bird();
      }
    }
  }
}

class PageAudio implements AudioView {
  private ctx: AudioContext | null = null;
  private engine: SoundEngine | null = null;
  private settings: Settings = { muted: false, volume: 0.8, reducedMotion: false };
  private screen: ScreenId = 'title';
  private study = NOT_STUDYING;
  private sleepTimer: ReturnType<typeof setTimeout> | undefined;
  /** Runs only while Snow Day can be heard. */
  private studyTimer: ReturnType<typeof setInterval> | undefined;

  async unlock(): Promise<void> {
    if (!this.ctx) {
      if (typeof AudioContext === 'undefined') return;
      this.ctx = new AudioContext({ latencyHint: 'interactive' });
      this.engine = new SoundEngine(this.ctx, (Math.random() * 1e9) | 0);
      this.engine.setStudy(this.study);
      this.engine.setScreen(this.screen);
      document.addEventListener('visibilitychange', () => this.apply());
      // Some first gestures do not count as permission to play. The next one will.
      const again = (): void => {
        if (this.ctx?.state !== 'running') { this.apply(); return; }
        for (const type of ['pointerup', 'click', 'keydown']) window.removeEventListener(type, again);
      };
      for (const type of ['pointerup', 'click', 'keydown']) window.addEventListener(type, again);
    }
    this.apply();
  }

  setSettings(s: Settings): void {
    this.settings = s;
    this.apply();
  }

  setScreen(screen: ScreenId): void {
    const crossing = (screen === 'snowday') !== (this.screen === 'snowday');
    this.screen = screen;
    this.engine?.setScreen(screen);
    if (crossing) this.apply();
  }

  setStudy(study: StudyState, bell?: Bell): void {
    this.study = study;
    // A bell that cannot be heard now must not ring later.
    this.engine?.setStudy(study, this.audible ? bell : undefined);
  }

  handle(events: readonly GameEvent[]): void {
    if (this.audible) this.engine!.handle(events);
  }

  update(snapshot: GameSnapshot | null, signal: SignalState, dtS: number): void {
    if (this.audible) this.engine!.update(snapshot, signal, dtS);
  }

  /** A suspended context has a stopped clock: sounds sent to it would all go off together later. */
  private get audible(): boolean {
    return this.engine !== null && this.ctx!.state === 'running' && this.level > 0;
  }

  private get level(): number {
    // People study in other tabs, so Snow Day plays on when this one is hidden.
    if (this.settings.muted || (document.hidden && this.screen !== 'snowday')) return 0;
    const v = Math.min(1, Math.max(0, this.settings.volume || 0));
    return v * v; // Even steps on the slider sound even.
  }

  private apply(): void {
    const { ctx, engine } = this;
    if (!ctx || !engine) return;
    clearTimeout(this.sleepTimer);
    clearInterval(this.studyTimer);
    const level = this.level;
    engine.mixer.setVolume(level);
    if (level > 0 && this.screen === 'snowday') {
      this.studyTimer = setInterval(() => { if (this.audible) engine.study?.tick(); }, STUDY_TICK_MS);
    }
    if (level > 0) void ctx.resume().catch(() => { /* waits for the next gesture */ });
    // Fade first, then stop the audio thread completely.
    else this.sleepTimer = setTimeout(() => void ctx.suspend().catch(() => { /* already closed */ }), 300);
  }
}

export function createAudio(): AudioView {
  return new PageAudio();
}
