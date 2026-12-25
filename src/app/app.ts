/** Screen state machine, fixed-step loop and event routing. No DOM access: the UI is reached through UiPort. */
import type {
  AudioView, GameEvent, GameSim, GameSnapshot, GuestId, NightId, NightResult, RoomId, ScreenId,
  SignalHub, SignalState, WorldView,
} from '../shared/contracts.ts';
import type {
  BreathFrom, Dialog, FailureReason, Intent, LightsOutPhase, SaveData, ScreenContext, SetupModel, SetupStep, UiPort,
} from './ports.ts';
import type { SaveStore } from './save.ts';
import { defaultSave, isUnlocked, nextNight, SKYLINE_SAMPLES } from './save.ts';
import { GUEST_NAMES, Guide, ROOM_NAMES } from './guide.ts';
import { canMove } from './screens.ts';
import { STEP_S, Stepper } from './stepper.ts';
import { StudyClock } from './study.ts';

export interface AppDeps {
  hub: SignalHub;
  sim: GameSim;
  view: WorldView;
  audio: AudioView;
  ui: UiPort;
  store: SaveStore;
  /** Test-only multiplier for simulated input and the Snow Day timer. Always 1 for a real camera. */
  speed: number;
  now: () => number;
  seed: () => number;
  download: (bytes: Uint8Array, name: string) => void;
  reload: () => void;
  /** Runs `fn` once after `ms`, also in a hidden tab, where animation frames stop. Returns a cancel function. */
  later: (ms: number, fn: () => void) => () => void;
  /** Runs `fn` again and again, also in a hidden tab. Returns a cancel function. */
  every: (ms: number, fn: () => void) => () => void;
  /** Milliseconds since 1970, right even after the computer slept. */
  wall: () => number;
  cameraSupported: boolean;
  /** The online copy has no server for the camera, so it is for paws only. */
  online?: boolean;
}

const SETTLE_S = 2.6;
const NEUTRAL_MS = 2000;
const SMILE_HOLD_S = 0.4;
/** After this long on one setup step the player may move on anyway. */
const SKIP_AFTER_S = 12;
/** The same for finding the face. The inn then starts and waits for the player there. */
const START_ANYWAY_S = 15;
/** A hidden tab keeps the camera only this long. */
const AWAY_MS = 10_000;
/** Repeats of the same "caught" message closer than this are dropped. */
const CAUGHT_GAP_S = 2.5;

const FAILURES: readonly FailureReason[] = [
  'no-key', 'auth', 'credits', 'network', 'no-camera', 'camera-busy', 'low-fps', 'metric-not-authorized', 'unknown', 'denied', 'no-picture',
  'browser', 'unsupported', 'slow-camera', 'online',
];

export function failureReason(error: unknown): FailureReason {
  if (typeof error !== 'object' || error === null) return 'unknown';
  const { reason, name, message } = error as { reason?: unknown; name?: unknown; message?: unknown };
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  const known = FAILURES.find((f) => f === reason || f === message);
  if (known) return known;
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'no-camera';
  if (name === 'NotReadableError' || name === 'AbortError') return 'camera-busy';
  return 'unknown';
}

export class App {
  screen: ScreenId = 'title';
  dialog: Dialog | null = null;
  save: SaveData;
  night: NightId;

  private readonly d: AppDeps;
  private readonly stepper = new Stepper();
  private readonly guide = new Guide();
  private guideModel: ReturnType<Guide['update']> = null;
  private guideSpoken = '';
  private health: { hasKey: boolean } | null = null;
  private result: NightResult | null = null;
  private skyline: number[] = [];

  /** Simulated clock for Paw Mode. Equals real time when speed is 1. */
  private pawClockMs: number;
  private lastFrameMs: number;

  private dialogBelow: Dialog | null = null;
  private hidden = false;
  /** A night is loaded in the sim and can be continued. */
  private nightRunning = false;
  private settleS: number | null = null;
  private hoverRoom: RoomId | null = null;
  private holdingEyes = false;
  private cameraWanted = false;
  /** The player pressed "Turn on my camera" on the consent screen since this page was loaded. */
  private agreed = false;
  private cancelAway: (() => void) | null = null;
  private readonly breathSources = new Set<'camera' | 'paw'>();
  private cameraTicket = 0;
  private study: StudyClock;
  /** Set while the Snow Day screen is open and the game is healthy. */
  private stopStudyClock: (() => void) | null = null;
  private gagRunning = false;
  /** A miss and a success in the same step means the point was a gift. */
  private copyMissed = false;
  private lastCaught = new Map<string, number>();
  private simTimeS = 0;

  private setup: { step: SetupStep; timeS: number; smileS: number; unseenS: number } | null = null;

