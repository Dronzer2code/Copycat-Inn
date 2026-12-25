/** One instanced batch for every glow, flame, smoke puff, floating Z, star and contact shadow; and the falling snow. */
import {
  BufferAttribute, BufferGeometry, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute,
  DoubleSide, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, Points, ShaderMaterial,
} from 'three';
import { Rng } from './mathx.ts';

export const GLOW = 0, FLAME = 1, SMOKE = 2, ZED = 3, STAR = 4, HEART = 5, SHADOW = 6;

const VERTEX = /* glsl */ `
attribute vec4 iPos;    // xyz, size
attribute vec4 iCol;
attribute vec4 iMisc;   // kind, rotation, seed, pull towards the camera
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vKind;
void main() {
  vUv = position.xy;
  vCol = iCol;
  vKind = iMisc.xz;
  float c = cos(iMisc.y), s = sin(iMisc.y);
  vec2 q = mat2(c, s, -s, c) * position.xy * iPos.w;
  if (iMisc.x > 5.5) {
    gl_Position = projectionMatrix * viewMatrix * vec4(iPos.xyz + vec3(q.x, 0.0, q.y * 0.7), 1.0);
  } else {
    vec4 v = viewMatrix * vec4(iPos.xyz, 1.0);
    v.xyz -= normalize(v.xyz) * iMisc.w;
    v.xy += q;
    gl_Position = projectionMatrix * v;
  }
}`;

const FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vKind;
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
void main() {
  float r = length(vUv);
  vec4 o = vec4(0.0);
  float w = fwidth(vUv.x) * 1.2;
  if (vKind.x < 0.5) {
    float g = max(0.0, exp(-r * r * 5.0) - 0.0068);
    o = vec4(vCol.rgb * g * vCol.a, 0.0);
  } else if (vKind.x < 1.5) {
    vec2 p = vUv;
    float t = uTime * 2.6 + vKind.y * 9.0;
    float h = p.y * 0.5 + 0.5;
    p.x += (sin(h * 5.0 - t * 2.1) * 0.13 + sin(h * 9.0 - t * 3.3) * 0.06) * h;
    float wide = 0.62 * sqrt(max(0.0, h)) * pow(max(0.0, 1.0 - h), 0.75) * 1.55;
    float f = smoothstep(wide, wide * 0.55, abs(p.x)) * smoothstep(0.0, 0.10, h);
    float core = smoothstep(wide * 0.66, 0.0, abs(p.x)) * smoothstep(0.75, 0.12, h);
    vec3 c = mix(vec3(1.0, 0.36, 0.10), vec3(1.0, 0.86, 0.45), core);
    o = vec4(c * f * vCol.a, f * 0.55 * vCol.a);
  } else if (vKind.x < 2.5) {
    float g = smoothstep(1.0, 0.1, r + 0.10 * sin(atan(vUv.y, vUv.x) * 5.0 + vKind.y * 20.0));
    g *= vCol.a;
    o = vec4(vCol.rgb * g * (0.86 + 0.14 * vUv.y), g);
  } else if (vKind.x < 3.5) {
    float d = min(min(seg(vUv, vec2(-0.45, 0.5), vec2(0.45, 0.5)), seg(vUv, vec2(0.45, 0.5), vec2(-0.45, -0.5))),
      seg(vUv, vec2(-0.45, -0.5), vec2(0.45, -0.5)));
    float g = smoothstep(0.17 + w, 0.17 - w, d);
    float edge = smoothstep(0.34, 0.12, d) * 0.4;
    o = vec4(vCol.rgb * g + vec3(0.10, 0.14, 0.28) * edge * (1.0 - g), max(g, edge)) * vCol.a;
  } else if (vKind.x < 4.5) {
    float a = atan(vUv.x, vUv.y);
    float k = cos(floor(0.5 + a / 1.25664) * 1.25664 - a) * r;
    float g = smoothstep(0.42 + w + 0.22, 0.42 - w, k + r * 0.22);
    o = vec4(vCol.rgb * g, g) * vCol.a;
  } else if (vKind.x < 5.5) {
    vec2 p = vec2(abs(vUv.x), vUv.y * 0.95 + 0.45);
    float d = p.x + p.y > 1.0
      ? length(p - vec2(0.25, 0.75)) - 0.35355
      : sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)), dot(p - 0.5 * max(p.x + p.y, 0.0), p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
    float g = smoothstep(w, -w, d);
    o = vec4(vCol.rgb * g, g) * vCol.a;
  } else {
    float g = smoothstep(1.0, 0.0, r);
    o = vec4(vCol.rgb * g * vCol.a, g * vCol.a);
  }
  gl_FragColor = o;
}`;

const LIMIT = 192;
const POOL = 96;

export class Sprites {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly pos = new Float32Array(LIMIT * 4);
  private readonly col = new Float32Array(LIMIT * 4);
  private readonly misc = new Float32Array(LIMIT * 4);
  private readonly attributes: InstancedBufferAttribute[];
  private n = 0;
  // Particle pool: x y z vx vy vz age life size grow kind r g b a seed
  private readonly pool = new Float32Array(POOL * 16);
  private next = 0;
  private readonly rng = new Rng(4711);

  constructor() {
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.attributes = [this.pos, this.col, this.misc].map((a) => new InstancedBufferAttribute(a, 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute);
    g.setAttribute('iPos', this.attributes[0]!);
    g.setAttribute('iCol', this.attributes[1]!);
    g.setAttribute('iMisc', this.attributes[2]!);
    this.mesh = new Mesh(g, new ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uTime: { value: 0 } },
      transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
  }

  begin(time: number): void {
    this.n = 0;
    this.mesh.material.uniforms.uTime!.value = time;
  }

  put(kind: number, x: number, y: number, z: number, size: number, r: number, g: number, b: number, a: number,
    rotation = 0, seed = 0, pull = 0.25): void {
    if (this.n >= LIMIT || a <= 0.002) return;
    const i = this.n++ * 4;
    const { pos, col, misc } = this;
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; pos[i + 3] = size;
    col[i] = r; col[i + 1] = g; col[i + 2] = b; col[i + 3] = a;
    misc[i] = kind; misc[i + 1] = rotation; misc[i + 2] = seed; misc[i + 3] = pull;
  }

  spawn(kind: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number,
    size: number, grow: number, r: number, g: number, b: number, a: number): void {
    const o = this.next * 16;
    this.next = (this.next + 1) % POOL;
    const p = this.pool;
    p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = vx; p[o + 4] = vy; p[o + 5] = vz;
    p[o + 6] = 0; p[o + 7] = life; p[o + 8] = size; p[o + 9] = grow; p[o + 10] = kind;
    p[o + 11] = r; p[o + 12] = g; p[o + 13] = b; p[o + 14] = a; p[o + 15] = this.rng.next();
  }

  /** A small ring of particles. */
  burst(kind: number, count: number, x: number, y: number, z: number, speed: number, size: number,
    r: number, g: number, b: number): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + this.rng.next();
      const s = speed * (0.6 + this.rng.next() * 0.7);
      this.spawn(kind, x, y, z, Math.cos(a) * s, Math.abs(Math.sin(a)) * s + speed * 0.4, 0.2, 0.7 + this.rng.next() * 0.6,
        size * (0.7 + this.rng.next() * 0.6), 0.3, r, g, b, 0.95);
    }
  }

  end(dt: number): void {
    const p = this.pool;
    for (let i = 0; i < POOL; i++) {
      const o = i * 16;
      const life = p[o + 7]!;
      if (!(life > 0)) continue;
      const age = (p[o + 6] = p[o + 6]! + dt);
      if (age >= life) { p[o + 7] = 0; continue; }
      const drag = Math.exp(-1.1 * dt);
      for (let k = 0; k < 3; k++) {
        p[o + 3 + k] = p[o + 3 + k]! * drag;
        p[o + k] = p[o + k]! + p[o + 3 + k]! * dt;
      }
      const t = age / life;
      const kind = p[o + 10]!;
      const seed = p[o + 15]!;
      const fade = Math.min(1, t * 6) * Math.min(1, (1 - t) * 2.2);
      const sway = kind === ZED ? Math.sin(age * 1.9 + seed * 6) * 0.07 : 0;
      const spin = kind === ZED ? Math.sin(age * 1.4 + seed * 6) * 0.25 : kind === STAR ? age * 2 + seed * 6 : 0;
      this.put(kind, p[o]! + sway, p[o + 1]!, p[o + 2]!, p[o + 8]! * (1 + p[o + 9]! * t),
        p[o + 11]!, p[o + 12]!, p[o + 13]!, p[o + 14]! * fade, spin, seed, 0.12);
    }
    for (const a of this.attributes) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.n * 4);
      a.needsUpdate = true;
    }
    this.mesh.geometry.instanceCount = this.n;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Snow is animated completely on the GPU; it never falls inside the inn. */
export function createSnow(count = 900): Points<BufferGeometry, ShaderMaterial> {
  const rng = new Rng(90210);
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = rng.next();
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('seed', new BufferAttribute(seed, 4));
  const m = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uHeight: { value: 800 }, uAmount: { value: 1 } },
    vertexShader: /* glsl */ `
