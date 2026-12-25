import { beforeEach, describe, expect, it } from 'vitest';
import { App, failureReason } from '../../src/app/app.ts';
import type { SaveStore } from '../../src/app/save.ts';
import { defaultSave } from '../../src/app/save.ts';
import type { SaveData } from '../../src/app/ports.ts';
import type { GameEvent, NightResult } from '../../src/shared/contracts.ts';
import { FakeAudio, FakeHub, FakeSim, FakeUi, FakeView, guest, signal, snapshot } from './fakes.ts';

const RESULT: NightResult = { night: 1, stars: 3, strayGiggles: 0, goodNeighbours: 2, keepsakes: ['pip'] };
const flush = async (): Promise<void> => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

let hub: FakeHub, sim: FakeSim, view: FakeView, audio: FakeAudio, ui: FakeUi, app: App, clock: number;
let stored: SaveData, writes: number, downloads: string[];
let timers: { ms: number; fn: () => void }[];
/** Wall clock, and the interval that also runs in a hidden tab. */
let wall: number, beat: (() => void) | null;

function make(speed = 1, cameraSupported = true, saved = defaultSave()): void {
  hub = new FakeHub(); sim = new FakeSim(); view = new FakeView(); audio = new FakeAudio(); ui = new FakeUi();
  clock = 1000; wall = Date.UTC(2026, 11, 25, 12); beat = null; stored = saved; writes = 0; downloads = []; timers = [];
  const store: SaveStore = { load: () => stored, write: (s) => { stored = structuredClone(s); writes++; }, erase: () => { stored = defaultSave(); } };
  app = new App({
    hub, sim, view, audio, ui, store, speed, cameraSupported,
    now: () => clock, seed: () => 7, download: (_b, n) => downloads.push(n), reload: () => {},
    wall: () => wall,
    every: (_ms, fn) => { beat = fn; return () => { beat = null; }; },
    later: (ms, fn) => {
      const timer = { ms, fn };
      timers.push(timer);
      return () => { timers = timers.filter((t) => t !== timer); };
    },
  });
  app.start();
  app.frame(clock);
}
const tick = (ms: number): void => { clock += ms; wall += ms; app.frame(clock); };
const run = (s: number): void => { for (let t = 0; t < s * 1000; t += 40) tick(40); };
const paw = async (): Promise<void> => { app.act({ type: 'playPaw' }); await flush(); };

beforeEach(() => make());

