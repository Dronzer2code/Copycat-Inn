/** Small allocation-free maths helpers shared by the view. */

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
/** Smoothstep between two edges; edges may be reversed. */
export function ramp(lo: number, hi: number, v: number): number {
  const t = clamp01((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
}
/** Frame-rate independent exponential approach. */
export function damp(current: number, target: number, rate: number, dt: number): number {
  return target + (current - target) * Math.exp(-rate * dt);
}
/** Rises 0..1 over [a,b], holds, falls over [c,d]. */
export function pulse(a: number, b: number, c: number, d: number, t: number): number {
  return ramp(a, b, t) * (1 - ramp(c, d, t));
}
export function wrapAngle(a: number): number {
  let r = (a + Math.PI) % TAU;
  if (r < 0) r += TAU;
  return r - Math.PI;
}
/** Smooth pseudo-random wander in about -1..1. */
export function wander(t: number, seed: number): number {
  return (
    Math.sin(t * 0.73 + seed * 1.7) * 0.5 +
    Math.sin(t * 1.31 + seed * 4.1) * 0.3 +
    Math.sin(t * 0.37 + seed * 7.9) * 0.2
  );
}

export class Rng {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0 || 1;
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(lo: number, hi: number): number {
    return lo + (hi - lo) * this.next();
  }
}

/**
 * A bank of damped springs. Implicit integration, so it is stable at any frame time.
 * `hz` is the response frequency and `zeta` the damping (1 = no overshoot).
 */
export class SpringBank {
  readonly size: number;
  readonly x: Float32Array;
  readonly target: Float32Array;
  private readonly v: Float32Array;
  private readonly hz: Float32Array;
  private readonly zeta: Float32Array;

  constructor(size: number, hz = 3, zeta = 0.8) {
    this.size = size;
    this.x = new Float32Array(size);
    this.v = new Float32Array(size);
    this.target = new Float32Array(size);
    this.hz = new Float32Array(size).fill(hz);
    this.zeta = new Float32Array(size).fill(zeta);
  }
  tune(index: number, hz: number, zeta: number): void {
    this.hz[index] = hz;
    this.zeta[index] = zeta;
  }
  kick(index: number, velocity: number): void {
    this.v[index] = this.v[index]! + velocity;
  }
  snap(): void {
    this.x.set(this.target);
    this.v.fill(0);
  }
  step(dt: number): void {
    const { x, v, target, hz, zeta, size } = this;
    for (let i = 0; i < size; i++) {
      const w = TAU * hz[i]!;
      const f = 1 + 2 * dt * zeta[i]! * w;
      const hoo = dt * w * w;
      const hhoo = dt * hoo;
      const inv = 1 / (f + hhoo);
      const px = x[i]!;
      const pv = v[i]!;
      const t = target[i]!;
      x[i] = (f * px + dt * pv + hhoo * t) * inv;
      v[i] = (pv + hoo * (t - px)) * inv;
    }
  }
}

/** Heartbeat envelope for phase 0..1: a strong beat, then a soft second one. */
export function heartbeat(phase: number): number {
  const a = Math.exp(-(((phase - 0.08) / 0.055) ** 2));
  const b = Math.exp(-(((phase - 0.3) / 0.07) ** 2)) * 0.45;
  return a + b;
}