  constructor(deps: AppDeps) {
    this.d = deps;
    this.save = deps.store.load();
    this.night = nextNight(this.save);
    this.lastFrameMs = deps.now();
    this.pawClockMs = this.lastFrameMs;
    this.study = new StudyClock(this.save.study, deps.speed, deps.wall());
  }

  start(): void {
    this.applySettings();
    this.showSavedSkyline();
    this.go('title', true);
    // A reload in the middle of a session comes back to it.
    if (this.study.view === 'offer') this.openSnowDay();
  }

  setHealth(health: { hasKey: boolean } | null): void {
    this.health = health;
    if (this.screen === 'consent') this.d.ui.setScreen('consent', this.context());
  }

  // ---------- loop ----------

  frame(nowMs: number): void {
    const { hub, sim, view, audio } = this.d;
    const paw = hub.state.source === 'paw';
    const speed = paw ? this.d.speed : 1;
    const playing = (this.screen === 'night' || this.screen === 'lightsOut') && !this.paused;
    const { dtS, steps } = this.stepper.frame(nowMs, speed, playing);
    const gapMs = Math.max(0, nowMs - this.lastFrameMs);
    this.lastFrameMs = nowMs;

    if (steps > 0) {
      // Spread the hub updates over the steps so blinks and breaths land in the right one.
      const from = paw ? this.pawClockMs : nowMs;
      const span = paw && speed > 1 ? steps * STEP_S * 1000 : paw ? gapMs : 0;
      for (let i = 1; i <= steps; i++) {
        hub.update(from + (span * i) / steps);
        if (hub.state.breath.ready) this.breathSources.add(paw ? 'paw' : 'camera');
        this.route(sim.step(this.simSignal(), hub.drainEvents()));
        // Morning ends the night in the middle of a batch.
        if (this.screen !== 'night' && this.screen !== 'lightsOut') break;
      }
      if (paw) this.pawClockMs = from + span;
    } else {
      if (paw) this.pawClockMs += speed > 1 && playing ? 0 : gapMs;
      hub.update(paw ? this.pawClockMs : nowMs);
      // Input made on menus must not leak into the night.
      if (!playing) hub.drainEvents();
    }

    this.watchCamera();
    if (this.setup && this.screen === 'setup' && !this.dialog) this.stepSetup(dtS);

    const signal = hub.state;
    if (this.screen === 'snowday') this.stepStudy();
    const snapshot = this.nightRunning || this.screen === 'morning' ? sim.snapshot : null;
    view.render(snapshot, signal, this.paused && this.screen !== 'snowday' ? 0 : dtS);
    audio.update(snapshot, signal, dtS);
    this.showSource();
    if (this.screen === 'night') this.presentNight(sim.snapshot, signal);
    if (this.screen === 'lightsOut') this.presentLightsOut(sim.snapshot);
  }

  private showSource(): void {
    const { hub, ui } = this.d;
    const signal = hub.state;
    const cameraOn = hub.stream !== null || (signal.source === 'camera' && signal.tracking !== 'off');
    ui.setSource(cameraOn ? 'camera' : signal.source === 'paw' ? 'paw' : 'none', signal, { dim: cameraOn && hub.dim === true, gain: hub.gain ?? 1 });
  }

  private get paused(): boolean {
    return this.dialog !== null || this.hidden;
  }

  /** Lights Out accepts a held key or button in place of closed eyes (docs/PROCESS_FLOW.md). */
  private simSignal(): SignalState {
    const s = this.d.hub.state;
    if (this.screen !== 'lightsOut') return s;
    if (this.holdingEyes) return { ...s, tracking: 'ok', eyesClosed: true };
    return s;
  }

  private route(events: readonly GameEvent[]): void {
    const { sim, view, audio, ui } = this.d;
    this.simTimeS += STEP_S;
    if (events.length > 0) {
      view.handle(events);
      audio.handle(events);
      this.copyMissed = false;
      for (const e of events) this.react(e);
    }
    const model = this.guide.update(sim.snapshot, events, STEP_S);
    this.guideModel = model;
    if (model && model.text !== this.guideSpoken) {
      this.guideSpoken = model.text;
      ui.announce(model.text);
    }
    if (this.settleS !== null) {
      if (!sim.snapshot.allAsleep) {
        this.settleS = null;
      } else if ((this.settleS -= STEP_S) <= 0) {
        this.settleS = null;
        sim.dispatch({ type: 'beginLightsOut' });
        this.go('lightsOut');
      }
    }
  }