describe('nights', () => {
  it('starts night 1 in Paw Mode and records the breath', async () => {
    await paw();
    expect(app.screen).toBe('night');
    expect(sim.commands).toEqual([{ type: 'startNight', night: 1, seed: 7 }]);
    expect(hub.recording).toBe(true);
  });

  it('runs one sim step per 1/30 s and clamps long hitches', async () => {
    await paw();
    run(2);
    expect(sim.steps.length).toBeGreaterThanOrEqual(59);
    expect(sim.steps.length).toBeLessThanOrEqual(61);
    const before = sim.steps.length;
    tick(30_000);
    expect(sim.steps.length - before).toBeLessThanOrEqual(8);
  });

  it('speeds up simulated input only, with a steady clock for the hub', async () => {
    make(8);
    await paw();
    hub.updates = [];
    run(1);
    expect(sim.steps.length).toBeGreaterThan(230);
    expect(hub.updates.every((t, i) => i === 0 || t >= hub.updates[i - 1]!)).toBe(true);
    expect(hub.updates.at(-1)! - hub.updates[0]!).toBeGreaterThan(7500);

    hub.state = signal({ source: 'camera', tracking: 'ok' });
    sim.steps = [];
    run(1);
    expect(sim.steps.length).toBeLessThan(35);
    expect(hub.updates.at(-1)).toBe(clock);
  });

  it('sends game events to the world and the audio', async () => {
    await paw();
    sim.next = [{ type: 'knock', guest: 'pip' }];
    tick(40);
    expect(view.handled).toEqual(audio.handled);
    expect(ui.said.at(-1)).toContain('Pip is at the door');
  });

  it('goes to lights out, then saves the morning', async () => {
    await paw();
    sim.snapshot = snapshot({ allAsleep: true });
    sim.next = [{ type: 'allAsleep' }];
    run(3);
    expect(app.screen).toBe('lightsOut');
    expect(sim.commands.at(-1)).toEqual({ type: 'beginLightsOut' });

    expect(app.key('Space', true, false, false)).toBe(true);
    tick(40);
    expect(sim.steps.at(-1)).toMatchObject({ eyesClosed: true, tracking: 'ok' });
    app.key('Space', false, false, false);
    tick(40);
    expect(sim.steps.at(-1)!.eyesClosed).toBe(false);

    sim.next = [{ type: 'morning', result: RESULT }];
    tick(40);
    expect(app.screen).toBe('morning');
    expect(stored.nights[1]).toEqual({ stars: 3, keepsakes: ['pip'], skyline: [0.2, 0.8] });
    expect(view.skylines.at(-1)).toEqual([0.2, 0.8]);

    app.act({ type: 'nextNight' });
    expect(sim.commands.at(-1)).toMatchObject({ type: 'startNight', night: 2 });
  });

  it('tells the morning whose breathing drew the hills', async () => {
    const morning = (): void => { sim.next = [{ type: 'morning', result: RESULT }]; run(0.2); };
    await paw();
    run(0.2);
    sim.snapshot = snapshot({ allAsleep: true });
    sim.next = [{ type: 'allAsleep' }];
    run(3);
    morning();
    expect(app.screen).toBe('morning');
    expect(ui.ctx!.breathFrom).toBe('paw');

    app.act({ type: 'replayNight', night: 1 });
    run(0.2);
    hub.state = signal({ source: 'camera', tracking: 'ok', breath: { ready: true, level: 0.5, phase: 'inhale' } });
    run(0.2);
    sim.next = [{ type: 'allAsleep' }];
    run(3);
    morning();
    expect(ui.ctx!.breathFrom).toBe('both');
  });

  it('keeps the best stars and passes zeros when no breath was recorded', async () => {
    stored.nights[1] = { stars: 3, keepsakes: ['olive'], skyline: [1] };
    app.act({ type: 'pickNight', night: 1 });
    await paw();
    hub.skyline = [];
    sim.next = [{ type: 'morning', result: { ...RESULT, stars: 1 } }];
    tick(40);
    expect(stored.nights[1]).toMatchObject({ stars: 3, keepsakes: ['olive', 'pip'] });
    expect(new Set(view.skylines.at(-1))).toEqual(new Set([0]));
  });

  it('does not open a locked night', () => {
    app.act({ type: 'pickNight', night: 3 });
    expect(app.night).toBe(1);
  });

  it('saves a postcard only when asked', async () => {
    await paw();
    sim.next = [{ type: 'morning', result: RESULT }];
    tick(40);
    expect(downloads).toEqual([]);
    app.act({ type: 'savePostcard' });
    await flush();
    expect(downloads).toEqual(['copycat-inn-night-1.png']);
    expect(ui.card).toBe('saved');
  });
});

