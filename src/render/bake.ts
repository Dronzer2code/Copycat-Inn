/**
 * Merges authored meshes so a whole guest, or the whole inn, is one draw call.
 * Colour, emission and roughness move from materials into vertex attributes; rigid nodes become bones.
 */
import {
  BufferAttribute, BufferGeometry, Color, Matrix3, Matrix4, Mesh, MeshStandardMaterial, Vector3,
  type Object3D,
} from 'three';
import { MORPHS, type MorphName } from './assetContract.ts';

/** Emission is stored divided by this, so strengths up to 8 survive 16-bit storage. */
export const EMISSION_RANGE = 8;

interface Part {
  mesh: Mesh;
  matrix: Matrix4;
  bone: number;
}

const p = new Vector3();
const q = new Vector3();

function countTriangles(g: BufferGeometry): number {
  return (g.index ? g.index.count : g.attributes.position!.count) / 3;
}

export function trianglesIn(root: Object3D): number {
  let n = 0;
  root.traverse((o) => {
    if (o instanceof Mesh) n += countTriangles(o.geometry as BufferGeometry);
  });
  return n;
}

export function collectParts(
  root: Object3D,
  into: Matrix4,
  boneOf: (mesh: Mesh) => number,
  accept: (mesh: Mesh) => boolean = () => true,
): Part[] {
  root.updateWorldMatrix(true, true);
  const parts: Part[] = [];
  root.traverse((o) => {
    if (!(o instanceof Mesh) || !accept(o)) return;
    parts.push({ mesh: o, matrix: new Matrix4().multiplyMatrices(into, o.matrixWorld), bone: boneOf(o) });
  });
  return parts;
}

/** One geometry in the target space. Morph targets are kept only when `morphs` is true. */
export function bakeParts(parts: readonly Part[], options: { skinned: boolean; morphs: boolean }): BufferGeometry {
  let vertices = 0;
  let indices = 0;
  for (const { mesh } of parts) {
    const g = mesh.geometry as BufferGeometry;
    vertices += g.attributes.position!.count;
    indices += g.index ? g.index.count : g.attributes.position!.count;
  }
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const color = new Uint16Array(vertices * 4);
  const surface = new Uint16Array(vertices * 4);
  const skinIndex = options.skinned ? new Uint8Array(vertices * 4) : null;
  const skinWeight = options.skinned ? new Uint8Array(vertices * 4) : null;
  const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  const morphPos: Partial<Record<MorphName, Float32Array>> = {};
  const morphNor: Partial<Record<MorphName, Float32Array>> = {};
  if (options.morphs) {
    for (const m of MORPHS) {
      morphPos[m] = new Float32Array(vertices * 3);
      morphNor[m] = new Float32Array(vertices * 3);
    }
  }

  const normalMatrix = new Matrix3();
  const linear = new Matrix3();
  const tint = new Color();
  let v0 = 0;
  let i0 = 0;
  for (const { mesh, matrix, bone } of parts) {
    const g = mesh.geometry as BufferGeometry;
    const pos = g.attributes.position!;
    if (!g.attributes.normal) g.computeVertexNormals();
    const nor = g.attributes.normal!;
    const col = g.attributes.color;
    const mat = mesh.material as MeshStandardMaterial;
    normalMatrix.getNormalMatrix(matrix);
    linear.setFromMatrix4(matrix);
    const emission = mat.emissiveIntensity / EMISSION_RANGE;
    const count = pos.count;
    for (let i = 0; i < count; i++) {
      const at3 = (v0 + i) * 3;
      const at4 = (v0 + i) * 4;
      p.fromBufferAttribute(pos, i).applyMatrix4(matrix).toArray(position, at3);
      q.fromBufferAttribute(nor, i).applyMatrix3(normalMatrix).normalize().toArray(normal, at3);
      tint.copy(mat.color);
      if (col) tint.setRGB(tint.r * col.getX(i), tint.g * col.getY(i), tint.b * col.getZ(i));
      color[at4] = Math.min(1, tint.r) * 65535;
      color[at4 + 1] = Math.min(1, tint.g) * 65535;
      color[at4 + 2] = Math.min(1, tint.b) * 65535;
      color[at4 + 3] = 65535;
      surface[at4] = Math.min(1, mat.emissive.r * emission) * 65535;
      surface[at4 + 1] = Math.min(1, mat.emissive.g * emission) * 65535;
      surface[at4 + 2] = Math.min(1, mat.emissive.b * emission) * 65535;
      surface[at4 + 3] = mat.roughness * 65535;
      if (skinIndex && skinWeight) {
        skinIndex[at4] = bone;
        skinWeight[at4] = 255;
      }
    }
    if (options.morphs && mesh.morphTargetDictionary) {
      for (const m of MORPHS) {
        const slot = mesh.morphTargetDictionary[m];
        if (slot === undefined) continue;
        const dp = g.morphAttributes.position?.[slot];
        const dn = g.morphAttributes.normal?.[slot];
        const outP = morphPos[m]!;
        const outN = morphNor[m]!;
        for (let i = 0; i < count; i++) {
          const at = (v0 + i) * 3;
          if (dp) {
            p.fromBufferAttribute(dp, i);
            if (!g.morphTargetsRelative) p.sub(q.fromBufferAttribute(pos, i));
            p.applyMatrix3(linear).toArray(outP, at);
          }
          if (dn) {
            p.fromBufferAttribute(dn, i);
            if (!g.morphTargetsRelative) p.sub(q.fromBufferAttribute(nor, i));
            p.applyMatrix3(normalMatrix).toArray(outN, at);
          }
        }
      }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) index[i0++] = v0 + g.index.getX(i);
    else for (let i = 0; i < count; i++) index[i0++] = v0 + i;
    v0 += count;
  }

  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(position, 3));
  out.setAttribute('normal', new BufferAttribute(normal, 3));
  out.setAttribute('color', new BufferAttribute(color, 4, true));
  out.setAttribute('surface', new BufferAttribute(surface, 4, true));
  if (skinIndex && skinWeight) {
    out.setAttribute('skinIndex', new BufferAttribute(skinIndex, 4));
    out.setAttribute('skinWeight', new BufferAttribute(skinWeight, 4, true));
  }
  out.setIndex(new BufferAttribute(index, 1));
  if (options.morphs) {
    out.morphTargetsRelative = true;
    out.morphAttributes.position = MORPHS.map((m) => new BufferAttribute(morphPos[m]!, 3));
    out.morphAttributes.normal = MORPHS.map((m) => new BufferAttribute(morphNor[m]!, 3));
  }
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

/** Bakes every opaque mesh under `root` in the space of `root`'s parent transform `into`. */
export function bakeRigid(
  root: Object3D,
  into: Matrix4 = new Matrix4(),
  accept?: (mesh: Mesh) => boolean,
): BufferGeometry {
  return bakeParts(collectParts(root, into, () => 0, accept), { skinned: false, morphs: false });
}

export function disposeTree(root: Object3D): void {
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    (o.geometry as BufferGeometry).dispose();
    const list = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of list) m.dispose();
  });
}