  private react(e: GameEvent): void {
    const { ui } = this.d;
    switch (e.type) {
      case 'knock':
        ui.announce(`Knock knock. ${GUEST_NAMES[e.guest]} is at the door.`);
        break;
      case 'caught': {
        const key = `${e.guest}/${e.what}`;
        if (this.simTimeS - (this.lastCaught.get(key) ?? -Infinity) < CAUGHT_GAP_S) break;
        this.lastCaught.set(key, this.simTimeS);
        const name = GUEST_NAMES[e.guest];
        const words = {
          smile: `${name} caught your smile`, blink: `${name} caught your blink`,
          breath: `${name} breathed with you`, eyesClosed: `${name} is resting too`,
        }[e.what];
        ui.feedback(words, 'warm', e.what);
        break;
      }
      case 'uncurled':
        this.tell('Hello, Pip!', 'warm', 'smile');
        break;
      case 'gagStart':
        this.gagRunning = true;
        break;
      case 'gagSurvived':
        // A joke also ends when Tofu has told it too often. That is no straight face, so do not praise one.
        this.tell(!this.gagRunning ? 'Tofu is tired of that joke now' : e.index >= 2 ? 'Not even a smirk. Tofu gives up!' : `Straight face! ${e.index + 1} of 3`, 'warm', 'still');
        this.gagRunning = false;
        break;
      case 'gagFailed':
        this.gagRunning = false;
        this.tell('Ha! Tofu got you. Same joke again.', 'oops', 'giggle');
        break;
      case 'copyOk':
        this.tell(this.copyMissed ? 'Mochi lets that one count' : this.isLastCopy(e.step) ? 'A perfect copycat!' : 'Copied!', 'warm', 'star');
        break;
      case 'copyMiss':
        this.copyMissed = true;
        this.tell('Not quite. Mochi shows you again.', 'oops', 'watch');
        break;
      case 'giggleSpread':
        this.tell(`The giggles reached ${GUEST_NAMES[e.to]}`, 'oops', 'giggle');
        break;
      case 'drowsy':
        this.tell(`${GUEST_NAMES[e.guest]} is getting sleepy`, 'sleepy', 'zzz');
        break;
      case 'stirred':
        if (e.reason === 'falseEnding') {
          this.tell(e.guest === 'olive' ? 'Olive opened one eye. Just checking!' : `${GUEST_NAMES[e.guest]} snored so loudly it woke ${GUEST_NAMES[e.guest]}`, 'news', 'zzz');
        } else {
          this.tell(`${GUEST_NAMES[e.guest]} is awake again`, 'oops', 'giggle');
        }
        break;
      case 'innHop':
        this.tell('What a gasp! The whole inn jumped', 'news', 'surprise');
        break;
      case 'asleep':
        this.tell(`${GUEST_NAMES[e.guest]} is fast asleep`, 'sleepy', 'zzz');
        break;
      case 'allAsleep':
        this.settleS = SETTLE_S;
        ui.announce('Every guest is asleep. Time for lights out.');
        break;
      case 'chime':
        ui.announce('The chime rang. Open your eyes.');
        break;
      case 'morning':
        this.finishNight(e.result);
        break;
      default:
        break;
    }
  }

  private isLastCopy(step: number): boolean {
    const copy = this.d.sim.snapshot.guests.find((g) => g.copy)?.copy;
    return copy != null && step >= copy.sequence.length - 1;
  }

  private tell(text: string, tone: Parameters<UiPort['feedback']>[1], icon: Parameters<UiPort['feedback']>[2]): void {
    this.d.ui.feedback(text, tone, icon);
    this.d.ui.announce(text);
  }

  // ---------- presentation ----------

  private presentNight(snapshot: GameSnapshot, signal: SignalState): void {
    const { view, ui } = this.d;
    const byPhase = (phase: string): GuestId | null => snapshot.guests.find((g) => g.phase === phase)?.id ?? null;
    const knocking = byPhase('knocking');
    ui.setNight({
      snapshot, signal,
      guide: this.guideModel,
      choosing: byPhase('choosing'),
      knocking,
      hoverRoom: this.hoverRoom,
      settling: this.settleS !== null,
      anchors: {
        guest: snapshot.attending ? view.anchor({ guest: snapshot.attending }) : null,
        door: knocking ? view.anchor({ door: true }) : null,
      },
    });
  }

  private presentLightsOut(snapshot: GameSnapshot): void {
    const signal = this.simSignal();
    const lo = snapshot.lightsOut;
    const phase: LightsOutPhase = lo?.chimed ? 'open' : signal.eyesClosed ? 'wait' : 'close';
    this.d.ui.setLightsOut({
      phase, progress: lo?.progress ?? 0, signal, paw: signal.source === 'paw',
      unseen: signal.source === 'camera' && signal.tracking !== 'ok',
    });
  }

