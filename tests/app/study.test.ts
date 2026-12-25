import { describe, expect, it } from 'vitest';
import type { StudySave } from '../../src/app/ports.ts';
import { clockText, defaultStudy, readStudy, StudyClock } from '../../src/app/study.ts';

const MIN = 60_000;
const NOON = new Date(2026, 11, 25, 12).getTime();

function session(settings = { focusMin: 25, breakMin: 5, rounds: 4 }, speed = 1): { clock: StudyClock; save: StudySave } {
  const save = { ...defaultStudy(), settings };
  const clock = new StudyClock(save, speed, NOON);
  clock.start(NOON);
  return { clock, save };
}

describe('time', () => {
  it('reads like a clock', () => {
    expect([25 * MIN, 90 * MIN, 59_001, 1, 0, -5].map(clockText)).toEqual(['25:00', '90:00', '1:00', '0:01', '0:00', '0:00']);
  });

  it('follows the wall clock, however rarely it is asked', () => {
    const { clock } = session();
    expect(clock.tick(NOON + 6 * MIN + 18_000)).toBeNull();
    expect(clock.model(NOON + 6 * MIN + 18_000).time).toBe('18:42');
    expect(clock.state(NOON + 5 * MIN)).toEqual({ phase: 'focus', running: true, progress: 0.2, remainingS: 1200, round: 1 });
  });

  it('gives a full break after a bell that a throttled tab rang late', () => {
    const { clock } = session();
    const late = NOON + 25 * MIN + 50_000;
    expect(clock.tick(late)).toBe('focusDone');
    expect(clock.model(late)).toMatchObject({ phase: 'break', running: true, time: '5:00', welcomeBack: false });
    expect(clock.tick(late)).toBeNull();
  });

  it('finishes only the current phase after a long sleep, then waits', () => {
    const { clock, save } = session();
    const later = NOON + 5 * 60 * MIN;
    expect(clock.tick(later)).toBe('focusDone');
    expect(clock.model(later)).toMatchObject({ phase: 'break', running: false, time: '5:00', welcomeBack: true, today: 1 });
    expect(clock.tick(later + 60 * MIN)).toBeNull();
    expect(save.run!.done).toBe(1);
    clock.toggle(later + 60 * MIN);
    expect(clock.model(later + 60 * MIN)).toMatchObject({ running: true, welcomeBack: false });
  });

  it('goes to the summary when the last round was slept through', () => {
    const { clock } = session({ focusMin: 5, breakMin: 1, rounds: 1 });
    expect(clock.tick(NOON + 600 * MIN)).toBe('focusDone');
    expect(clock.model(NOON + 600 * MIN)).toMatchObject({ view: 'done', welcomeBack: false, finished: { rounds: 1, minutes: 5 } });
  });

  it('keeps its time when the computer clock is set back', () => {
    const { clock } = session();
    clock.tick(NOON + 10 * MIN);
    clock.tick(NOON - 50 * MIN);
    expect(clock.model(NOON - 50 * MIN).time).toBe('15:00');
    clock.tick(NOON - 49 * MIN);
    expect(clock.model(NOON - 49 * MIN).time).toBe('14:00');
  });

  it('runs faster for tests only', () => {
    const { clock } = session({ focusMin: 5, breakMin: 1, rounds: 1 }, 20);
    expect(clock.model(NOON + 7500).time).toBe('2:30');
    expect(clock.tick(NOON + 15_000)).toBe('focusDone');
  });
});

