import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { toPacket, type DecodedMetrics } from '../../server/decode.ts';
import { eyeOpenness, type Point } from '../../server/eyes.ts';

/** Only the points the eye measure uses, placed where a Face Mesh of an upright face has them. */
function mesh(gap: number, options: { count?: number; tilt?: number; scale?: number; swapped?: boolean } = {}): Point[] {
  const { count = 478, tilt = 0, scale = 1, swapped = false } = options;
  const points: Point[] = Array.from({ length: count }, () => ({ x: 640, y: 360 }));
  const put = (i: number, x: number, y: number) => {
    const c = Math.cos(tilt); const s = Math.sin(tilt);
    points[i] = { x: (640 + x * c - y * s) * scale, y: (360 + x * s + y * c) * scale };
  };
  const eye = (outer: number, inner: number, lids: [number, number][], from: number, to: number) => {
    put(outer, from, 0); put(inner, to, 0);
    lids.forEach(([u, l], i) => {
      const x = from + (to - from) * (0.3 + 0.2 * i);
      put(swapped ? l : u, x, -gap / 2); put(swapped ? u : l, x, gap / 2);
    });
  };
  eye(33, 133, [[160, 144], [159, 145], [158, 153]], -70, -25);
  eye(263, 362, [[387, 373], [386, 374], [385, 380]], 70, 25);
  put(152, 0, 150);
  return points;
}

describe('eye openness from landmarks', () => {
  it('is the lid gap over the eye width', () => {
    expect(eyeOpenness(mesh(13.5), 1280, 720)).toBeCloseTo(0.3, 5);
    expect(eyeOpenness(mesh(13.5, { count: 468 }), 1280, 720)).toBeCloseTo(0.3, 5);
    expect(eyeOpenness(mesh(0), 1280, 720)).toBe(0);
  });
  it('does not change with head tilt', () => {
    for (const tilt of [-0.6, 0.4, 1.5]) expect(eyeOpenness(mesh(13.5, { tilt }), 1280, 720)).toBeCloseTo(0.3, 5);
  });
  it('accepts normalised coordinates', () => {
    const points = mesh(13.5).map((p) => ({ x: p.x! / 1280, y: p.y! / 720 }));
    expect(eyeOpenness(points, 1280, 720)).toBeCloseTo(0.3, 5);
  });
  it('gives nothing for other layouts', () => {
    expect(eyeOpenness([], 1280, 720)).toBeNull();
    expect(eyeOpenness(mesh(13.5, { count: 68 }), 1280, 720)).toBeNull();
    expect(eyeOpenness(mesh(13.5, { swapped: true }), 1280, 720)).toBeNull();
    expect(eyeOpenness(mesh(13.5).reverse(), 1280, 720)).toBeNull();
    expect(eyeOpenness(mesh(13.5, { scale: 0.1 }), 1280, 720)).toBeNull();
    expect(eyeOpenness(mesh(13.5).map(() => ({})), 1280, 720)).toBeNull();
  });
});

describe('real protobuf messages', () => {
  it('survive the SDK encoder and decoder', () => {
    type Codec = { fromObject(o: object): object; encode(m: object): { finish(): Uint8Array }; decode(b: Uint8Array): DecodedMetrics };
    const { Metrics, decodeMetrics } = createRequire(import.meta.url)('@smartspectra/node-sdk/messages') as { Metrics: Codec; decodeMetrics: Codec['decode'] };
    const timestamp = 1_798_210_571_812_240;
    const bytes = Metrics.encode(Metrics.fromObject({
      breathing: { upperTrace: [{ value: -0.5, timestamp }], rate: [{ value: 14, confidence: 60, stable: true, timestamp }] },
      cardio: { pulseRate: [{ value: 66, confidence: 50, stable: true, timestamp }] },
      face: {
        blinking: [{ detected: true, timestamp }], talking: [{ detected: false, stable: true, timestamp }],
        landmarks: [{ value: mesh(13.5), stable: true, timestamp }],
        expression: [{ stable: true, timestamp, scores: [{ type: 5, confidence: 90 }, { type: 8, confidence: 4 }] }],
      },
    })).finish();
    const ctx = { toBrowserMs: (us: number) => (us === timestamp ? 42 : null), nowMs: 50, frameWidth: 1280, frameHeight: 720 };
    const p = toPacket(decodeMetrics(bytes), ctx)!;
    const at = (value: number, stable = true) => [{ tMs: 42, value, stable }];
    expect(p).toMatchObject({
      sentAtMs: 50, chest: at(-0.5, false), breathRate: at(14), pulse: at(66), happy: at(90), surprise: at(4),
      blinking: [{ tMs: 42, detected: true, stable: false }], talking: [{ tMs: 42, detected: false, stable: true }],
    });
    expect(p.eyeOpen[0]?.value).toBeCloseTo(0.3, 5);
    expect(toPacket(decodeMetrics(new Uint8Array()), ctx)).toBeNull();
  });
});