attribute vec4 seed;
uniform float uTime, uHeight, uAmount;
varying float vA;
void main() {
  vec3 p;
  float fall = 0.45 + seed.w * 0.45;
  p.y = 12.5 - mod(seed.y * 13.0 + uTime * fall, 13.0);
  p.x = (seed.x - 0.5) * 30.0 + sin(uTime * 0.5 + seed.w * 40.0) * 0.45 + sin(uTime * 0.13 + seed.z * 9.0) * 0.8;
  p.z = mix(-9.0, 13.0, seed.z);
  float roof = 5.05 + max(0.0, 5.6 - abs(p.x)) * 0.46;
  float in3 = step(abs(p.x), 5.9) * step(-3.3, p.z) * step(p.z, 0.45) * step(p.y, roof);
  vec4 v = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * v;
  float size = 0.030 + 0.034 * seed.w;
  gl_PointSize = clamp(size * projectionMatrix[1][1] * uHeight * 0.5 / max(0.5, -v.z) * 2.0, 1.5, 26.0);
  vA = (1.0 - in3) * smoothstep(1.2, 3.5, -v.z) * smoothstep(-0.4, 0.4, p.y) * smoothstep(12.5, 11.0, p.y)
    * (0.45 + 0.5 * seed.w) * step(seed.x * 0.37 + seed.y * 0.63, uAmount);
}`,
    fragmentShader: /* glsl */ `
varying float vA;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.25, r) * vA;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vec3(0.93, 0.96, 1.0) * a, a);
}`,
    transparent: true, depthWrite: false, toneMapped: false,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  });
  const points = new Points(g, m);
  points.frustumCulled = false;
  points.renderOrder = 8;
  return points;
}
