/**
 * A walk is a fixed list of footfalls. Between two footfalls the guest is in the air; on a footfall it
 * stands still for a moment. The feet therefore never slide, whatever speed the simulation walks at.
 */
import { clamp01 } from './mathx.ts';

export interface Waypoint {
  x: number;
  y: number;
  z: number;
  /** climb: short ladder hops. leap: one single jump. */
  via?: 'floor' | 'climb' | 'leap';
}

export interface WalkSample {
  x: number;
  y: number;
  z: number;
  /** Height above the straight line between footfalls. */
  lift: number;
  /** Direction of travel (0 = towards the viewer), or NaN when nearly vertical. */
  yaw: number;
  /** 0..1 through the air time, 0 while planted. */
  air: number;
  /** 0..1 through the planted time. */
  ground: number;
  hop: number;
  climbing: boolean;
  /** Path length covered, for rolling. */
  distance: number;
}

export function createWalkSample(): WalkSample {
  return { x: 0, y: 0, z: 0, lift: 0, yaw: 0, air: 0, ground: 0, hop: 0, climbing: false, distance: 0 };
}

const STANCE = 0.34;

export class WalkPath {
  readonly hops: number;
  readonly length: number;
  private readonly px: Float32Array;
  private readonly py: Float32Array;
  private readonly pz: Float32Array;
  private readonly start: Float32Array;
  private readonly lift: Float32Array;
  private readonly climb: Uint8Array;
  private readonly along: Float32Array;

  constructor(points: readonly Waypoint[], stride: number) {
    const x = [points[0]!.x];
    const y = [points[0]!.y];
    const z = [points[0]!.z];
    const weight: number[] = [];
    const lift: number[] = [];
    const climb: number[] = [];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      const via = b.via ?? 'floor';
      const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (d < 0.02) continue;
      const step = via === 'climb' ? Math.max(0.24, stride * 0.7) : stride;
      const n = via === 'leap' ? 1 : Math.max(1, Math.round(d / step));
      for (let k = 1; k <= n; k++) {
        const t = k / n;
        x.push(a.x + (b.x - a.x) * t);
        y.push(a.y + (b.y - a.y) * t);
        z.push(a.z + (b.z - a.z) * t);
        const rise = Math.abs(b.y - a.y) / n;
        weight.push(via === 'leap' ? 1.7 : via === 'climb' ? 0.8 : 1);
        lift.push(via === 'leap' ? 0.2 + rise * 0.55 : via === 'climb' ? 0.02 : 0.05 + (d / n) * 0.2 + rise * 0.5);
        climb.push(via === 'climb' ? 1 : 0);
      }
    }
    this.hops = weight.length;
    this.px = Float32Array.from(x);
    this.py = Float32Array.from(y);
    this.pz = Float32Array.from(z);
    this.lift = Float32Array.from(lift);
    this.climb = Uint8Array.from(climb);
    this.start = new Float32Array(this.hops + 1);
    this.along = new Float32Array(this.hops + 1);
    let total = 0;
    for (const w of weight) total += w;
    let at = 0;
    for (let i = 0; i < this.hops; i++) {
      at += weight[i]! / total;
      this.start[i + 1] = at;
      this.along[i + 1] =
        this.along[i]! + Math.hypot(x[i + 1]! - x[i]!, y[i + 1]! - y[i]!, z[i + 1]! - z[i]!);
    }
    this.start[this.hops] = 1;
    this.length = this.along[this.hops]!;
  }

  sample(progress: number, out: WalkSample): WalkSample {
    const t = clamp01(progress);
    let i = 0;
    while (i < this.hops - 1 && t >= this.start[i + 1]!) i++;
    const a = this.start[i]!;
    const u = clamp01((t - a) / (this.start[i + 1]! - a));
    const air = clamp01((u - STANCE) / (1 - STANCE));
    // Slightly eased so take-off and landing are soft but the speed in the air is nearly constant.
    const s = air + (air * air * (3 - 2 * air) - air) * 0.45;
    const x0 = this.px[i]!;
    const y0 = this.py[i]!;
    const z0 = this.pz[i]!;
    const dx = this.px[i + 1]! - x0;
    const dy = this.py[i + 1]! - y0;
    const dz = this.pz[i + 1]! - z0;
    out.x = x0 + dx * s;
    out.y = y0 + dy * s;
    out.z = z0 + dz * s;
    out.lift = this.lift[i]! * 4 * air * (1 - air);
    out.yaw = Math.hypot(dx, dz) > 0.04 ? Math.atan2(dx, dz) : Number.NaN;
    out.air = air;
    out.ground = Math.min(1, u / STANCE);
    out.hop = i;
    out.climbing = this.climb[i] === 1;
    out.distance = this.along[i]! + (this.along[i + 1]! - this.along[i]!) * s;
    return out;
  }
}
