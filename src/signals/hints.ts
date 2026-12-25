import { TUNING } from './tuning.ts';

/** Player-facing words for each SDK ValidationCode. 0 means all is well. */
const HINTS: Readonly<Record<number, string>> = {
  1: 'I can\'t see you. Pop back into view.',
  2: 'One face at a time, please.',
  3: 'Scoot to the middle a little.',
  4: 'Sit about an arm\'s length away.',
  5: 'A bit dark. Turn on a lamp.',
  6: 'Too bright. Turn away from the light.',
  7: 'Let me see your shoulders too.',
  10: 'Getting used to your light...',
  11: 'The camera is slow. More light helps.',
  12: 'Sit still for a moment.',
  13: 'Lean back a little.',
  14: 'Come a little closer.',
  15: 'Tilt the camera up a little.',
  16: 'Tilt the camera down a little.',
  17: 'Look toward the screen.',
};
const LOST_HINT = 'Lost you for a moment. Look toward the camera.';
const LATE_HINT = 'The camera signal is running late. Close other apps or tabs.';
const UNKNOWN_HINT = 'Sit facing the camera, shoulders in view.';

export function hintFor(code: number): string | null {
  return code === 0 ? null : HINTS[code] ?? UNKNOWN_HINT;
}

/** Trouble the validation code does not cover. */
export type Trouble = 'late' | 'lost' | 'chest' | 'smile' | null;

/** Shows a validation hint only once it has lasted, so a glance away does not nag. */
export class HintKeeper {
  private code = 0;
  private sinceMs = 0;

  validation(code: number, nowMs: number): void {
    if (code === this.code) return;
    // Between two different problems the clock keeps running; only "OK" resets it.
    if (code === 0 || this.code === 0) this.sinceMs = nowMs;
    this.code = code;
  }

  get validationCode(): number { return this.code; }

  current(nowMs: number, trouble: Trouble): string | null {
    const known = hintFor(this.code);
    if (trouble === 'late') return LATE_HINT;
    if (trouble === 'lost') return known ?? LOST_HINT;
    if (known && nowMs - this.sinceMs >= TUNING.hint.appearMs) return known;
    return trouble === 'chest' ? hintFor(7) : trouble === 'smile' ? hintFor(17) : null;
  }
}
