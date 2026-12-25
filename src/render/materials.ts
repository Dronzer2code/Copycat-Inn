/**
 * One surface shader for everything handmade: guests, inn, props and snow.
 *
 * Room light is computed here instead of with Three.js point lights. Each fragment knows which room it is
 * in, so it needs only that room's lamp, light never leaks through walls, every lamp can dim on its own,
 * and the guest in the room casts one cheap soft shadow (an analytic sphere) on bed, wall and floor.
 * It extends Lambert, not Standard: the moon is the only Three.js light left, and Lambert nearly halves
 * the GPU time of a close-up on Intel Iris Xe.
 */
import {
  Data3DTexture, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, RepeatWrapping,
  RGBAFormat, UnsignedByteType, Vector3, Vector4, Color,
} from 'three';
import { Rng } from './mathx.ts';
import { EMISSION_RANGE } from './bake.ts';

const SLOTS = 6;

export interface SharedUniforms {
  uNoise: { value: Data3DTexture };
  uLampPos: { value: Vector3[] };
  uLampCol: { value: Color[] };
  uFrontPos: { value: Vector3[] };
  uFrontCol: { value: Color[] };
  uAmbient: { value: Color[] };
  uEmit: { value: Float32Array };
  uOccluder: { value: Vector4[] };
  uFirePos: { value: Vector3 };
  uFireCol: { value: Color };
  uHemiSky: { value: Color };
  uHemiGround: { value: Color };
  uRim: { value: Color };
  uGable: { value: Color };
  uUpperFloor: { value: number };
  uSparkle: { value: number };
}

/** Tileable gradient noise volume: rgb = bump direction, a = tone. */
function createFeltNoise(size = 32): Data3DTexture {
  const rng = new Rng(77);
  const n = size ** 3;
  const height = new Float32Array(n);
  for (let i = 0; i < n; i++) height[i] = rng.next();
  const at = (x: number, y: number, z: number): number =>
    height[((z + size) % size) * size * size + ((y + size) % size) * size + ((x + size) % size)]!;
  const data = new Uint8Array(n * 4);
  let o = 0;
  for (let z = 0; z < size; z++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        data[o++] = 127.5 + 127.5 * (at(x + 1, y, z) - at(x - 1, y, z));
        data[o++] = 127.5 + 127.5 * (at(x, y + 1, z) - at(x, y - 1, z));
        data[o++] = 127.5 + 127.5 * (at(x, y, z + 1) - at(x, y, z - 1));
        data[o++] = 255 * (at(x, y, z) * 0.5 + (at(x + 1, y, z) + at(x, y + 1, z) + at(x, y, z + 1)) / 6);
      }
    }
  }
  const t = new Data3DTexture(data, size, size, size);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export function createSharedUniforms(): SharedUniforms {
  const vec3 = (): Vector3[] => Array.from({ length: SLOTS }, () => new Vector3());
  const col = (): Color[] => Array.from({ length: SLOTS }, () => new Color(0, 0, 0));
  return {
    uNoise: { value: createFeltNoise() },
    uLampPos: { value: vec3() },
    uLampCol: { value: col() },
    uFrontPos: { value: vec3() },
    uFrontCol: { value: col() },
    uAmbient: { value: col() },
    uEmit: { value: new Float32Array(SLOTS).fill(1) },
    uOccluder: { value: Array.from({ length: SLOTS }, () => new Vector4(0, -50, 0, 0.01)) },
    uFirePos: { value: new Vector3() },
    uFireCol: { value: new Color(0, 0, 0) },
    uHemiSky: { value: new Color() },
    uHemiGround: { value: new Color() },
    uRim: { value: new Color() },
    uGable: { value: new Color() },
    uUpperFloor: { value: 2.56 },
    uSparkle: { value: 0 },
  };
}

const VERTEX_HEAD = /* glsl */ `
attribute vec4 surface;
varying vec4 vSurface;
varying vec3 vWorldP;
varying vec3 vRestP;
#ifdef DRAPE
uniform vec4 uDrapeC;   // centre, blend
uniform vec3 uDrapeR;   // radii
#endif
`;

/** Lifts blanket vertices onto the guest's rounded body so cloth never cuts through a guest. */
const DRAPE = /* glsl */ `
#ifdef DRAPE
{
  vec3 d = (transformed - uDrapeC.xyz) / uDrapeR;
  float flat2 = dot(d.xz, d.xz);
  float dome = uDrapeC.y + uDrapeR.y * sqrt(max(0.0, 1.0 - flat2));
  float skirt = smoothstep(1.9, 0.55, flat2);
  float lift = max(0.0, dome - transformed.y) * skirt * uDrapeC.w;
  // The hem stays where it is, so the cloth stretches instead of opening a gap.
  transformed.y += lift * smoothstep(-0.20, -0.02, position.y);
}
#endif
`;

