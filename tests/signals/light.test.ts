import { describe, expect, it } from 'vitest';
import { brighten, cameraRate, isDim, meanLuma, nextGain, shortExposure } from '../../src/signals/light.ts';

const W = 64;
const H = 48;
const nv12 = (luma: (i: number) => number, colour = 128) => {
  const p = new Uint8Array(W * H * 1.5).fill(colour);
  for (let i = 0; i < W * H; i++) p[i] = luma(i);
  return p;
};

describe('dim rooms', () => {
  it('brightens a dark picture to a readable one and leaves a good one alone', () => {
    const dark = nv12((i) => 30 + (i % 20), 140);
    const gain = nextGain(1, meanLuma(dark, W * H));
    brighten(dark, W * H, gain);
    expect(meanLuma(dark, W * H)).toBeGreaterThan(75);
    expect(dark[W * H]).toBeGreaterThan(140);
    const fine = nv12(() => 120);
    expect(nextGain(1, meanLuma(fine, W * H))).toBe(1);
  });

  it('keeps detail in bright spots instead of clipping them', () => {
    const p = nv12((i) => (i % 2 ? 150 : 220));
    brighten(p, W * H, 3);
    expect(p[0]! - p[1]!).toBeGreaterThan(0);
    expect(p[0]).toBeLessThanOrEqual(235);
  });

  it('holds one brightness while the light only wobbles, as steps would look like movement', () => {
    let gain = nextGain(1, 45);
    const first = gain;
    for (let i = 0; i < 200; i++) gain = nextGain(gain, 45 + 5 * Math.sin(i / 3));
    expect(gain).toBe(first);
    expect(nextGain(gain, 130)).toBe(1);
  });

  it('asks for an exposure that still allows 30 pictures a second, only where the camera has one', () => {
    const can = { exposureMode: ['continuous', 'manual'], exposureTime: { min: 1, max: 10_000, step: 1 } };
    const set = shortExposure(can) as { exposureMode: string; exposureTime: number };
    expect(set.exposureMode).toBe('manual');
    expect(set.exposureTime).toBeLessThan(333);
    expect(shortExposure({})).toBeNull();
    expect(shortExposure({ exposureMode: ['continuous'], exposureTime: { min: 1, max: 9 } })).toBeNull();
    expect(shortExposure({ exposureMode: ['manual'], exposureTime: { min: 500, max: 900 } })).toBeNull();
  });

  it('calls for light when the camera slows down or the picture is dark, without flickering', () => {
    expect(isDim(false, 15, 110)).toBe(true);
    expect(isDim(false, 30, 50)).toBe(true);
    expect(isDim(false, 30, 90)).toBe(false);
    expect(isDim(true, 30, 90)).toBe(true);
    expect(isDim(true, 30, 120)).toBe(false);
  });

  it('does not mistake a busy PC that skips pictures for a slow camera', () => {
    const skipping = [33_300, 66_700, 33_300, 100_000, 33_400, 66_600, 66_700, 33_300, 133_000, 33_300];
    expect(cameraRate(skipping)).toBeGreaterThan(28);
    expect(cameraRate(Array.from({ length: 15 }, () => 66_700))).toBeLessThan(16);
  });
});
