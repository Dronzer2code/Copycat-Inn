/** What the signal check may save: results only. Shared by the page and the backend, which rebuilds it field by field. */

export interface CheckReport {
  version: 1;
  finished: boolean;
  camera: { fps: number; width: number; height: number } | null;
  delayMs: number | null;
  /** Seconds spent under each SDK validation code. 0 is "all well". */
  validation: { code: number; seconds: number }[];
  pulse: 'present' | 'absent';
  rest: { pass: boolean };
  smile: { pass: boolean; reactionMs: number | null; heldMs: number };
  blinks: { pass: boolean; asked: number; counted: number };
  eyesClosed: { pass: boolean; heldMs: number; reopened: boolean };
  breath: {
    pass: boolean; asked: number; counted: number; readyAfterS: number | null;
    /** Value for TUNING.breath.polarity, or null when the breaths did not agree. */
    polarity: 1 | -1 | null; rising: number; falling: number; unclear: number;
  };
  straightFace: { pass: boolean; smilingShare: number; /** Null when the SDK reported nothing about talking. */ talkingShare: number | null };
}

type Rec = Record<string, unknown>;

/** A report made only of known fields with sane values, or null. Nothing else from the input survives. */
export function cleanReport(input: unknown): CheckReport | null {
  let ok = true;
  const rec = (v: unknown): Rec => {
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) return v as Rec;
    ok = false;
    return {};
  };
  const num = (v: unknown, max: number, digits = 0): number => {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > max) { ok = false; return 0; }
    return Number(v.toFixed(digits));
  };
  const maybe = (v: unknown, max: number, digits = 0): number | null => (v === null ? null : num(v, max, digits));
  const bool = (v: unknown): boolean => { if (typeof v !== 'boolean') ok = false; return v === true; };

  const r = rec(input);
  const smile = rec(r['smile']);
  const blinks = rec(r['blinks']);
  const eyes = rec(r['eyesClosed']);
  const breath = rec(r['breath']);
  const straight = rec(r['straightFace']);
  const camera = r['camera'] === null ? null : rec(r['camera']);
  const validation = Array.isArray(r['validation']) && r['validation'].length <= 32 ? r['validation'].map(rec) : null;
  const polarity = breath['polarity'];
  if (r['version'] !== 1 || !validation || (r['pulse'] !== 'present' && r['pulse'] !== 'absent')) return null;
  if (polarity !== 1 && polarity !== -1 && polarity !== null) return null;

  const report: CheckReport = {
    version: 1,
    finished: bool(r['finished']),
    camera: camera && { fps: num(camera['fps'], 240, 1), width: num(camera['width'], 8000), height: num(camera['height'], 8000) },
    delayMs: maybe(r['delayMs'], 60_000),
    validation: validation.map((v) => ({ code: num(v['code'], 1000), seconds: num(v['seconds'], 3600, 1) })),
    pulse: r['pulse'],
    rest: { pass: bool(rec(r['rest'])['pass']) },
    smile: { pass: bool(smile['pass']), reactionMs: maybe(smile['reactionMs'], 60_000), heldMs: num(smile['heldMs'], 60_000) },
    blinks: { pass: bool(blinks['pass']), asked: num(blinks['asked'], 100), counted: num(blinks['counted'], 1000) },
    eyesClosed: { pass: bool(eyes['pass']), heldMs: num(eyes['heldMs'], 60_000), reopened: bool(eyes['reopened']) },
    breath: {
      pass: bool(breath['pass']), asked: num(breath['asked'], 100), counted: num(breath['counted'], 1000),
      readyAfterS: maybe(breath['readyAfterS'], 3600, 1), polarity,
      rising: num(breath['rising'], 100), falling: num(breath['falling'], 100), unclear: num(breath['unclear'], 100),
    },
    straightFace: { pass: bool(straight['pass']), smilingShare: num(straight['smilingShare'], 1, 2), talkingShare: maybe(straight['talkingShare'], 1, 2) },
  };
  return ok ? report : null;
}