const FRAGMENT_HEAD = /* glsl */ `
precision highp sampler3D;
uniform sampler3D uNoise;
uniform vec3 uLampPos[6];
uniform vec3 uLampCol[6];
uniform vec3 uFrontPos[6];
uniform vec3 uFrontCol[6];
uniform vec3 uAmbient[6];
uniform float uEmit[6];
uniform vec4 uOccluder[6];
uniform vec3 uFirePos;
uniform vec3 uFireCol;
uniform vec3 uHemiSky;
uniform vec3 uHemiGround;
uniform vec3 uRim;
uniform vec3 uGable;
uniform float uUpperFloor;
uniform float uSparkle;
uniform vec3 uHover;
uniform float uFelt;
varying vec4 vSurface;
varying vec3 vWorldP;
varying vec3 vRestP;

// Soft shadow of a sphere towards a light at distance maxT.
float ballShadow(vec3 ro, vec3 rd, float maxT, vec4 ball) {
  vec3 oc = ro - ball.xyz;
  float b = dot(oc, rd);
  float closest = dot(oc, oc) - b * b;
  float t = -b;
  if (t < 0.0 || t > maxT) return 1.0;
  float d = sqrt(max(0.0, closest)) - ball.w * 0.86;
  return mix(1.0, smoothstep(0.0, 1.0, d / (t * 0.34 + 0.05)), smoothstep(0.0, 0.25, t));
}
float glossy(vec3 n, vec3 l, vec3 v, float rough) {
  float power = mix(220.0, 6.0, sqrt(rough));
  return pow(max(0.0, dot(n, normalize(l + v))), power) * mix(1.6, 0.035, smoothstep(0.1, 0.75, rough));
}
vec3 roomLamp(vec3 p, vec3 n, vec3 v, vec3 lamp, vec3 colour, vec3 albedo, float rough, float wrap, float reach, vec4 ball) {
  vec3 l = lamp - p;
  float d = length(l);
  l /= d;
  float lit = clamp((dot(n, l) + wrap) / (1.0 + wrap), 0.0, 1.0);
  float fall = 1.0 / (1.0 + (d * d) / (reach * reach));
#ifndef IS_GUEST
  if (lit * fall > 0.02) lit *= ballShadow(p + n * 0.01, l, d, ball);
#endif
  return colour * fall * (albedo * lit + glossy(n, l, v, rough) * step(0.0, dot(n, l)));
}
`;

const FRAGMENT_NORMAL = /* glsl */ `
#include <normal_fragment_maps>
vec4 felt = texture(uNoise, vRestP * uFelt);
float feltAmount = smoothstep(0.3, 0.7, vSurface.a);
normal = normalize(normal + (viewMatrix * vec4(felt.xyz * 2.0 - 1.0, 0.0)).xyz * 0.26 * feltAmount);
diffuseColor.rgb *= 1.0 + (felt.a - 0.5) * 0.22 * feltAmount;
`;

