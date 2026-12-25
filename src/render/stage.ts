/** Where guests stand, walk and sleep. Routes adapt to the openings that really exist in inn.glb. */
import { Mesh, Raycaster, Vector3, type BufferGeometry, type Material, type Object3D } from 'three';
import type { RoomId } from '../shared/contracts.ts';
import { COLUMN_PITCH, ROOMS, slotOf } from './assetContract.ts';
import type { StageMap } from './actor.ts';
import { WalkPath, type Waypoint } from './walkPath.ts';

export interface Openings {
  /** Interior archways: ground left, ground right, upper left, upper right. */
  arches: [boolean, boolean, boolean, boolean];
  hatch: boolean;
  doorway: boolean;
}

const OUTSIDE_Z = 0.62;

export function nodePosition(root: Object3D, name: string): Vector3 {
  const node = root.getObjectByName(name);
  if (!node) throw new Error(`inn.glb has no node ${name}`);
  return node.getWorldPosition(new Vector3());
}

export class InnStage implements StageMap {
  readonly openings: Openings;
  readonly entry: Vector3;
  readonly doorX: number;
  readonly stairBottom: Vector3;
  readonly stairTop: Vector3;
  readonly beds = new Map<RoomId, Vector3>();
  readonly stands = new Map<RoomId, Vector3>();
  private readonly ray = new Raycaster();
  private readonly probe: Mesh<BufferGeometry, Material>;

  constructor(inn: Object3D, shell: BufferGeometry, material: Material) {
    inn.updateWorldMatrix(true, true);
    this.probe = new Mesh(shell, material);
    this.entry = nodePosition(inn, 'Stand_entry');
    this.doorX = nodePosition(inn, 'DoorStep').x;
    this.stairBottom = nodePosition(inn, 'StairBottom');
    this.stairTop = nodePosition(inn, 'StairTop');
    for (const r of ROOMS) {
      this.beds.set(r, nodePosition(inn, `Bed_${r}`));
      this.stands.set(r, nodePosition(inn, `Stand_${r}`));
    }
    const upper = this.stairTop.y;
    const lane = this.entry.z;
    const open = (x: number, floor: number): boolean =>
      [0.35, 0.8, 1.25].every((h) => this.clear(x - 0.45, floor + h, lane, 1, 0, 0, 0.9));
    const wall = COLUMN_PITCH / 2;
    this.openings = {
      arches: [open(-wall, 0), open(wall, 0), open(-wall, upper), open(wall, upper)],
      hatch: this.clear(this.stairTop.x, upper + 0.6, this.stairTop.z, 0, -1, 0, 1.4),
      doorway: this.clear(this.doorX, 1, -1.9, 0, 0, -1, 1.3),
    };
  }

  private clear(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number): boolean {
    this.ray.set(new Vector3(x, y, z), new Vector3(dx, dy, dz));
    this.ray.far = far;
    return this.ray.intersectObject(this.probe, false).length === 0;
  }

  /** Height of the snow or floor under a point near the front of the inn. */
  groundAt(x: number, z: number, from = 1.2): number {
    this.ray.set(new Vector3(x, from, z), new Vector3(0, -1, 0));
    this.ray.far = 4;
    return this.ray.intersectObject(this.probe, false)[0]?.point.y ?? 0;
  }

  enterPath(stride: number): WalkPath {
    const start = this.openings.doorway ? -3.25 : -2.95;
    return new WalkPath([
      { x: this.doorX, y: 0, z: start },
      { x: this.doorX, y: 0, z: -1.7 },
      { x: this.entry.x, y: this.entry.y, z: this.entry.z },
    ], stride);
  }

  walkPath(room: RoomId, stride: number): WalkPath {
    return new WalkPath(this.route(room), stride);
  }

  route(room: RoomId): Waypoint[] {
    const slot = slotOf(room);
    const column = slot % 3;
    const upper = slot >= 3;
    const stand = this.stands.get(room)!;
    const bed = this.beds.get(room)!;
    const { arches, hatch } = this.openings;
    const points: Waypoint[] = [{ x: this.entry.x, y: this.entry.y, z: this.entry.z }];
    const at = (x: number, y: number, z: number, via: Waypoint['via'] = 'floor'): void => {
      points.push({ x, y, z, via });
    };
    const through = (floor: number): boolean =>
      column === 0 || (arches[floor * 2]! && (column === 1 || arches[floor * 2 + 1]!));
    if (upper && hatch && through(1)) {
      const lane = this.entry.z;
      at(this.stairBottom.x, this.stairBottom.y, lane);
      at(this.stairBottom.x, this.stairBottom.y, this.stairBottom.z);
      at(this.stairTop.x, this.stairTop.y, this.stairTop.z, 'climb');
      at(this.stairTop.x, this.stairTop.y, lane);
    } else if (upper || !through(0)) {
      // No way through: go round the front in the snow. Upstairs rooms need one heroic leap.
      const x0 = this.entry.x;
      at(x0, this.groundAt(x0, OUTSIDE_Z), OUTSIDE_Z);
      at(stand.x, this.groundAt(stand.x, OUTSIDE_Z), OUTSIDE_Z);
      if (upper) at(stand.x, stand.y, stand.z, 'leap');
    }
    at(stand.x, stand.y, stand.z);
    at(bed.x, bed.y, bed.z, 'leap');
    return points;
  }

  bed(room: RoomId): Vector3 {
    return this.beds.get(room)!;
  }

  groupSpot(index: number, count: number, out: Vector3): Vector3 {
    const k = index - (count - 1) / 2;
    return out.set(-5.0 + k * 1.3, 0, 9.2 - Math.abs(k) * 0.14 + (index % 2) * 0.45);
  }
}