  private context(): ScreenContext {
    return {
      save: this.save, night: this.night, paw: this.d.hub.state.source === 'paw',
      stream: this.d.hub.stream, result: this.result, health: this.health,
      cameraSupported: this.d.cameraSupported, online: this.d.online === true, nightWaits: this.nightRunning, breathFrom: this.breathFrom,
      study: this.study.model(this.d.wall()),
    };
  }

  private get breathFrom(): BreathFrom {
    const from = this.breathSources;
    return from.size === 2 ? 'both' : from.has('paw') ? 'paw' : 'camera';
  }

  private go(screen: ScreenId, force = false): void {
    if (!force && !canMove(this.screen, screen)) return;
    this.screen = screen;
    this.hoverRoom = null;
    this.d.view.setHover(null);
    this.releasePaw();
    this.d.view.setScreen(screen);
    this.d.audio.setScreen(screen);
    this.d.ui.setScreen(screen, this.context());
  }

  private show(dialog: Dialog | null): void {
    this.dialog = dialog;
    this.dialogBelow = null;
    this.releasePaw();
    this.d.ui.setDialog(dialog, this.context());
  }

  private releasePaw(): void {
    this.holdingEyes = false;
    this.d.hub.setPaw({ inhale: false, smile: false, eyesClosed: false, surprise: false });
  }

  private applySettings(): void {
    const s = this.save.settings;
    this.d.view.setSettings(s);
    this.d.audio.setSettings(s);
    this.d.ui.setSettings(s);
  }

  private showSavedSkyline(): void {
    const last = ([3, 2, 1] as const).map((n) => this.save.nights[n]?.skyline).find((s) => s && s.length > 0);
    if (last) this.d.view.setSkyline(last);
  }

  // ---------- nights ----------

  private beginNight(night: NightId): void {
    this.night = night;
    this.result = null;
    this.settleS = null;
    this.guide.reset();
    this.guideModel = null;
    this.guideSpoken = '';
    this.lastCaught.clear();
    this.breathSources.clear();
    this.nightRunning = true;
    this.d.hub.drainEvents();
    this.d.sim.dispatch({ type: 'startNight', night, seed: this.d.seed() });
    this.d.hub.beginRecording();
    this.go('night');
  }

  private finishNight(result: NightResult): void {
    this.result = result;
    this.nightRunning = false;
    this.skyline = this.d.hub.endRecording(SKYLINE_SAMPLES);
    const before = this.save.nights[result.night];
    this.save.nights[result.night] = {
      stars: Math.max(before?.stars ?? 1, result.stars) as 1 | 2 | 3,
      keepsakes: [...new Set([...(before?.keepsakes ?? []), ...result.keepsakes])],
      skyline: this.skyline,
    };
    this.d.store.write(this.save);
    // All zeros tells the world that no breath was recorded; it then shows its default hills.
    this.d.view.setSkyline(this.skyline.length > 0 ? this.skyline : new Array<number>(SKYLINE_SAMPLES).fill(0));
    this.go('morning');
  }

  private abandonNight(): void {
    if (this.nightRunning) this.d.hub.endRecording(SKYLINE_SAMPLES);
    this.nightRunning = false;
    this.settleS = null;
  }

  /** From title, morning or guestbook: play with whatever input is active, or ask for it. */
  private playNight(night: NightId): void {
    if (!isUnlocked(this.save, night)) return;
    this.night = night;
    if (this.d.hub.state.source === 'none') this.go('consent');
    else this.beginNight(night);
  }

  // ---------- camera ----------

  /** The only way to a camera. Whatever button leads here, the player reads the consent screen first. */
  private async startCamera(): Promise<void> {
    const { hub } = this.d;
    if (!this.d.cameraSupported) return this.show({ kind: 'failure', reason: this.d.online ? 'online' : 'browser' });
    if (!this.agreed) {
      // A running night stays as it is behind the consent screen, with its Paw Mode input.
      this.show(null);
      return this.go('consent', true);
    }
    const ticket = ++this.cameraTicket;
    this.show(null);
    this.setup = { step: 'starting', timeS: 0, smileS: 0, unseenS: 0 };
    if (this.screen !== 'setup') this.go('setup', true);
    this.pushSetup();
    try {
      await hub.useCamera();
      if (ticket !== this.cameraTicket) {
        // The player changed their mind while the camera was starting.
        if (!this.cameraWanted) await hub.stop();
        return;
      }
      this.cameraWanted = true;
      if (this.setup?.step === 'starting') this.nextStep('find');
    } catch (error) {
      if (ticket !== this.cameraTicket) return;
      await this.cameraFailed(failureReason(error));
    }
  }

  private async cameraFailed(reason: FailureReason): Promise<void> {
    this.cameraWanted = false;
    this.setup = null;
    this.show({ kind: 'failure', reason });
    await this.quietStop();
  }

