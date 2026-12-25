/** Paw Mode: simulated input from keys or on-screen buttons. Always labelled as such through `source: 'paw'`. */
import type { SignalEvent, SignalState } from '../shared/contracts.ts';
import { movingDuration, PaceNorm } from './breath.ts';
import { clamp01, follow } from './filters.ts';
import { idleState } from './state.ts';
import { TUNING } from './tuning.ts';

const T = TUNING.paw;
export interface PawInput { inhale: boolean; smile: boolean; eyesClosed: boolean; surprise: boolean }
type PawKey = keyof PawInput;

export class PawSource {
  readonly state: SignalState = idleState('paw');
  private readonly buttons: PawInput = { inhale: false, smile: false, eyesClosed: false, surprise: false };
  private readonly keys: PawInput = { inhale: false, smile: false, eyesClosed: false, surprise: false };
  private events: SignalEvent[] = [];
  private updatedMs: number | null = null;
  /** 0..1 lung fill before easing. */
  private fill = 0;
  private breath: { startMs: number; top: number; topMs: number } | null = null;
  private closedMs = 0;
  private readonly norm = new PaceNorm();

  constructor() {
    this.state.tracking = 'ok';
    this.state.breath.ready = true;
    this.state.breath.phase = 'pause';
  }

  setButtons(input: Partial<PawInput>): void { Object.assign(this.buttons, input); }
  setKey(key: PawKey, down: boolean): void { this.keys[key] = down; }
  releaseKeys(): void { for (const k of Object.keys(this.keys) as PawKey[]) this.keys[k] = false; }
  blink(): void { this.events.push({ type: 'blink' }); }

  private on(key: PawKey): boolean { return this.buttons[key] || this.keys[key]; }

  update(nowMs: number): void {
    const dtMs = this.updatedMs === null ? 0 : Math.min(250, Math.max(0, nowMs - this.updatedMs));
    this.updatedMs = nowMs;
    const { state } = this;
    const F = TUNING.face;
    state.smile = follow(state.smile, this.on('smile') ? 1 : 0, dtMs, F.attackMs, F.releaseMs);
    state.surprise = follow(state.surprise, this.on('surprise') ? 1 : 0, dtMs, F.attackMs, F.releaseMs);
    this.closedMs = this.on('eyesClosed') ? this.closedMs + dtMs : 0;
    state.eyesClosed = this.closedMs >= TUNING.eyes.closedMs;
    this.breathe(nowMs, dtMs);
  }

  private breathe(nowMs: number, dtMs: number): void {
    const inhale = this.on('inhale');
    const before = this.fill;
    this.fill = clamp01(before + (inhale ? dtMs / T.inhaleMs : -dtMs / T.exhaleMs));
    if (inhale && before === 0 && this.fill > 0) this.breath = { startMs: nowMs - dtMs, top: 0, topMs: 0 };
    if (this.breath) {
      this.breath.top = Math.max(this.breath.top, this.fill);
      if (inhale && this.fill === before) this.breath.topMs += dtMs;
      if (this.fill === 0) {
        const { startMs, top, topMs } = this.breath;
        this.breath = null;
        const durationMs = nowMs - startMs;
        // The same rules as for a real chest: too shallow, too quick or held too long is not a breath.
        if (top >= T.minDepth && durationMs >= TUNING.breath.minMs && durationMs <= TUNING.breath.maxMs) {
          this.events.push({ type: 'breath', depth: top, durationMs, pace: this.norm.paceOf(movingDuration(durationMs, topMs)) });
        }
      }
    }
    const { breath } = this.state;
    breath.level = this.fill * this.fill * (3 - 2 * this.fill);
    breath.phase = this.fill > before ? 'inhale' : this.fill < before ? 'exhale' : 'pause';
  }

  drain(): SignalEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }
}

const KEYS: Readonly<Record<string, PawKey | 'blink'>> = { ' ': 'inhale', s: 'smile', b: 'blink', e: 'eyesClosed', w: 'surprise' };
const TYPING = 'input:not([type=button],[type=submit],[type=reset],[type=checkbox],[type=radio],[type=range],[type=color],[type=file]), textarea, select, [contenteditable]:not([contenteditable=false]), [role=textbox], [role=combobox], [role=listbox]';
const PRESSABLE = 'button, a[href], summary, input, video[controls], audio[controls], [role=button], [role=link], [role=checkbox], [role=switch], [role=radio], [role=tab], [role=menuitem], [role=slider]';

/** True when the focused element would use this key itself. */
export function keyBelongsTo(target: EventTarget | null, key: string): boolean {
  const el = target as { closest?: (selector: string) => unknown } | null;
  if (typeof el?.closest !== 'function') return false;
  if (el.closest(TYPING)) return true;
  return (key === ' ' || key === 'Enter') && el.closest(PRESSABLE) !== null;
}

/** Listens for Paw Mode keys. Returns a function that removes the listeners. */
export function bindPawKeys(paw: PawSource, win: Window): () => void {
  /** Physical key -> action, so releasing works even if Shift or the layout changed in between. */
  const held = new Map<string, PawKey>();
  const down = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.defaultPrevented) return;
    const key = e.key.toLowerCase();
    const action = KEYS[key];
    if (!action || keyBelongsTo(e.target, key)) return;
    if (key === ' ') e.preventDefault();
    if (e.repeat) return;
    if (action === 'blink') return paw.blink();
    held.set(e.code || key, action);
    paw.setKey(action, true);
  };
  const up = (e: KeyboardEvent): void => {
    const code = e.code || e.key.toLowerCase();
    const action = held.get(code);
    if (!action) return;
    held.delete(code);
    paw.setKey(action, false);
  };
  const release = (): void => { held.clear(); paw.releaseKeys(); };
  const hidden = (): void => { if (win.document.hidden) release(); };
  win.addEventListener('keydown', down);
  win.addEventListener('keyup', up);
  win.addEventListener('blur', release);
  win.document.addEventListener('visibilitychange', hidden);
  return () => {
    release();
    win.removeEventListener('keydown', down);
    win.removeEventListener('keyup', up);
    win.removeEventListener('blur', release);
    win.document.removeEventListener('visibilitychange', hidden);
  };
}
