/** Turns one authored guest into a single skinned mesh plus a clean bone hierarchy at rest. */
import {
  Bone, Box3, Group, Matrix4, Mesh, Object3D, Skeleton, SkinnedMesh, Vector3,
  type BufferAttribute, type BufferGeometry,
} from 'three';
import { MORPHS, SPECS, type ModelName, type MorphName } from './assetContract.ts';
import { bakeParts, collectParts, disposeTree } from './bake.ts';
import { createClayMaterial, type ClayMaterial, type SharedUniforms } from './materials.ts';

export interface RigMetrics {
  height: number;
  /** Rest-space bounds. */
  head: Box3;
  face: Box3;
  body: Box3;
  legLength: number;
}

export class Rig {
  readonly root = new Group();
  readonly bones = new Map<string, Object3D>();
  readonly mesh: SkinnedMesh;
  readonly material: ClayMaterial;
  readonly metrics: RigMetrics;
  private readonly rest = new Map<Object3D, Vector3>();

  constructor(name: ModelName, scene: Object3D, shared: SharedUniforms) {
    scene.updateWorldMatrix(true, true);
    const wanted = SPECS[name].nodes;
    const order: string[] = [];
    const world: Matrix4[] = [];
    const boneList: Object3D[] = [];
    scene.traverse((node) => {
      if (!wanted.includes(node.name) || this.bones.has(node.name)) return;
      const bone = new Bone();
      bone.name = node.name;
      let up = node.parent;
      while (up && !this.bones.has(up.name)) up = up.parent;
      const parent = up ? this.bones.get(up.name)! : this.root;
      const local = up ? new Matrix4().copy(up.matrixWorld).invert().multiply(node.matrixWorld) : node.matrixWorld;
      local.decompose(bone.position, bone.quaternion, bone.scale);
      bone.rotation.order = 'YXZ';
      parent.add(bone);
      this.bones.set(node.name, bone);
      order.push(node.name);
      world.push(node.matrixWorld.clone());
      boneList.push(bone);
    });
    for (const bone of boneList) this.rest.set(bone, bone.position.clone());

    const boneOf = (mesh: Mesh): number => {
      let o: Object3D | null = mesh;
      while (o && !order.includes(o.name)) o = o.parent;
      return o ? order.indexOf(o.name) : 0;
    };
    const parts = collectParts(scene, new Matrix4(), boneOf);
    const geometry = bakeParts(parts, { skinned: true, morphs: true });
    this.metrics = measure(geometry, order, parts.map((p) => ({
      count: (p.mesh.geometry as BufferGeometry).attributes.position!.count,
      bone: p.bone,
      face: p.mesh.morphTargetDictionary?.blinkL !== undefined,
    })), world);
    disposeTree(scene);

    this.material = createClayMaterial(shared, { guest: true, felt: 9 });
    this.mesh = new SkinnedMesh(geometry, this.material);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.root.updateWorldMatrix(true, true);
    this.mesh.bind(new Skeleton(boneList as Bone[], world.map((m) => m.clone().invert())), new Matrix4());
    this.mesh.morphTargetInfluences = MORPHS.map(() => 0);
    this.mesh.morphTargetDictionary = Object.fromEntries(MORPHS.map((m, i) => [m, i]));
  }

  bone(name: string): Object3D | null {
    return this.bones.get(name) ?? null;
  }
  restPosition(bone: Object3D): Vector3 {
    return this.rest.get(bone)!;
  }
  setMorph(name: MorphName, value: number): void {
    this.mesh.morphTargetInfluences![MORPHS.indexOf(name)] = value;
  }
  set visible(on: boolean) {
    this.mesh.visible = on;
  }
  get visible(): boolean {
    return this.mesh.visible;
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.skeleton.dispose();
    this.material.dispose();
  }
}

function measure(
  geometry: BufferGeometry,
  order: readonly string[],
  parts: readonly { count: number; bone: number; face: boolean }[],
  world: readonly Matrix4[],
): RigMetrics {
  const pos = geometry.attributes.position as BufferAttribute;
  const v = new Vector3();
  const head = new Box3();
  const face = new Box3();
  const body = new Box3();
  let at = 0;
  for (const part of parts) {
    const name = order[part.bone];
    for (let i = 0; i < part.count; i++, at++) {
      v.fromBufferAttribute(pos, at);
      if (name === 'Head') head.expandByPoint(v);
      if (name === 'Body') body.expandByPoint(v);
      if (part.face) face.expandByPoint(v);
    }
  }
  geometry.computeBoundingBox();
  const hip = new Vector3().setFromMatrixPosition(world[order.indexOf('LegL')]!);
  return { height: geometry.boundingBox!.max.y, head, face, body, legLength: hip.y };
}