  private async stopCamera(): Promise<void> {
    this.cameraTicket++;
    this.cameraWanted = false;
    this.setup = null;
    if (this.nightRunning) this.show({ kind: 'cameraOff', away: false, then: 'night' });
    await this.quietStop();
    if (this.screen === 'setup' && !this.nightRunning) this.go('title');
    this.d.ui.announce('Camera is off.');
  }

  /** Nobody is looking at the page, so nobody should be filmed. */
  private async stopWhileAway(): Promise<void> {
    if (!this.cameraWanted && !this.setup) return;
    this.cameraTicket++;
    this.cameraWanted = false;
    this.setup = null;
    if (this.dialog?.kind !== 'gpuLost') {
      this.show({ kind: 'cameraOff', away: true, then: this.nightRunning ? 'night' : this.screen === 'setup' ? 'setup' : 'menu' });
    }
    await this.quietStop();
    this.showSource();
  }

  private async quietStop(): Promise<void> {
    try {
      await this.d.hub.stop();
    } catch { /* already stopped */ }
  }

  /** The hub drops back to "off" when the session dies on its own. */
  private watchCamera(): void {
    if (!this.cameraWanted) return;
    const s = this.d.hub.state;
    if (s.source === 'camera' && s.tracking !== 'off') return;
    const reason = (this.d.hub as { failure?: FailureReason | null }).failure ?? 'unknown';
    void this.cameraFailed(reason);
  }

  private async switchToPaw(): Promise<void> {
    this.cameraTicket++;
    this.cameraWanted = false;
    this.setup = null;
    await this.quietStop();
    this.d.hub.usePaw();
    this.pawClockMs = Math.max(this.pawClockMs, this.d.now());
    this.show(null);
    if (this.nightRunning) this.backToNight();
    else this.beginNight(this.night);
  }

  private backToNight(): void {
    this.go(this.d.sim.snapshot.lightsOut ? 'lightsOut' : 'night', true);
  }

  private decline(): void {
    if (!this.nightRunning) return void this.leave();
    this.backToNight();
    this.show(this.d.hub.state.source === 'none' ? { kind: 'cameraOff', away: false, then: 'night' } : { kind: 'pause' });
  }

  // ---------- Snow Day ----------

  /** No camera, no Paw Mode, nothing to catch: the guests only pretend to see the player here. */
  private openSnowDay(): void {
    if (!canMove(this.screen, 'snowday')) return;
    this.cameraTicket++;
    this.cameraWanted = false;
    void this.quietStop();
    this.go('snowday');
    // Animation frames stop in a hidden tab, but the session does not.
    this.stopStudyClock ??= this.d.every(1000, () => this.stepStudy());
    this.stepStudy();
  }

  /** Returns true when a phase ended just now. */
  private stepStudy(): boolean {
    const { view, audio, ui } = this.d;
    const now = this.d.wall();
    const bell = this.study.tick(now);
    const state = this.study.state(now);
    view.setStudy(state);
    if (bell) audio.setStudy(state, bell);
    else audio.setStudy(state);
    if (bell) this.studyMoved();
    ui.setStudy(this.study.model(now));
    return bell !== null;
  }

  /** Stores the session and says once what is on now. */
  private studyMoved(): void {
    this.d.store.write(this.save);
    const m = this.study.model(this.d.wall());
    if (this.dialog?.kind === 'endStudy' && (m.view !== 'running' || m.phase !== 'focus')) this.show(null);
    const what = m.phase === 'focus' ? `Focus ${m.round} of ${m.settings.rounds}.` : 'Break time.';
    this.d.ui.announce(m.view === 'done' ? 'The session is over.' : m.view !== 'running' ? 'The timer is ready to set.'
      : m.welcomeBack ? `Welcome back. Next: ${what}` : m.running ? what : 'Paused.');
  }

  private changeStudy(change: (now: number) => boolean): void {
    if (this.screen !== 'snowday') return;
    // A phase that ended just before the click was meant by it, and is over already.
    if (this.stepStudy() || !change(this.d.wall())) return;
    this.studyMoved();
    this.stepStudy();
  }

  private endStudy(): void {
    const m = this.study.model(this.d.wall());
    if (this.screen !== 'snowday' || m.view !== 'running') return;
    if (m.phase === 'focus') this.show({ kind: 'endStudy' });
    else this.changeStudy((now) => this.study.end(now));
  }

  private leaveSnowDay(): void {
    this.stopStudyClock?.();
    this.stopStudyClock = null;
    if (this.screen === 'snowday') this.study.again();
  }

  // ---------- setup ----------