describe('what the player is told', () => {
  const after = (...events: GameEvent[]): string | undefined => {
    sim.next = events;
    tick(40);
    return ui.toasts.at(-1);
  };
  beforeEach(paw);

  it('never blames the player for a false ending', () => {
    expect(after({ type: 'stirred', guest: 'bramble', reason: 'falseEnding' })).toContain('snored so loudly');
    expect(after({ type: 'stirred', guest: 'olive', reason: 'falseEnding' })).toContain('one eye');
    expect(after({ type: 'stirred', guest: 'bramble', reason: 'giggle' })).toBe('Bramble is awake again');
  });

  it('counts Mochi\'s steps from the snapshot', () => {
    sim.snapshot = snapshot({ guests: [guest({ id: 'mochi', copy: { sequence: ['smile', 'blink', 'breath', 'smile', 'eyesClosed'], step: 3, showing: false } })] });
    expect(after({ type: 'copyOk', step: 3 })).toBe('Copied!');
    expect(after({ type: 'copyOk', step: 4 })).toBe('A perfect copycat!');
    expect(after({ type: 'copyMiss', step: 2 }, { type: 'copyOk', step: 2 })).toBe('Mochi lets that one count');
  });

  it('praises a straight face only when there was one', () => {
    expect(after({ type: 'gagStart', index: 0 }, { type: 'gagSurvived', index: 0 })).toBe('Straight face! 1 of 3');
    expect(after({ type: 'gagStart', index: 1 }, { type: 'gagFailed', index: 1 })).toContain('Tofu got you');
    expect(after({ type: 'gagSurvived', index: 1 })).toBe('Tofu is tired of that joke now');
  });
});

describe('rooms and pointer', () => {
  beforeEach(async () => {
    await paw();
    sim.snapshot = snapshot({ guests: [guest({ id: 'pip', room: 'moon' }), guest({ id: 'bramble', phase: 'choosing' })], roomOf: { moon: 'pip' }, attending: 'pip' });
  });

  it('assigns a free room by click, key and rack, never a taken one', () => {
    view.under = { room: 'moon' };
    app.pointerDown(1, 1);
    app.key('Digit1', true, false, false);
    expect(sim.commands.filter((c) => c.type === 'assignRoom')).toEqual([]);
    expect(ui.said.at(-1)).toContain('taken by Pip');
    app.key('Digit5', true, false, false);
    app.act({ type: 'chooseRoom', room: 'quilt' });
    view.under = { room: 'attic' };
    app.pointerDown(1, 1);
    expect(sim.commands.slice(1)).toEqual(['pantry', 'quilt', 'attic'].map((room) => ({ type: 'assignRoom', guest: 'bramble', room })));
  });

  it('highlights only what can be used', () => {
    view.under = { room: 'moon' };
    expect(app.pointerMove(1, 1)).toBe(false);
    view.under = { room: 'attic' };
    expect(app.pointerMove(1, 1)).toBe(true);
    expect(view.hover).toEqual({ room: 'attic' });
  });
});

describe('pausing', () => {
  it('freezes the sim while paused, and lets go of held keys', async () => {
    await paw();
    app.act({ type: 'paw', input: { smile: true } });
    expect(hub.paw['smile']).toBe(true);
    app.key('Escape', true, false, false);
    expect(ui.dialog).toEqual({ kind: 'pause' });
    expect(hub.paw['smile']).toBe(false);
    const steps = sim.steps.length;
    run(1);
    expect(sim.steps.length).toBe(steps);
    app.key('Escape', true, false, false);
    run(0.2);
    expect(sim.steps.length).toBeGreaterThan(steps);
  });

  it('drops blinks made on the pause screen', async () => {
    await paw();
    app.act({ type: 'pause' });
    hub.queue.push({ type: 'blink' });
    tick(40);
    app.act({ type: 'resume' });
    run(0.2);
    expect(sim.seen).toEqual([]);
  });

  it('pauses when the tab is hidden and waits for the player to resume', async () => {
    await paw();
    app.setHidden(true);
    app.setHidden(false);
    expect(ui.dialog).toEqual({ kind: 'pause' });
  });

  it('returns from settings to the pause card', async () => {
    await paw();
    app.act({ type: 'pause' });
    app.act({ type: 'openSettings' });
    app.act({ type: 'settings', patch: { volume: 0.2 } });
    app.act({ type: 'closeSettings' });
    expect(ui.dialog).toEqual({ kind: 'pause' });
    expect(stored.settings.volume).toBe(0.2);
  });
});

