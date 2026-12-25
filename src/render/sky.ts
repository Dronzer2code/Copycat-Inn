/** Night-to-dawn backdrop: stars, moon, sun and the mountains drawn from the player's own breath. One draw call. */
import { BufferAttribute, BufferGeometry, Color, Mesh, ShaderMaterial, Vector3 } from 'three';
import { damp } from './mathx.ts';

export const RIDGE = 48;

const VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 view = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
  vDir = (inverse(mat3(viewMatrix))) * (view.xyz / view.w);
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

const FRAGMENT = /* glsl */ `
varying vec3 vDir;
uniform float uDawn;
uniform float uTime;
uniform float uRidge[${RIDGE}];
uniform vec3 uHorizon;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float ridge(float a) {
  float u = clamp((a + 0.62) / 1.24, 0.0, 0.9999) * ${(RIDGE - 1).toFixed(1)};
  int i = int(u);
  float f = fract(u);
  f = f * f * (3.0 - 2.0 * f);
  return mix(uRidge[i], uRidge[min(i + 1, ${RIDGE - 1})], f);
}
void main() {
  vec3 d = normalize(vDir);
  float a = atan(d.x, -d.z);
  float e = d.y;
  vec3 night = mix(vec3(0.30, 0.35, 0.55), vec3(0.075, 0.115, 0.235), smoothstep(-0.02, 0.30, e));
  vec3 dawn = mix(vec3(1.0, 0.84, 0.62), vec3(0.98, 0.70, 0.64), smoothstep(0.0, 0.12, e));
  dawn = mix(dawn, vec3(0.56, 0.62, 0.86), smoothstep(0.10, 0.34, e));
  vec3 c = mix(night, dawn, uDawn);

  // Stars.
  vec2 cell = vec2(a * 70.0, e * 70.0);
  vec2 id = floor(cell);
  float h = hash(id);
  vec2 at = fract(cell) - 0.5 - (vec2(hash(id + 7.0), hash(id + 13.0)) - 0.5) * 0.7;
  float star = step(0.86, h) * smoothstep(0.13, 0.0, length(at)) * (0.55 + 0.45 * sin(uTime * (0.6 + h * 1.7) + h * 90.0));
  c += star * vec3(0.85, 0.9, 1.0) * (1.0 - uDawn) * smoothstep(0.03, 0.2, e);
  // Moon.
  vec2 m = vec2(a - 0.30, e - 0.135);
  float md = length(m);
  float disc = smoothstep(0.0245, 0.0225, md);
  c = mix(c, vec3(1.0, 0.95, 0.83) - 0.10 * noise(m * 150.0), disc * (1.0 - uDawn));
  c += vec3(0.42, 0.45, 0.55) * exp(-md * md * 260.0) * (1.0 - uDawn) * (1.0 - disc) * 0.7;
  // Sun, rising behind the ridge.
  vec2 s = vec2(a + 0.255, e - mix(-0.06, 0.118, uDawn));
  float sd = length(s);
  c += vec3(1.0, 0.62, 0.30) * exp(-sd * sd * 30.0) * 0.34 * uDawn;
  float rays = 0.5 + 0.5 * sin(atan(s.y, s.x) * 14.0 + uTime * 0.05);
  c += vec3(1.0, 0.8, 0.5) * rays * 0.07 * exp(-sd * 7.0) * smoothstep(0.05, 0.14, sd) * uDawn;
  c = mix(c, vec3(1.0, 0.965, 0.84), smoothstep(0.047, 0.0435, sd) * uDawn);
  // Soft clouds at dawn.
  float cl = smoothstep(0.52, 0.85, noise(vec2(a * 7.0 + uTime * 0.006, e * 38.0)) * 0.7 + noise(vec2(a * 19.0, e * 80.0)) * 0.3);
  c = mix(c, vec3(1.0, 0.88, 0.82), cl * 0.45 * uDawn * smoothstep(0.08, 0.16, e));

  // The breathing mountains.
  float detail = (noise(vec2(a * 42.0, 1.0)) - 0.5) * 0.012 + (noise(vec2(a * 110.0, 5.0)) - 0.5) * 0.005;
  float base = 0.052 + ridge(a) * 0.115;
  float top = base + detail;
  float px = fwidth(e) * 1.2;
  float body = smoothstep(top + px, top - px, e);
  float below = top - e;
  float cap = smoothstep(0.0, 0.004, 0.030 + (noise(vec2(a * 46.0 + below * 60.0, below * 55.0)) - 0.5) * 0.036 + (noise(vec2(a * 120.0 - below * 90.0, below * 90.0)) - 0.5) * 0.014 + ridge(a) * 0.018 - (base - e));
  vec3 rockN = mix(vec3(0.20, 0.25, 0.43), vec3(0.42, 0.50, 0.70), cap * 0.75);
  vec3 rockD = mix(vec3(0.60, 0.52, 0.66), vec3(1.0, 0.86, 0.80), cap);
  rockD = mix(rockD, rockD * vec3(0.80, 0.80, 0.95), smoothstep(-0.02, 0.02, dFdx(base) / max(fwidth(a), 1e-5) * 0.05));
  vec3 rock = mix(rockN, rockD, uDawn);
  rock += vec3(1.0, 0.75, 0.45) * exp(-below * 210.0) * exp(-abs(s.x) * 5.0) * 0.55 * uDawn;
  rock = mix(rock, uHorizon, smoothstep(top * 0.75, 0.0, e) * 0.85);
  c = mix(c, rock, body);
  // Nearer rounded hills with a fringe of firs.
  float hill = 0.018 + 0.016 * sin(a * 7.0 + 0.8) + 0.010 * sin(a * 17.0 + 2.0);
  float fir = abs(fract(a * 130.0) - 0.5) * 2.0;
  hill += (1.0 - fir) * 0.012 * step(0.35, noise(vec2(floor(a * 130.0 + 0.0) * 0.37, 9.0)));
  float hb = smoothstep(hill + px, hill - px, e);
  c = mix(c, mix(mix(vec3(0.17, 0.22, 0.38), vec3(0.55, 0.50, 0.68), uDawn), uHorizon, smoothstep(hill, -0.02, e)), hb);
  c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;

export class Sky {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  readonly horizon = new Color();
  readonly sunDirection = new Vector3(-0.42, 0.42, -0.35);
  private readonly target = new Float32Array(RIDGE);
  private readonly ridge = new Float32Array(RIDGE);

  constructor() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uDawn: { value: 0 }, uTime: { value: 0 }, uRidge: { value: this.ridge }, uHorizon: { value: this.horizon },
      },
      depthWrite: false,
      toneMapped: false,
    });
    this.mesh = new Mesh(g, material);
    this.mesh.frustumCulled = false;
    // Drawn after everything solid, so hidden sky costs nothing.
    this.mesh.renderOrder = 5;
    this.setSkyline([]);
    this.ridge.set(this.target);
  }

  setSkyline(values: readonly number[]): void {
    const flat = values.length < 2 || values.every((v) => !(v > 0.001));
    for (let i = 0; i < RIDGE; i++) {
      const u = i / (RIDGE - 1);
      if (flat) {
        // A gentle default range before the first breath has been recorded.
        this.target[i] = 0.34 + 0.2 * Math.sin(u * 19) + 0.13 * Math.sin(u * 41 + 1);
        continue;
      }
      const x = u * (values.length - 1);
      const k = Math.min(values.length - 2, Math.floor(x));
      const a = values[k] ?? 0;
      const b = values[k + 1] ?? a;
      const v = a + (b - a) * (x - k);
      this.target[i] = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
    }
  }

  update(time: number, dawn: number, dt: number): void {
    const u = this.mesh.material.uniforms;
    u.uTime!.value = time;
    u.uDawn!.value = dawn;
    for (let i = 0; i < RIDGE; i++) this.ridge[i] = damp(this.ridge[i]!, this.target[i]!, 1.6, dt);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