  private nextStep(step: SetupStep): void {
    if (!this.setup) return;
    this.setup.step = step;
    this.setup.timeS = 0;
    this.setup.smileS = 0;
    if (step === 'neutral') {
      const ticket = this.cameraTicket;
      this.d.hub.captureNeutral(NEUTRAL_MS).then(
        () => { if (ticket === this.cameraTicket && this.setup?.step === 'neutral') this.nextStep('smile'); },
        () => { if (ticket === this.cameraTicket && this.setup?.step === 'neutral') this.nextStep('find'); },
      );
    }
    if (step === 'done') {
      this.setup = null;
      if (this.nightRunning) this.backToNight();
      else this.beginNight(this.night);
      return;
    }
    this.pushSetup();
  }

  private stepSetup(dtS: number): void {
    const setup = this.setup;
    if (!setup) return;
    setup.timeS += dtS;
    // Adds up over retries, so a face that comes and goes cannot trap the player here.
    if (setup.step === 'find' || setup.step === 'neutral') setup.unseenS += dtS;
    const s = this.d.hub.state;
    const seen = s.tracking === 'ok' || s.tracking === 'warming';
    if (setup.step === 'find' && seen && s.hint === null && setup.timeS > 0.8) return this.nextStep('neutral');
    if (setup.step === 'smile') {
      setup.smileS = s.smile > 0.5 ? setup.smileS + dtS : 0;
      if (setup.smileS >= SMILE_HOLD_S) return this.nextStep(s.breath.ready ? 'done' : 'breath');
    }
    if (setup.step === 'breath' && s.breath.ready && setup.timeS > 1) return this.nextStep('done');
    this.pushSetup();
  }

  private pushSetup(): void {
    const setup = this.setup;
    if (!setup) return;
    const s = this.d.hub.state;
    const progress = {
      starting: 0, find: 0, neutral: (setup.timeS * 1000) / NEUTRAL_MS, smile: s.smile, breath: setup.timeS / 12, done: 1,
    }[setup.step];
    const model: SetupModel = {
      step: setup.step, hint: s.hint, progress: Math.min(1, Math.max(0, progress)),
      canSkip: setup.step === 'find' ? setup.unseenS > START_ANYWAY_S
        : (setup.step === 'smile' || setup.step === 'breath') && setup.timeS > SKIP_AFTER_S,
    };
    this.d.ui.setSetup(model, this.d.hub.stream);
  }

  // ---------- intents ----------

  act(intent: Intent): void {
    const { hub, sim, view, ui } = this.d;
    switch (intent.type) {
      case 'playCamera':
        if (this.d.cameraSupported) this.go('consent');
        else this.show({ kind: 'failure', reason: this.d.online ? 'online' : 'browser' });
        break;
      case 'agree':
        this.agreed = true;
        void this.startCamera();
        break;
      case 'decline': this.decline(); break;
      case 'playPaw': void this.switchToPaw(); break;
      case 'retryCamera': void this.startCamera(); break;
      case 'stopCamera': void this.stopCamera(); break;
      case 'skipStep':
        if (this.setup?.step === 'smile') this.nextStep(hub.state.breath.ready ? 'done' : 'breath');
        else if (this.setup?.step === 'breath' || this.setup?.step === 'find') this.nextStep('done');
        break;
      case 'home': void this.leave(); break;
      case 'pickNight':
        if (isUnlocked(this.save, intent.night)) {
          this.night = intent.night;
          ui.setScreen('title', this.context());
        }
        break;
      case 'openDoor':
        if (this.screen === 'night' && !this.paused) sim.dispatch({ type: 'openDoor' });
        break;
      case 'chooseRoom': this.chooseRoom(intent.room); break;
      case 'previewRoom':
        if (this.hoverRoom !== intent.room) {
          this.hoverRoom = intent.room;
          view.setHover(intent.room ? { room: intent.room } : null);
        }
        break;
      case 'attend':
        if (this.screen === 'night' && !this.paused) sim.dispatch({ type: 'attend', guest: intent.guest });
        break;
      case 'pause': this.pause(); break;
      case 'resume':
        if (this.dialog?.kind === 'pause' || (this.dialog?.kind === 'cameraOff' && this.dialog.then === 'menu')) this.show(null);
        break;
      case 'openSettings': {
        const below = this.dialog;
        this.show({ kind: 'settings' });
        this.dialogBelow = below;
        break;
      }
      case 'closeSettings': if (this.dialog?.kind === 'settings') this.show(this.dialogBelow); break;
      case 'settings':
        this.save.settings = { ...this.save.settings, ...intent.patch };
        this.applySettings();
        this.d.store.write(this.save);
        break;
      case 'erase': {
        const settings = this.save.settings;
        this.d.store.erase();
        this.save = { ...defaultSave(), settings };
        this.study = new StudyClock(this.save.study, this.d.speed, this.d.wall());
        this.night = this.nightRunning ? this.night : 1;
        this.skyline = [];
        view.setSkyline(new Array<number>(SKYLINE_SAMPLES).fill(0));
        ui.announce('The guestbook is empty again.');
        if (this.screen === 'title' || this.screen === 'guestbook') ui.setScreen(this.screen, this.context());
        break;
      }
      case 'nextNight': this.playNight(this.night < 3 ? ((this.night + 1) as NightId) : 1); break;
      case 'replayNight': this.playNight(intent.night); break;
      case 'guestbook': this.go('guestbook'); break;
      case 'savePostcard': void this.savePostcard(); break;
      case 'paw':
        if (this.paused) break;
        if (this.screen === 'lightsOut' && intent.input.eyesClosed !== undefined) this.holdingEyes = intent.input.eyesClosed;
        hub.setPaw(intent.input);
        break;
      case 'pawBlink': if (!this.paused) hub.pawBlink(); break;
      case 'holdEyes': this.holdingEyes = intent.on && this.screen === 'lightsOut' && !this.paused; break;
      case 'snowday': this.openSnowDay(); break;
      case 'studySet':
        if (this.screen === 'snowday' && this.study.set(intent.patch)) {
          this.d.store.write(this.save);
          this.stepStudy();
        }
        break;
      case 'studyStart': this.changeStudy((now) => this.study.start(now)); break;
      case 'studyCarryOn': this.changeStudy((now) => this.study.carryOn(now)); break;
      case 'studyToggle': this.changeStudy((now) => this.study.toggle(now)); break;
      case 'studySkip': this.changeStudy((now) => this.study.skip(now)); break;
      case 'studyEnd': this.endStudy(); break;
      case 'studyEndNow':
        if (this.dialog?.kind !== 'endStudy') break;
        this.show(null);
        this.changeStudy((now) => this.study.end(now));
        break;
      case 'studyKeep': if (this.dialog?.kind === 'endStudy') this.show(null); break;
      case 'studyAgain': this.changeStudy(() => this.study.again()); break;
      case 'reload': this.d.reload(); break;
    }
  }