describe('camera', () => {
  const toSetup = async (): Promise<void> => {
    app.act({ type: 'playCamera' });
    expect(app.screen).toBe('consent');
    expect(hub.camera).toBeNull();
    app.act({ type: 'agree' });
    hub.camera!.resolve();
    await flush();
  };

  it('never touches the camera before the player agrees, then walks through setup', async () => {
    await toSetup();
    expect(ui.setup!.step).toBe('find');
    hub.state = signal({ source: 'camera', tracking: 'lost', hint: 'Too dark' });
    run(2);
    expect(ui.setup).toMatchObject({ step: 'find', hint: 'Too dark' });
    hub.state = signal({ source: 'camera', tracking: 'warming' });
    run(1);
    expect(ui.setup!.step).toBe('neutral');
    hub.neutral!();
    await flush();
    expect(ui.setup!.step).toBe('smile');
    hub.state = signal({ source: 'camera', tracking: 'ok', smile: 0.9, breath: { ready: true, level: 0.5, phase: 'inhale' } });
    run(0.6);
    expect(app.screen).toBe('night');
  });

  it('lets the player move on when a smile is never seen', async () => {
    await toSetup();
    hub.state = signal({ source: 'camera', tracking: 'ok' });
    run(1);
    hub.neutral!();
    await flush();
    expect(ui.setup!.canSkip).toBe(false);
    run(13);
    expect(ui.setup!.canSkip).toBe(true);
    app.act({ type: 'skipStep' });
    expect(ui.setup!.step).toBe('breath');
  });

  it('names the problem and stops the camera on failure', async () => {
    app.act({ type: 'playCamera' });
    app.act({ type: 'agree' });
    hub.camera!.reject(Object.assign(new Error('x'), { reason: 'auth' }));
    await flush();
    expect(ui.dialog).toEqual({ kind: 'failure', reason: 'auth' });
    expect(hub.stops).toBe(1);
  });

  it('releases a camera that opens after the player has left', async () => {
    app.act({ type: 'playCamera' });
    app.act({ type: 'agree' });
    app.act({ type: 'home' });
    await flush();
    const stops = hub.stops;
    hub.camera!.resolve();
    await flush();
    expect(hub.stops).toBe(stops + 1);
    expect(app.screen).toBe('title');
  });

  it('keeps the night when the camera is stopped, and continues it in Paw Mode', async () => {
    await toSetup();
    hub.state = signal({ source: 'camera', tracking: 'ok', smile: 1, breath: { ready: true, level: 0, phase: 'pause' } });
    run(1);
    hub.neutral!();
    await flush();
    run(1);
    expect(app.screen).toBe('night');
    app.act({ type: 'stopCamera' });
    await flush();
    expect(ui.dialog).toEqual({ kind: 'cameraOff', away: false, then: 'night' });
    await paw();
    expect(app.screen).toBe('night');
    expect(sim.commands.filter((c) => c.type === 'startNight')).toHaveLength(1);
  });

  const toCameraNight = async (): Promise<void> => {
    await toSetup();
    hub.state = signal({ source: 'camera', tracking: 'ok', smile: 1, breath: { ready: true, level: 0, phase: 'pause' } });
    run(1);
    hub.neutral!();
    await flush();
    run(1);
    expect(app.screen).toBe('night');
  };
  const nightsStarted = (): number => sim.commands.filter((c) => c.type === 'startNight').length;

  it('asks for consent before every first camera, whatever button leads there', async () => {
    await paw();
    app.act({ type: 'pause' });
    app.act({ type: 'retryCamera' });
    await flush();
    expect(hub.camera).toBeNull();
    expect(app.screen).toBe('consent');
    expect(ui.dialog).toBeNull();
    expect(ui.ctx!.nightWaits).toBe(true);
    const steps = sim.steps.length;
    run(1);
    expect(sim.steps.length).toBe(steps);

    app.act({ type: 'decline' });
    await flush();
    expect(app.screen).toBe('night');
    expect(ui.dialog).toEqual({ kind: 'pause' });
    expect(hub.state.source).toBe('paw');
    expect(hub.camera).toBeNull();

    app.act({ type: 'retryCamera' });
    app.act({ type: 'agree' });
    expect(hub.camera).not.toBeNull();
    hub.camera!.resolve();
    await flush();
    hub.state = signal({ source: 'camera', tracking: 'ok', smile: 1, breath: { ready: true, level: 0, phase: 'pause' } });
    run(1);
    hub.neutral!();
    await flush();
    run(1);
    expect(app.screen).toBe('night');
    expect(nightsStarted()).toBe(1);
  });

  it('returns to Lights Out when consent is declined there', async () => {
    await paw();
    sim.snapshot = snapshot({ lightsOut: { progress: 0.2, chimed: false }, allAsleep: true });
    app.act({ type: 'pause' });
    app.act({ type: 'retryCamera' });
    app.act({ type: 'decline' });
    expect(app.screen).toBe('lightsOut');
  });

  it('does not ask again after the player has agreed once', async () => {
    await toCameraNight();
    app.act({ type: 'stopCamera' });
    await flush();
    hub.camera = null;
    app.act({ type: 'retryCamera' });
    expect(app.screen).toBe('setup');
    expect(hub.camera).not.toBeNull();
  });

  it('declining from the front door goes back there', async () => {
    app.act({ type: 'playCamera' });
    app.act({ type: 'decline' });
    await flush();
    expect(app.screen).toBe('title');
  });

  it('names the browser problem before consent and never opens a camera there', async () => {
    make(1, false);
    app.act({ type: 'playCamera' });
    expect(app.screen).toBe('title');
    expect(ui.dialog).toEqual({ kind: 'failure', reason: 'browser' });
    await paw();
    expect(app.screen).toBe('night');
    app.act({ type: 'pause' });
    app.act({ type: 'retryCamera' });
    expect(ui.dialog).toEqual({ kind: 'failure', reason: 'browser' });
    expect(hub.state.source).toBe('paw');
    expect(hub.camera).toBeNull();
  });

  it('a fatal game error turns the camera off and clears the badge', async () => {
    await toCameraNight();
    tick(40);
    expect(ui.source).toBe('camera');
    app.fatal('Oh no');
    await flush();
    expect(hub.state.source).toBe('none');
    expect(ui.source).toBe('none');
    expect(ui.dialog).toEqual({ kind: 'fatal', detail: 'Oh no' });
  });

  it('a hidden tab loses the camera after ten seconds, and one press brings it back', async () => {
    await toCameraNight();
    const stops = hub.stops;
    app.setHidden(true);
    expect(timers.map((t) => t.ms)).toEqual([10_000]);
    app.setHidden(false);
    expect(timers).toEqual([]);
    expect(hub.stops).toBe(stops);

    app.setHidden(true);
    timers[0]!.fn();
    await flush();
    expect(hub.stops).toBe(stops + 1);
    expect(ui.source).toBe('none');
    app.setHidden(false);
    tick(40);
    expect(ui.dialog).toEqual({ kind: 'cameraOff', away: true, then: 'night' });
    hub.camera = null;
    app.act({ type: 'retryCamera' });
    expect(hub.camera).not.toBeNull();
    expect(nightsStarted()).toBe(1);
  });

  it('a camera still starting in a hidden tab is given up too', async () => {
    app.act({ type: 'playCamera' });
    app.act({ type: 'agree' });
    app.setHidden(true);
    timers[0]!.fn();
    await flush();
    const stops = hub.stops;
    hub.camera!.resolve();
    await flush();
    expect(hub.stops).toBe(stops + 1);
    expect(ui.dialog).toEqual({ kind: 'cameraOff', away: true, then: 'setup' });
  });

  it('a hidden tab without a camera starts no timer', async () => {
    await paw();
    app.setHidden(true);
    expect(timers).toEqual([]);
  });

  it('offers to start anyway when the face is not found, even if it comes and goes', async () => {
    await toSetup();
    hub.state = signal({ source: 'camera', tracking: 'lost' });
    run(8);
    expect(ui.setup).toMatchObject({ step: 'find', canSkip: false });
    hub.state = signal({ source: 'camera', tracking: 'warming' });
    run(1);
    expect(ui.setup!.step).toBe('neutral');
    // The face left during the capture, so the hub gives up on it.
    hub.state = signal({ source: 'camera', tracking: 'lost' });
    hub.failNeutral!();
    await flush();
    expect(ui.setup!.step).toBe('find');
    run(7);
    expect(ui.setup).toMatchObject({ step: 'find', canSkip: true });
    app.act({ type: 'skipStep' });
    expect(app.screen).toBe('night');
  });

  it('notices when the session dies by itself', async () => {
    await toSetup();
    hub.state = signal();
    tick(40);
    await flush();
    expect(ui.dialog).toEqual({ kind: 'failure', reason: 'unknown' });
  });

  it('understands browser camera errors', () => {
    const err = (name: string): Error => Object.assign(new Error('m'), { name });
    expect(['NotAllowedError', 'NotFoundError', 'NotReadableError', 'Other'].map((n) => failureReason(err(n))))
      .toEqual(['denied', 'no-camera', 'camera-busy', 'unknown']);
    expect(failureReason(new Error('credits'))).toBe('credits');
    expect(failureReason(null)).toBe('unknown');
  });
});

