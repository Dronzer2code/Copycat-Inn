/** The Snow Day timer. Every time comes from the wall clock passed in, so sleep and throttled timers cannot bend it. */
import type { StudyState } from '../shared/contracts.ts';
import type { StudyModel, StudyRun, StudySave, StudySettings } from './ports.ts';

const MINUTE_MS = 60_000;
/** Browsers wake hidden tabs at least once a minute. A phase found further past its end than this was slept through. */
export const SLEPT_MS = 90_000;
/** A session paused longer ago than this is not offered again. */
const PAUSE_KEPT_MS = 12 * 60 * MINUTE_MS;

export const STUDY_LIMITS: Readonly<Record<keyof StudySettings, { min: number; max: number; step: number }>> = {
  focusMin: { min: 5, max: 90, step: 5 },
  breakMin: { min: 1, max: 30, step: 1 },
  rounds: { min: 1, max: 8, step: 1 },
};

export const defaultStudy = (): StudySave => ({
  settings: { focusMin: 25, breakMin: 5, rounds: 4 }, today: { date: '', focuses: 0 }, run: null,
});

type Loose = Record<string, unknown>;
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isCount = (v: unknown, max: number): v is number => isTime(v) && Number.isInteger(v) && v <= max;

/** Rounds to a step the player could have picked, or null when it is no number at all. */
function fit(key: keyof StudySettings, v: unknown): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  const { min, max, step } = STUDY_LIMITS[key];
  return Math.min(max, Math.max(min, Math.round(v / step) * step));
}

function fitSettings(v: unknown, base: StudySettings): StudySettings {
  if (!isObject(v)) return base;
  return {
    focusMin: fit('focusMin', v['focusMin']) ?? base.focusMin,
    breakMin: fit('breakMin', v['breakMin']) ?? base.breakMin,
    rounds: fit('rounds', v['rounds']) ?? base.rounds,
  };
}

const phaseMs = (s: StudySettings, phase: StudyRun['phase']): number => (phase === 'focus' ? s.focusMin : s.breakMin) * MINUTE_MS;

function readRun(v: unknown, s: StudySettings): StudyRun | null {
  if (!isObject(v)) return null;
  const { phase, round, endsAt, leftMs, pausedAt, done, focusedMs } = v;
  if (phase !== 'focus' && phase !== 'break') return null;
  if (!isCount(round, s.rounds) || round < 1 || !isCount(done, round)) return null;
  if (!isTime(focusedMs) || focusedMs > round * phaseMs(s, 'focus')) return null;
  if (!isTime(leftMs) || leftMs > phaseMs(s, phase)) return null;
  if (isTime(endsAt) && pausedAt === null) return { phase, round, endsAt, leftMs, pausedAt, done, focusedMs };
  if (endsAt === null && isTime(pausedAt)) return { phase, round, endsAt, leftMs, pausedAt, done, focusedMs };
  return null;
}

/** Keeps what is readable. Never throws. */
export function readStudy(v: unknown): StudySave {
  const study = defaultStudy();
  if (!isObject(v)) return study;
  study.settings = fitSettings(v['settings'], study.settings);
  const today = v['today'];
  if (isObject(today) && typeof today['date'] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(today['date']) && isCount(today['focuses'], 999)) {
    study.today = { date: today['date'], focuses: today['focuses'] };
  }
  study.run = readRun(v['run'], study.settings);
  return study;
}

function localDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 25:00 at the start, 0:01 in the last second. */
export function clockText(leftMs: number): string {
  const s = Math.max(0, Math.ceil(leftMs / 1000 - 1e-6));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export type StudyBell = 'focusDone' | 'breakDone';

export class StudyClock {
  view: StudyModel['view'];
  /** Changed in place. The owner stores it after every method that returns true, and after every bell. */
  private readonly save: StudySave;
  /** Test-only: study minutes per real minute. */
  private readonly speed: number;
  private finished: StudyModel['finished'] = null;
  private welcomeBack = false;
  private seenLeftMs = Infinity;
  /** Outlives the session, so its snowmen can stay for the summary. */
  private round = 1;

  constructor(save: StudySave, speed: number, now: number) {
    this.save = save;
    this.speed = speed;
    if (save.run && !this.stillOpen(save.run, now)) save.run = null;
    this.round = save.run?.round ?? 1;
    this.view = save.run ? 'offer' : 'ready';
  }

  // ---------- what the player does ----------

  set(patch: Partial<StudySettings>): boolean {
    if (this.view !== 'ready') return false;
    this.save.settings = fitSettings({ ...this.save.settings, ...patch }, this.save.settings);
    return true;
  }

  start(now: number): boolean {
    if (this.view !== 'ready') return false;
    this.save.run = { phase: 'focus', round: 1, endsAt: null, leftMs: 0, pausedAt: now, done: 0, focusedMs: 0 };
    this.begin('focus', 1, now, true);
    this.view = 'running';
    return true;
  }

  /** Goes on with a session found after a reload. */
  carryOn(now: number): boolean {
    if (this.view !== 'offer') return false;
    this.view = 'running';
    if (this.save.run!.endsAt === null) this.toggle(now);
    return true;
  }

  toggle(now: number): boolean {
    const run = this.save.run;
    if (this.view !== 'running' || !run) return false;
    if (run.endsAt === null) {
      this.resume(run, now);
    } else {
      run.leftMs = this.leftMs(now);
      run.endsAt = null;
      run.pausedAt = now;
    }
    return true;
  }

  skip(now: number): boolean {
    if (this.view !== 'running') return false;
    this.bankFocus(now);
    this.next(now, true);
    return true;
  }

  end(now: number): boolean {
    if (this.view !== 'running') return false;
    this.bankFocus(now);
    this.finish();
    return true;
  }

  /** Back to the settings: from the summary, or from an offer that was turned down. */
  again(): boolean {
    if (this.view !== 'done' && this.view !== 'offer') return false;
    this.save.run = null;
    this.finished = null;
    this.round = 1;
    this.view = 'ready';
    return true;
  }

  // ---------- time ----------

  /** Call often. Returns the bell when a phase has just ended by itself. At most one phase ends per call. */
  tick(now: number): StudyBell | null {
    const run = this.save.run;
    if (!run || run.endsAt === null) return null;
    if (this.view === 'offer') {
      if (run.endsAt <= now) this.again();
      return null;
    }
    let left = (run.endsAt - now) * this.speed;
    if (left > this.seenLeftMs + 2000 * this.speed) {
      // The computer's clock was set back. The session keeps the time it had.
      left = this.seenLeftMs;
      run.endsAt = now + left / this.speed;
    }
    this.seenLeftMs = left;
    if (left > 0) return null;

    const slept = now - run.endsAt > SLEPT_MS;
    const bell = run.phase === 'focus' ? 'focusDone' : 'breakDone';
    if (run.phase === 'focus') {
      run.done++;
      run.focusedMs += phaseMs(this.save.settings, 'focus');
      const date = localDay(run.endsAt);
      this.save.today = { date, focuses: this.focusesOn(date) + 1 };
    }
    // Phases that nobody was there for are not played through. The next one waits.
    this.next(now, !slept);
    this.welcomeBack = slept && this.view === 'running';
    return bell;
  }

  private stillOpen(run: StudyRun, now: number): boolean {
    if (run.endsAt === null) return now >= run.pausedAt! && now - run.pausedAt! < PAUSE_KEPT_MS;
    // An end further away than a whole phase means that the clock was changed in between.
    return run.endsAt > now && (run.endsAt - now) * this.speed <= phaseMs(this.save.settings, run.phase) + 1000;
  }

  private leftMs(now: number): number {
    const run = this.save.run;
    if (!run) return phaseMs(this.save.settings, 'focus');
    const left = run.endsAt === null ? run.leftMs : (run.endsAt - now) * this.speed;
    return Math.min(phaseMs(this.save.settings, run.phase), Math.max(0, left));
  }

  private resume(run: StudyRun, now: number): void {
    run.endsAt = now + run.leftMs / this.speed;
    run.pausedAt = null;
    this.seenLeftMs = run.leftMs;
    this.welcomeBack = false;
  }

  private begin(phase: StudyRun['phase'], round: number, now: number, running: boolean): void {
    const run = this.save.run!;
    Object.assign(run, { phase, round, leftMs: phaseMs(this.save.settings, phase), endsAt: null, pausedAt: now });
    this.round = round;
    if (running) this.resume(run, now);
  }

  private next(now: number, running: boolean): void {
    const run = this.save.run!;
    this.welcomeBack = false;
    if (run.phase === 'break') this.begin('focus', run.round + 1, now, running);
    else if (run.round < this.save.settings.rounds) this.begin('break', run.round, now, running);
    else this.finish();
  }

  private finish(): void {
    const { done, focusedMs } = this.save.run!;
    const minutes = Math.floor(focusedMs / MINUTE_MS + 1e-6);
    this.save.run = null;
    this.welcomeBack = false;
    this.finished = done > 0 || minutes > 0 ? { rounds: done, minutes } : null;
    this.view = this.finished ? 'done' : 'ready';
    if (!this.finished) this.round = 1;
  }

  /** Part of a focus counts as minutes, but not as a round. */
  private bankFocus(now: number): void {
    const run = this.save.run!;
    if (run.phase === 'focus') run.focusedMs += phaseMs(this.save.settings, 'focus') - this.leftMs(now);
  }

  private focusesOn(date: string): number {
    return this.save.today.date === date ? this.save.today.focuses : 0;
  }

  // ---------- output ----------

  /** For the world and the music. */
  state(now: number): StudyState {
    const run = this.save.run;
    if (this.view !== 'running' || !run) {
      return { phase: 'ready', running: false, progress: 0, remainingS: this.save.settings.focusMin * 60, round: this.round };
    }
    const left = this.leftMs(now), whole = phaseMs(this.save.settings, run.phase);
    return {
      phase: run.phase, running: run.endsAt !== null, round: run.round, remainingS: left / 1000,
      progress: (whole - left) / whole,
    };
  }

  model(now: number): StudyModel {
    const run = this.save.run;
    return {
      view: this.view, settings: this.save.settings,
      phase: run?.phase ?? 'focus', round: run?.round ?? 1, running: run !== null && run.endsAt !== null,
      time: clockText(this.leftMs(now)), welcomeBack: this.welcomeBack, finished: this.finished, today: this.focusesOn(localDay(now)),
    };
  }
}