  private chooseRoom(room: RoomId): void {
    const { sim, ui } = this.d;
    if (this.screen !== 'night' || this.paused) return;
    const guest = sim.snapshot.guests.find((g) => g.phase === 'choosing');
    if (!guest) return;
    const taken = sim.snapshot.roomOf[room];
    if (taken) {
      ui.announce(`${ROOM_NAMES[room]} is taken by ${GUEST_NAMES[taken]}.`);
      return;
    }
    this.hoverRoom = null;
    this.d.view.setHover(null);
    sim.dispatch({ type: 'assignRoom', guest: guest.id, room });
    ui.announce(`${GUEST_NAMES[guest.id]} takes the ${ROOM_NAMES[room]}.`);
  }

  private async leave(): Promise<void> {
    this.cameraTicket++;
    this.cameraWanted = false;
    this.setup = null;
    this.abandonNight();
    this.leaveSnowDay();
    this.show(null);
    this.night = nextNight(this.save);
    this.showSavedSkyline();
    this.go('title', true);
    // The camera is always off at the front door.
    await this.quietStop();
  }

  private pause(): void {
    if ((this.screen === 'night' || this.screen === 'lightsOut') && !this.dialog) this.show({ kind: 'pause' });
  }

  private async savePostcard(): Promise<void> {
    const { ui, view } = this.d;
    ui.postcard('busy');
    try {
      const bytes = await view.capturePostcard(`Night ${this.night} at Copycat Inn`);
      this.d.download(bytes, `copycat-inn-night-${this.night}.png`);
      ui.postcard('saved');
    } catch {
      ui.postcard('failed');
    }
  }

  /** The frame loop has ended, so nothing would notice a camera that is still on. It goes off first. */
  fatal(detail: string): void {
    this.cameraTicket++;
    this.cameraWanted = false;
    this.setup = null;
    if (this.stopStudyClock) {
      this.stopStudyClock();
      this.stopStudyClock = null;
      // The session itself is stored, and a reload offers to go on with it.
      this.d.audio.setStudy({ ...this.study.state(this.d.wall()), running: false });
    }
    void this.quietStop().then(() => this.showSource());
    this.show({ kind: 'fatal', detail });
  }
  gpuLost(lost: boolean): void {
    if (lost) this.show({ kind: 'gpuLost' });
    else if (this.dialog?.kind === 'gpuLost') {
      this.show(!this.nightRunning ? null
        : this.d.hub.state.source === 'none' ? { kind: 'cameraOff', away: true, then: 'night' } : { kind: 'pause' });
    }
  }

  // ---------- raw input from main.ts ----------