const FRAGMENT_LIGHT = /* glsl */ `
#include <lights_fragment_end>
{
  vec3 wn = normalize(inverseTransformDirection(normal, viewMatrix));
  vec3 wv = normalize(cameraPosition - vWorldP);
  vec3 q = vWorldP + wn * 0.07;
  int column = int(clamp(floor((q.x + 5.04) / 3.36), 0.0, 2.0));
  bool upper = q.y > uUpperFloor - 0.1;
  int room = column + (upper ? 3 : 0);
  float inside = smoothstep(5.13, 5.03, abs(q.x))
    * smoothstep(-2.74, -2.62, q.z) * smoothstep(0.5, 0.0, q.z)
    * smoothstep(uUpperFloor + 2.5, uUpperFloor + 2.36, q.y) * smoothstep(-0.12, -0.02, q.y);
  vec3 albedo = diffuseColor.rgb;
  float rough = vSurface.a;
  float facing = clamp(dot(wn, wv), 0.0, 1.0);
  float fuzz = pow(1.0 - facing, 3.0) * smoothstep(0.35, 0.8, rough);
  vec3 add = vec3(0.0);

  // Open air: sky above, snow bounce below. A little of it reaches into the rooms.
  vec3 hemi = mix(uHemiGround, uHemiSky, wn.y * 0.5 + 0.5);
  add += hemi * albedo * (1.0 - inside * 0.72);

  if (inside > 0.001) {
    float floorY = upper ? uUpperFloor : 0.0;
    float centre = float(column - 1) * 3.36;
    // Cheap room occlusion: corners, skirting and ceiling edges go darker.
    vec3 rel = vec3(1.6 - abs(vWorldP.x - centre), vWorldP.y - floorY, vWorldP.z + 2.6);
    float nook = smoothstep(-0.25, 0.7, rel.x) * smoothstep(-0.3, 0.55, rel.y)
      * smoothstep(-0.35, 0.9, rel.z) * smoothstep(-0.35, 0.8, 2.4 - rel.y);
    vec4 ball = uOccluder[room];
#ifndef IS_GUEST
    vec3 toBall = ball.xyz - vWorldP;
    float bd = length(toBall);
    nook *= 1.0 - 0.75 * clamp(dot(wn, toBall / bd) * 0.6 + 0.4, 0.0, 1.0) * min(1.0, (ball.w * ball.w) / (bd * bd));
#else
    nook = mix(1.0, nook, 0.35);
#endif
    vec3 room3 = uAmbient[room] * albedo * mix(0.42, 1.0, nook) * (0.86 + 0.14 * wn.y);
    room3 += roomLamp(vWorldP, wn, wv, uLampPos[room], uLampCol[room], albedo, rough, 0.3, 1.15, ball);
    room3 += roomLamp(vWorldP, wn, wv, uFrontPos[room], uFrontCol[room], albedo, rough, 0.45, 2.6, ball);
    if (room == 1) room3 += roomLamp(vWorldP, wn, wv, uFirePos, uFireCol, albedo, rough, 0.3, 0.95, ball);
    room3 += (uFrontCol[room] * 0.55 + uAmbient[room]) * albedo * fuzz * 0.9;
    add += room3 * inside;
  }

  // Lamplight spilling onto the snow and onto guests standing outside.
  float outside = 1.0 - inside;
  if (vWorldP.z > -0.4 && vWorldP.y < 2.2 && outside > 0.0) {
    vec3 spill = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      vec3 l = vec3(float(i - 1) * 3.36, 0.9, -0.9) - vWorldP;
      float d2 = dot(l, l);
      spill += uFrontCol[i] * clamp(dot(wn, l) / sqrt(d2) * 0.7 + 0.3, 0.0, 1.0) / (1.0 + d2 * 0.42);
    }
    add += spill * albedo * outside * 1.15 * smoothstep(-0.4, 0.3, vWorldP.z);
  }
  // Fairy lights under the gable.
  if (vWorldP.z > -0.6 && vWorldP.y > uUpperFloor + 2.2 && outside > 0.0) {
    vec3 l = vec3(clamp(vWorldP.x, -3.2, 3.2) * 0.8, uUpperFloor + 2.5, 1.5) - vWorldP;
    float d2 = dot(l, l);
    add += uGable * clamp(dot(wn, l) / sqrt(d2) * 0.8 + 0.2, 0.0, 1.0) / (1.0 + d2 * 0.35) * albedo * outside;
  }
  add += uRim * fuzz * outside * (albedo * 0.7 + 0.3);

  // Fresh snow glints.
  if (uSparkle > 0.0 && wn.y > 0.35 && min(albedo.r, albedo.b) > 0.5) {
    vec3 cell = floor(vWorldP * 26.0);
    vec3 h = fract(sin(vec3(dot(cell, vec3(12.99, 78.23, 37.7)), dot(cell, vec3(39.3, 11.1, 83.1)), dot(cell, vec3(73.1, 52.2, 9.1)))) * 43758.5);
    vec3 facet = normalize(h * 2.0 - 1.0 + wn);
    add += vec3(1.0, 0.95, 0.85) * uSparkle * step(0.93, h.x) * pow(max(0.0, dot(facet, wv)), 24.0) * outside;
  }

  add += uHover * (0.25 + 1.6 * pow(1.0 - facing, 2.0));
  float glow = inside > 0.5 || (vWorldP.z < 0.2 && abs(vWorldP.x) < 5.3 && vWorldP.y < uUpperFloor + 2.5 && vWorldP.y > 0.0) ? uEmit[room] : 1.0;
  add += vSurface.rgb * ${EMISSION_RANGE.toFixed(1)} * glow;
  reflectedLight.directDiffuse += add;
}
`;

export interface ClayMaterial extends MeshLambertMaterial {
  /** Added light for hover and gentle reactions. */
  hover: Color;
  drape: { centre: Vector4; radii: Vector3 } | null;
}

export function createClayMaterial(
  shared: SharedUniforms,
  options: { guest?: boolean; drape?: boolean; felt?: number } = {},
): ClayMaterial {
  const material = new MeshLambertMaterial({ vertexColors: true }) as ClayMaterial;
  const hover = new Color(0, 0, 0);
  const drape = options.drape ? { centre: new Vector4(), radii: new Vector3(1, 1, 1) } : null;
  material.hover = hover;
  material.drape = drape;
  material.defines = { ...material.defines };
  if (options.guest) material.defines.IS_GUEST = '';
  if (drape) material.defines.DRAPE = '';
  const felt = { value: options.felt ?? 5 };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, { uHover: { value: hover }, uFelt: felt });
    if (drape) {
      shader.uniforms.uDrapeC = { value: drape.centre };
      shader.uniforms.uDrapeR = { value: drape.radii };
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvSurface = surface;\nvRestP = position;\n${DRAPE}`)
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
      .replace('#include <normal_fragment_maps>', FRAGMENT_NORMAL)
      .replace('#include <lights_fragment_end>', FRAGMENT_LIGHT);
  };
  material.customProgramCacheKey = () => `clay-${options.guest ? 'g' : ''}${drape ? 'd' : ''}`;
  return material;
}
