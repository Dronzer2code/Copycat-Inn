/**
 * Dim rooms. Webcams answer darkness with long exposures, which drops them to 15 pictures a second or fewer, and
 * SDK 3.5.0 ends a session below about 20 (measured 2026-12-25: 15 fps stops after 10 s, 20 fps keeps running).
 * So the camera is held to a short exposure and the darker picture is brightened here.
 */

/** Below this the camera itself is too slow. */
export const SLOW_FPS = 21;
/** Exposure times are in units of 100 microseconds. 1/32 s still allows 30 pictures a second. */
const LONGEST_EXPOSURE = 312.5;
const BLACK = 16;
const WANTED_LUMA = 105;
const DARK_LUMA = 75;
const MAX_GAIN = 3;

/**
 * What the camera itself delivers, from the gaps between pictures in microseconds. A busy PC skips pictures, which only
 * makes some gaps longer, so the shorter gaps tell the truth. Confusing the two once darkened a good picture.
 */
export function cameraRate(gaps: readonly number[]): number {
  if (gaps.length === 0) return 0;
  const sorted = [...gaps].sort((a, b) => a - b);
  return 1e6 / Math.max(1, sorted[Math.floor(sorted.length * 0.3)]!);
}

/** Mean brightness, 16 (black) to 235, from a sparse sample of the NV12 luma plane. */
export function meanLuma(pixels: Uint8Array, count: number): number {
  const step = Math.max(1, Math.floor(count / 4000)) | 1;
  let sum = 0;
  let n = 0;
  for (let i = 0; i < count; i += step) { sum += pixels[i]!; n++; }
  return n === 0 ? 0 : sum / n;
}

/**
 * How much to brighten. It holds still until the light has clearly changed, because every step in brightness looks
 * like movement to the measurement.
 */
export function nextGain(gain: number, luma: number): number {
  const seen = BLACK + (luma - BLACK) * gain;
  if (gain === 1 ? luma >= DARK_LUMA : seen > 70 && seen < 150) return gain;
  return Math.min(MAX_GAIN, Math.max(1, (WANTED_LUMA - BLACK) / Math.max(1, luma - BLACK)));
}

const table = new Uint8Array(256);
let tableGain = 0;

/** Brightens NV12 pixels in place. Colour is lifted less, so noise does not turn into coloured speckle. */
export function brighten(pixels: Uint8Array, count: number, gain: number): void {
  if (gain <= 1) return;
  if (tableGain !== gain) {
    tableGain = gain;
    // Straight up to the knee, so small changes keep their size, then flattening instead of clipping.
    for (let v = 0; v < 256; v++) {
      const up = Math.max(0, v - BLACK) * gain;
      table[v] = Math.round(BLACK + (up < 160 ? up : 160 + 59 * (1 - Math.exp((160 - up) / 59))));
    }
  }
  for (let i = 0; i < count; i++) pixels[i] = table[pixels[i]!]!;
  const colour = Math.min(gain, 1.6);
  for (let i = count; i < count * 1.5; i++) pixels[i] = Math.max(16, Math.min(240, 128 + (pixels[i]! - 128) * colour));
}

/** Settings that stop the camera from slowing down, or null when it has no such control. */
export function shortExposure(can: Record<string, unknown>): MediaTrackConstraintSet | null {
  const modes = can['exposureMode'];
  const range = can['exposureTime'] as { min?: number; max?: number } | undefined;
  if (!Array.isArray(modes) || !modes.includes('manual') || typeof range?.min !== 'number' || typeof range.max !== 'number') return null;
  if (range.min > LONGEST_EXPOSURE) return null;
  return { exposureMode: 'manual', exposureTime: Math.min(LONGEST_EXPOSURE, range.max) } as MediaTrackConstraintSet;
}

/** Whether the player needs more light. Two limits, so a lamp on screen does not flicker. */
export function isDim(was: boolean, cameraFps: number, luma: number | null): boolean {
  if (cameraFps < SLOW_FPS || (luma !== null && luma < DARK_LUMA)) return true;
  return was && (cameraFps < 24 || (luma !== null && luma < 100));
}