  setHidden(hidden: boolean): void {
    this.hidden = hidden;
    if (this.screen === 'snowday') {
      if (this.stopStudyClock) this.stepStudy();
      return;
    }
    this.cancelAway?.();
    this.cancelAway = null;
    if (hidden) {
      if (this.cameraWanted || this.setup) this.cancelAway = this.d.later(AWAY_MS, () => void this.stopWhileAway());
      this.releasePaw();
      this.pause();
    }
  }

  pointerMove(x: number, y: number): boolean {
    if (this.screen !== 'night' || this.paused) return false;
    const hit = this.d.view.pick(x, y);
    const snap = this.d.sim.snapshot;
    const choosing = snap.guests.some((g) => g.phase === 'choosing');
    const target = !hit ? null
      : choosing && hit.room && !snap.roomOf[hit.room] ? { room: hit.room }
      : hit.door && snap.guests.some((g) => g.phase === 'knocking') ? { door: true }
      : hit.guest && this.canAttend(hit.guest) ? { guest: hit.guest }
      : null;
    this.hoverRoom = target && 'room' in target && target.room ? target.room : null;
    this.d.view.setHover(target);
    return target !== null;
  }

  pointerDown(x: number, y: number): void {
    if (this.screen !== 'night' || this.paused) return;
    const hit = this.d.view.pick(x, y);
    if (!hit) return;
    const guests = this.d.sim.snapshot.guests;
    if (hit.room && guests.some((g) => g.phase === 'choosing')) this.chooseRoom(hit.room);
    else if (hit.door && guests.some((g) => g.phase === 'knocking')) this.act({ type: 'openDoor' });
    else if (hit.guest && this.canAttend(hit.guest)) this.act({ type: 'attend', guest: hit.guest });
  }

  private canAttend(id: GuestId): boolean {
    const g = this.d.sim.snapshot.guests.find((x) => x.id === id);
    return g !== undefined && (g.phase === 'awake' || g.phase === 'drowsy');
  }

  /** Snow Day has three keys: Space, Escape and M. */
  private studyKey(code: string, down: boolean, repeat: boolean, onControl: boolean): boolean {
    if (!down || repeat || this.dialog) return false;
    if (code === 'KeyM') { this.act({ type: 'settings', patch: { muted: !this.save.settings.muted } }); return true; }
    if (code !== 'Space' || onControl || this.study.view !== 'running') return false;
    this.act({ type: 'studyToggle' });
    return true;
  }

  /** Paw Mode keys belong to the signal hub. Returns true when the key was used. `onControl` is true when a button or slider has the focus. */
  key(code: string, down: boolean, repeat: boolean, onControl: boolean): boolean {
    if (down && code === 'Escape' && !repeat) {
      if (this.dialog?.kind === 'settings') this.act({ type: 'closeSettings' });
      else if (this.dialog?.kind === 'pause') this.act({ type: 'resume' });
      else if (this.dialog?.kind === 'endStudy') this.act({ type: 'studyKeep' });
      else if (this.screen === 'snowday') { if (!this.dialog) this.endStudy(); }
      else this.pause();
      return true;
    }
    if (this.screen === 'snowday') return this.studyKey(code, down, repeat, onControl);
    if (this.dialog || (this.screen !== 'night' && this.screen !== 'lightsOut')) return false;
    if (this.screen === 'lightsOut' && code === 'Space' && !onControl) {
      this.holdingEyes = down;
      return true;
    }
    if (!down || repeat) return false;
    if (code === 'KeyP') { this.pause(); return true; }
    if (code === 'KeyM') { this.act({ type: 'settings', patch: { muted: !this.save.settings.muted } }); return true; }
    if (this.screen !== 'night') return false;
    const guests = this.d.sim.snapshot.guests;
    if (code === 'Enter' && !onControl && guests.some((g) => g.phase === 'knocking')) {
      this.act({ type: 'openDoor' });
      return true;
    }
    const room = ROOM_KEYS[code];
    if (room && guests.some((g) => g.phase === 'choosing')) { this.chooseRoom(room); return true; }
    if ((code === 'ArrowRight' || code === 'ArrowLeft') && !onControl) {
      const awake = guests.filter((g) => this.canAttend(g.id));
      if (awake.length === 0) return false;
      const at = awake.findIndex((g) => g.id === this.d.sim.snapshot.attending);
      const next = awake[(at + (code === 'ArrowRight' ? 1 : awake.length - 1) + awake.length) % awake.length];
      if (next) this.act({ type: 'attend', guest: next.id });
      return true;
    }
    return false;
  }
}

/** Same order as the key rack: upper floor left to right, then ground floor. */
const ROOM_KEYS: Readonly<Record<string, RoomId>> = {
  Digit1: 'moon', Digit2: 'quilt', Digit3: 'attic', Digit4: 'hearth', Digit5: 'pantry',
};
