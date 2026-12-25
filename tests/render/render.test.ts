import { describe, expect, it } from 'vitest';
import { Mesh, BoxGeometry, MeshBasicMaterial, Object3D, Vector3 } from 'three';
import { SpringBank, damp } from '../../src/render/mathx.ts';
import { WalkPath, createWalkSample } from '../../src/render/walkPath.ts';
import { InnStage } from '../../src/render/stage.ts';
import { ROOMS, SPECS } from '../../src/render/assetContract.ts';
import { AssetError } from '../../src/render/assetContract.ts';
import { validateModel } from '../../src/render/assets.ts';
import { bakeParts } from '../../src/render/bake.ts';

function fakeInn(): Object3D {
  const root = new Object3D();
  const add = (name: string, x: number, y: number, z: number): void => {
    const n = new Object3D();
    n.name = name;
    n.position.set(x, y, z);
    root.add(n);
  };
  add('Stand_entry', -3.36, 0, -0.54);
  add('DoorStep', -3.36, 0, 0.1);
  add('StairBottom', -2.35, 0, -0.55);
  add('StairTop', -2.35, 2.56, -0.55);
  ROOMS.forEach((r) => {
    const i = ['entry', 'hearth', 'pantry', 'moon', 'quilt', 'attic'].indexOf(r);
    const x = ((i % 3) - 1) * 3.36;
    const y = i >= 3 ? 2.56 : 0;
    add(`Stand_${r}`, x, y, -0.54);
    add(`Bed_${r}`, x, y + 0.49, -1.69);
  });
  return root;
}
const far = new BoxGeometry(0.1, 0.1, 0.1).translate(0, 90, 0);
const wall = new BoxGeometry(0.16, 6, 3).translate(-1.68, 2.5, -1.3);

describe('springs', () => {
  it('settle on their target without exploding at bad frame times', () => {
    const s = new SpringBank(1, 4, 0.5);
    s.target[0] = 1;
    for (let i = 0; i < 60; i++) s.step(0.1);
    expect(s.x[0]).toBeCloseTo(1, 2);
  });
  it('are frame-rate independent for damp', () => {
    let a = 0, b = 0;
    for (let i = 0; i < 30; i++) a = damp(a, 1, 18, 1 / 30);
    for (let i = 0; i < 144; i++) b = damp(b, 1, 18, 1 / 144);
    expect(a).toBeCloseTo(b, 5);
  });
  it('brings a mirrored smile to 90% within 250 ms', () => {
    let v = 0;
    for (let t = 0; t < 0.25 - 1 / 30; t += 1 / 60) v = damp(v, 1, 18, 1 / 60);
    expect(v).toBeGreaterThan(0.9);
  });
});

describe('walking', () => {
  it('keeps the feet still while planted and ends on the bed', () => {
    const p = new WalkPath([{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }], 0.5);
    const a = createWalkSample(), b = createWalkSample();
    for (let i = 0; i < 400; i++) {
      p.sample(i / 400, a);
      p.sample((i + 1) / 400, b);
      if (a.air === 0 && b.air === 0 && a.hop === b.hop) expect(b.x).toBe(a.x);
      expect(Math.abs(b.x - a.x)).toBeLessThan(0.05);
    }
    expect(p.sample(1, a).x).toBeCloseTo(3);
  });
  it('uses arches and stairs when they are open', () => {
    const stage = new InnStage(fakeInn(), far, new MeshBasicMaterial());
    expect(stage.openings).toEqual({ arches: [true, true, true, true], hatch: true, doorway: true });
    for (const r of ROOMS) {
      const route = stage.route(r);
      expect(route.every((p) => p.z <= 0)).toBe(true);
      const end = route.at(-1)!;
      expect(new Vector3(end.x, end.y, end.z).distanceTo(stage.bed(r))).toBeLessThan(1e-6);
    }
    expect(stage.route('attic').some((p) => p.via === 'climb')).toBe(true);
  });
  it('goes round the front when a wall is solid', () => {
    const stage = new InnStage(fakeInn(), wall, new MeshBasicMaterial());
    expect(stage.openings.arches).toEqual([false, true, false, true]);
    expect(stage.route('hearth').some((p) => p.z > 0.3)).toBe(true);
    expect(stage.route('moon').some((p) => p.z > 0.3)).toBe(false);
  });
});

describe('assets', () => {
  it('names the file and every missing part', () => {
    expect(() => validateModel('pip', new Object3D())).toThrow(AssetError);
    expect(() => validateModel('pip', new Object3D())).toThrow(/models\/pip\.glb.*node Head.*morph blinkL/);
    expect(SPECS.tofu.nodes).toContain('EarTipL');
  });
  it('bakes meshes into one geometry', async () => {
    const { MeshStandardMaterial, Matrix4 } = await import('three');
    const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: '#ff0000' }));
    const g = bakeParts([{ mesh, matrix: new Matrix4().setPosition(2, 0, 0), bone: 0 }, { mesh, matrix: new Matrix4(), bone: 1 }], { skinned: true, morphs: true });
    expect(g.index!.count).toBe(72);
    expect(g.boundingBox!.max.x).toBeCloseTo(2.5);
    expect(g.attributes.color!.getX(0)).toBeCloseTo(1, 3);
  });
});