it('erases the guestbook but keeps the settings', () => {
  app.act({ type: 'settings', patch: { muted: true } });
  app.save.nights[1] = { stars: 2, keepsakes: [], skyline: [] };
  app.act({ type: 'erase' });
  expect(app.save).toMatchObject({ nights: {}, settings: { muted: true } });
  expect(stored.nights).toEqual({});
  expect(writes).toBe(1);
});

describe('Snow Day', () => {
  const MIN = 60_000;
  /** Time passes with the tab in view. */
  const pass = (ms: number): void => { wall += ms; clock += 16; app.frame(clock); };
  const short = (): void => {
    app.act({ type: 'snowday' });
    app.act({ type: 'studySet', patch: { focusMin: 5, breakMin: 1, rounds: 2 } });
    app.act({ type: 'studyStart' });
  };

  it('opens without any signal source and leaves the guests alone', async () => {
    app.act({ type: 'snowday' });
    await flush();
    tick(16);
    expect(app.screen).toBe('snowday');
    expect(hub.camera).toBeNull();
    expect(hub.state.source).toBe('none');
    expect(ui.source).toBe('none');
    view.under = { guest: 'pip' };
    expect(app.pointerMove(5, 5)).toBe(false);
    app.pointerDown(5, 5);
    expect(view.hover).toBeNull();
    expect(sim.commands).toEqual([]);
    expect(view.study).toEqual({ phase: 'ready', running: false, progress: 0, remainingS: 1500, round: 1 });
  });

  it('shows the big clock what is being set, and remembers it', () => {
    app.act({ type: 'snowday' });
    app.act({ type: 'studySet', patch: { focusMin: 40 } });
    expect(view.study!.remainingS).toBe(2400);
    expect(stored.study.settings).toEqual({ focusMin: 40, breakMin: 5, rounds: 4 });
  });

  it('runs focus, break and focus, and rings once for each', () => {
    short();
    pass(2 * MIN);
    expect(audio.study).toEqual({ phase: 'focus', running: true, progress: 0.4, remainingS: 180, round: 1 });
    pass(3 * MIN);
    pass(16);
    expect(audio.bells).toEqual(['focusDone']);
    expect(view.study).toMatchObject({ phase: 'break', running: true, round: 1 });
    pass(MIN);
    expect(audio.bells).toEqual(['focusDone', 'breakDone']);
    expect(ui.study).toMatchObject({ phase: 'focus', round: 2, time: '5:00' });
    pass(5 * MIN);
    pass(16);
    expect(audio.bells).toEqual(['focusDone', 'breakDone', 'focusDone']);
    expect(ui.study).toMatchObject({ view: 'done', finished: { rounds: 2, minutes: 10 }, today: 2 });
    expect(stored.study).toMatchObject({ run: null, today: { focuses: 2 } });
    expect(ui.toasts).toEqual([]);
  });

  it('goes on in a hidden tab, where only the interval runs', () => {
    short();
    app.setHidden(true);
    expect(ui.dialog).toBeNull();
    expect(timers).toEqual([]);
    for (let i = 0; i < 301; i++) { wall += 1000; beat!(); }
    expect(audio.bells).toEqual(['focusDone']);
    expect(ui.study).toMatchObject({ phase: 'break', running: true });
    app.setHidden(false);
    pass(16);
    expect(audio.bells).toEqual(['focusDone']);
  });

  it('announces phases, not seconds', () => {
    short();
    ui.said = [];
    for (let i = 0; i < 100; i++) pass(1000);
    expect(ui.said).toEqual([]);
    pass(4 * MIN);
    expect(ui.said).toEqual(['Break time.']);
  });

  it('has Space, Escape and M, and asks before it cuts a focus short', () => {
    short();
    expect(app.key('Space', true, false, true)).toBe(false);
    app.key('Space', true, false, false);
    expect(ui.study!.running).toBe(false);
    pass(9 * MIN);
    expect(ui.study!.time).toBe('5:00');
    app.key('Space', true, false, false);
    expect(ui.study!.running).toBe(true);
    app.key('KeyM', true, false, false);
    expect(stored.settings.muted).toBe(true);
    expect([app.key('KeyP', true, false, false), app.key('Enter', true, false, false), app.key('Digit1', true, false, false)]).toEqual([false, false, false]);

    app.key('Escape', true, false, false);
    expect(ui.dialog).toEqual({ kind: 'endStudy' });
    pass(MIN);
    expect(ui.study!.time).toBe('4:00');
    app.key('Escape', true, false, false);
    expect(ui.dialog).toBeNull();
    app.key('Escape', true, false, false);
    app.act({ type: 'studyEndNow' });
    expect(ui.dialog).toBeNull();
    expect(ui.study).toMatchObject({ view: 'done', finished: { rounds: 0, minutes: 1 } });
    expect(stored.study.run).toBeNull();
  });

  it('closes the question when the focus ends by itself, and ends a break without one', () => {
    short();
    app.act({ type: 'studyEnd' });
    pass(5 * MIN);
    expect(ui.dialog).toBeNull();
    app.act({ type: 'studyEnd' });
    expect(ui.dialog).toBeNull();
    expect(ui.study!.view).toBe('done');
  });

  it('comes back to a running session after a reload', () => {
    short();
    pass(MIN);
    const kept = structuredClone(stored);
    make(1, true, kept);
    expect(app.screen).toBe('snowday');
    expect(ui.study).toMatchObject({ view: 'offer', time: '5:00' });
    app.act({ type: 'studyCarryOn' });
    expect(audio.study).toMatchObject({ phase: 'focus', running: true });
  });

  it('leaves for the front door with the clock stopped', async () => {
    app.act({ type: 'snowday' });
    app.act({ type: 'home' });
    await flush();
    expect(app.screen).toBe('title');
    expect(beat).toBeNull();
  });

  it('a crash keeps the session for the reload and stops its clock', async () => {
    short();
    app.fatal('Oh no');
    await flush();
    expect(beat).toBeNull();
    expect(audio.study!.running).toBe(false);
    expect(stored.study.run).not.toBeNull();
    expect(() => app.setHidden(true)).not.toThrow();
  });

  it('is erased with the guestbook', () => {
    app.save.study.today = { date: '2026-12-25', focuses: 3 };
    app.save.study.settings.rounds = 8;
    app.act({ type: 'erase' });
    app.act({ type: 'snowday' });
    expect(ui.study).toMatchObject({ today: 0, settings: { rounds: 4 } });
  });
});