describe('a session', () => {
  it('stands still while paused', () => {
    const { clock } = session();
    clock.toggle(NOON + 5 * MIN);
    expect(clock.tick(NOON + 500 * MIN)).toBeNull();
    clock.toggle(NOON + 500 * MIN);
    expect(clock.model(NOON + 501 * MIN).time).toBe('19:00');
  });

  it('counts whole rounds, and every focused minute', () => {
    const { clock } = session({ focusMin: 10, breakMin: 5, rounds: 2 });
    clock.tick(NOON + 10 * MIN);
    clock.skip(NOON + 11 * MIN);
    expect(clock.model(NOON + 11 * MIN)).toMatchObject({ phase: 'focus', round: 2 });
    clock.skip(NOON + 15 * MIN);
    expect(clock.model(NOON + 15 * MIN)).toMatchObject({ view: 'done', finished: { rounds: 1, minutes: 14 }, today: 1 });
    // The snowmen of the session stay for the summary, and are gone with the next one.
    expect(clock.state(NOON + 15 * MIN)).toMatchObject({ phase: 'ready', round: 2 });
    clock.again();
    expect(clock.state(NOON + 15 * MIN)).toMatchObject({ phase: 'ready', round: 1, remainingS: 600 });
  });

  it('has nothing to sum up when it is ended at once', () => {
    const { clock } = session();
    clock.end(NOON + 5000);
    expect(clock.model(NOON + 5000)).toMatchObject({ view: 'ready', finished: null });
  });

  it('starts today at zero again tomorrow', () => {
    const { clock } = session();
    clock.tick(NOON + 25 * MIN);
    expect(clock.model(NOON + 25 * MIN).today).toBe(1);
    expect(clock.model(NOON + 24 * 60 * MIN).today).toBe(0);
  });

  it('keeps settings inside their limits', () => {
    const clock = new StudyClock(defaultStudy(), 1, NOON);
    clock.set({ focusMin: 95, breakMin: 0, rounds: 9 });
    expect(clock.model(NOON).settings).toEqual({ focusMin: 90, breakMin: 1, rounds: 8 });
    clock.set({ focusMin: 0, breakMin: 31, rounds: 0 });
    expect(clock.model(NOON).settings).toEqual({ focusMin: 5, breakMin: 30, rounds: 1 });
  });
});

describe('after a reload', () => {
  const reload = (save: StudySave, now: number): StudyClock => new StudyClock(readStudy(JSON.parse(JSON.stringify(save))), 1, now);

  it('offers a phase that is still running, from its saved end', () => {
    const { save } = session();
    const clock = reload(save, NOON + 10 * MIN);
    expect(clock.model(NOON + 10 * MIN)).toMatchObject({ view: 'offer', time: '15:00' });
    expect(clock.state(NOON + 10 * MIN).phase).toBe('ready');
    clock.carryOn(NOON + 11 * MIN);
    expect(clock.model(NOON + 11 * MIN)).toMatchObject({ view: 'running', running: true, time: '14:00' });
  });

  it('starts fresh when the phase is over, also while the offer is on screen', () => {
    const { save } = session();
    expect(reload(save, NOON + 26 * MIN).view).toBe('ready');
    const clock = reload(save, NOON + 24 * MIN);
    expect(clock.tick(NOON + 25 * MIN)).toBeNull();
    expect(clock.view).toBe('ready');
  });

  it('offers a paused session for half a day', () => {
    const { clock, save } = session();
    clock.toggle(NOON + 5 * MIN);
    const back = reload(save, NOON + 60 * MIN);
    back.carryOn(NOON + 60 * MIN);
    expect(back.model(NOON + 60 * MIN)).toMatchObject({ running: true, time: '20:00' });
    expect(reload(save, NOON + 13 * 60 * MIN).view).toBe('ready');
  });

  it.each([
    ['nonsense', 7], ['a phase that does not exist', { phase: 'nap' }], ['a round too many', { round: 9 }], ['an end that is no number', { endsAt: 'soon' }],
    ['both running and paused', { pausedAt: 5 }], ['neither', { endsAt: null }], ['too many minutes', { focusedMs: 1e12 }], ['more done than begun', { done: 3 }],
  ])('drops a run with %s', (_name, patch) => {
    const { save } = session();
    const run = typeof patch === 'number' ? patch : { ...save.run, ...patch };
    expect(readStudy({ ...save, run }).run).toBeNull();
  });

  it('drops an end that lies further away than a whole phase', () => {
    const { save } = session();
    expect(reload(save, NOON - 60 * MIN).view).toBe('ready');
  });

  it('keeps the good settings of a damaged save', () => {
    expect(readStudy({ settings: { focusMin: 47, breakMin: 'x', rounds: 99 }, today: { date: 'today', focuses: 2 } }))
      .toEqual({ settings: { focusMin: 45, breakMin: 5, rounds: 8 }, today: { date: '', focuses: 0 }, run: null });
  });
});
