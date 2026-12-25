/** Assembles the inn, the guests, the light and the camera into the WorldView the app talks to. */
import {
  ACESFilmicToneMapping, BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, Matrix4, Mesh, Object3D,
  PCFShadowMap, PlaneGeometry, Scene, Vector3, WebGLRenderer,
} from 'three';
import type {
  GameEvent, GameSnapshot, GuestId, GuestSnapshot, RoomId, ScreenId, Settings, SignalState, WorldView,
} from '../shared/contracts.ts';
import { Actor, type ActorEffect, type Ball, type FrameInfo } from './actor.ts';
import { COLUMN_PITCH, GUESTS, KEEPSAKES, ROOMS, slotOf, type ModelName } from './assetContract.ts';
import { loadModels, type ModelSource } from './assets.ts';
import { bakeRigid, disposeTree } from './bake.ts';
import { CameraRig } from './camera.ts';
import { createClayMaterial, createSharedUniforms, type ClayMaterial } from './materials.ts';
import { clamp, clamp01, damp, heartbeat, mix, ramp, Rng, TAU } from './mathx.ts';
import { Rig } from './rig.ts';
import { createSnow, FLAME, GLOW, HEART, SHADOW, SMOKE, Sprites, STAR, ZED } from './sprites.ts';
import { InnStage, nodePosition } from './stage.ts';
import { Sky } from './sky.ts';

type Clay = Mesh<BufferGeometry, ClayMaterial>;

const GROUND_Y = -0.2;
const HONEY = new Color('#ffb765');
const NIGHT_HORIZON = new Color('#4a5480');
const DAWN_HORIZON = new Color('#ffd3a4');
const MOON = new Color('#9db8ff');
const SUN = new Color('#ffcf96');

/** Who keeps the title screen company, and where. */
const TITLE_ROOMS: Readonly<Record<GuestId, RoomId>> = {
  bramble: 'hearth', pip: 'pantry', mochi: 'moon', tofu: 'quilt', olive: 'attic',
};

function smoothGround(rng: Rng): BufferGeometry {
  const plane = new PlaneGeometry(90, 60, 90, 60);
  plane.rotateX(-Math.PI / 2);
  const pos = plane.attributes.position as BufferAttribute;
  const n = pos.count;
  const color = new Float32Array(n * 4);
  const surface = new Float32Array(n * 4);
  const phase = rng.next() * 9;
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) - 8;
    // The front row reaches past the camera, which stands far back in narrow windows.
    const away = Math.hypot(x / 7.4, (z + 1) / 3.4);
    const bumps = Math.sin(x * 0.42 + phase) * Math.cos(z * 0.5 + 1) * 0.28 + Math.sin(x * 0.17 + z * 0.23) * 0.5;
    pos.setXYZ(i, x, GROUND_Y + (z > 1.5 && Math.abs(x + 4) < 8 ? 0.25 : 1) * bumps * ramp(1, 2.4, away) * 0.6, i >= n - 91 ? 70 : z);
    const tone = 0.93 + 0.05 * Math.sin(x * 1.3 + z);
    color.set([0.80 * tone, 0.87 * tone, 0.97 * tone, 1], i * 4);
    surface.set([0, 0, 0, 0.9], i * 4);
  }
  plane.setAttribute('color', new BufferAttribute(color, 4));
  plane.setAttribute('surface', new BufferAttribute(surface, 4));
  plane.deleteAttribute('uv');
  plane.computeVertexNormals();
  return plane;
}

function heightAt(ground: BufferGeometry, x: number, z: number): number {
  const pos = ground.attributes.position as BufferAttribute;
  const ix = clamp(Math.round(x + 45), 0, 90);
  const iz = clamp(Math.round(z + 38), 0, 60);
  return pos.getY(iz * 91 + ix);
}

/** Merges already baked geometries. */
function mergeBaked(list: readonly { geometry: BufferGeometry; matrix: Matrix4 }[]): BufferGeometry {
  let vertices = 0;
  let indices = 0;
  for (const { geometry } of list) {
    vertices += geometry.attributes.position!.count;
    indices += geometry.index!.count;
  }
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const color = new Uint16Array(vertices * 4);
  const surface = new Uint16Array(vertices * 4);
  const index = new Uint32Array(indices);
  let v = 0;
  let k = 0;
  for (const { geometry, matrix } of list) {
    const g = geometry.clone().applyMatrix4(matrix);
    position.set(g.attributes.position!.array, v * 3);
    normal.set(g.attributes.normal!.array, v * 3);
    color.set(g.attributes.color!.array, v * 4);
    surface.set(g.attributes.surface!.array, v * 4);
    for (let i = 0; i < g.index!.count; i++) index[k++] = v + g.index!.getX(i);
    v += g.attributes.position!.count;
    g.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(position, 3));
  out.setAttribute('normal', new BufferAttribute(normal, 3));
  out.setAttribute('color', new BufferAttribute(color, 4, true));
  out.setAttribute('surface', new BufferAttribute(surface, 4, true));
  out.setIndex(new BufferAttribute(index, 1));
  return out;
}

function titleSnapshot(): GameSnapshot {
  return {
    night: 1, timeS: 0, frozen: false, attending: null, roomOf: {}, allAsleep: false, lightsOut: null, result: null,
    guests: GUESTS.map((id): GuestSnapshot => ({
      id, phase: 'awake', room: TITLE_ROOMS[id], walk: 1, sleepiness: 0, uncurl: 1,
      mirror: { smile: 0, breath: 0, eyesClosed: 0, surprise: 0 }, giggling: false, gag: null, copy: null,
    })),
  };
}

export class InnWorld implements WorldView {
  private readonly canvas: HTMLCanvasElement;
  private readonly source: ModelSource;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly rig = new CameraRig();
  private readonly shared = createSharedUniforms();
  private readonly sprites = new Sprites();
  private readonly snow = createSnow();
  private readonly sky = new Sky();
  private readonly key = new DirectionalLight(0xffffff, 1);
  private readonly fog = new Fog(0x4a5480, 27, 58);
  private readonly rng = new Rng(20261225);
  private readonly actors = new Map<GuestId, Actor>();
  private readonly list: Actor[] = [];
  private readonly blankets = new Map<RoomId, Clay>();
  private readonly keepsakes = new Map<GuestId, Clay>();
  private readonly statics: Clay[] = [];
  private readonly clay = createClayMaterial(this.shared, { felt: 5 });
  private stage: InnStage | null = null;
  private door: Clay | null = null;
  private mobile: Clay | null = null;
  private backdrop: Clay | null = null;
  private readonly fire = new Vector3();
  private readonly smoke = new Vector3();
  private readonly lamps: Vector3[] = [];
  private readonly streetLamps: Vector3[] = [];
  private readonly level = new Float32Array(6).fill(0.8);
  private readonly roomGlow = new Float32Array(6);
  private readonly title = titleSnapshot();
  private readonly frame: FrameInfo = {
    time: 0, dt: 0, screen: 'title', reduced: false, frozen: false, camera: this.rig.camera.position,
  };

  private screen: ScreenId = 'title';
  private settings: Settings = { muted: false, volume: 1, reducedMotion: false };
  private snapshot: GameSnapshot | null = null;
  private hover: { guest?: GuestId; room?: RoomId; door?: boolean } | null = null;
  private time = 0;
  private dawn = 0;
  private dark = 0;
  private pulsePhase = 0;
  private emberAt = 0;
  private smokeAt = 0;
  private rattle = 0;
  private doorOpen = 0;
  private sparkle = 0;
  private lost = false;
  private disposed = false;
  private capturing = false;
  private shadowDawn = -1;
  private width = 1280;
  private height = 720;
  /** No supersampling on ordinary screens: 4x multisampling already smooths the edges. */
  private readonly maxRatio = clamp(window.devicePixelRatio || 1, 0.75, 1.25);
  private ratio = this.maxRatio;
  private slowFor = 0;
  private fastFor = 0;
  private fps = 60;
  private lastFrameMs = 0;
  private readonly v = new Vector3();
  private readonly w = new Vector3();

  constructor(canvas: HTMLCanvasElement, source: ModelSource) {
    this.canvas = canvas;
    this.source = source;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.info.autoReset = false;
    this.scene.fog = this.fog;
    this.scene.add(this.sky.mesh, this.sprites.mesh, this.snow, this.key, this.key.target);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    const c = this.key.shadow.camera;
    c.left = -13; c.right = 13; c.top = 11; c.bottom = -9; c.near = 1; c.far = 50;
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.05;
    this.key.shadow.radius = 4;
    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    const box = canvas.getBoundingClientRect();
    this.resize(box.width || window.innerWidth, box.height || window.innerHeight);
  }

  private readonly onLost = (e: Event): void => {
    e.preventDefault();
    this.lost = true;
  };
  private readonly onRestored = (): void => {
    this.lost = false;
    this.shadowDawn = -1;
  };
  private readonly onPointer = (e: PointerEvent): void => {
    this.rig.pointer((e.clientX / Math.max(1, window.innerWidth)) * 2 - 1, (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
  };

  // ---------- loading ----------

  async load(onProgress: (fraction: number) => void): Promise<void> {
    const models = await loadModels(this.source, (f) => onProgress(f * 0.9));
    if (this.disposed) return;
    this.buildInn(models.inn);
    this.buildProps(models.props);
    for (const id of GUESTS) this.buildGuest(id, models);
    onProgress(0.95);
    this.actors.forEach((a) => { a.rig.visible = true; });
    await this.renderer.compileAsync(this.scene, this.rig.camera);
    this.actors.forEach((a) => a.hide());
    onProgress(1);
  }

  private solid(geometry: BufferGeometry, material: ClayMaterial = this.clay, shadow = true): Clay {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    return mesh;
  }

  private buildInn(inn: Object3D): void {
    inn.updateWorldMatrix(true, true);
    const moving = new Set<Object3D>();
    const separate = (name: string): Clay => {
      const node = inn.getObjectByName(name)!;
      node.traverse((o) => moving.add(o));
      const geometry = bakeRigid(node, node.matrixWorld.clone().invert());
      const mesh = this.solid(geometry, createClayMaterial(this.shared, { felt: 5 }));
      node.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
      return mesh;
    };
    this.door = separate('Door');
    this.mobile = separate('Mobile');
    const shell = bakeRigid(inn, new Matrix4(), (m) => !moving.has(m));
    this.statics.push(this.solid(shell));
    this.stage = new InnStage(inn, shell, this.clay);
    this.fire.copy(nodePosition(inn, 'FireAnchor'));
    this.smoke.copy(nodePosition(inn, 'Smoke'));
    const lamps = ['entry', 'hearth', 'pantry', 'moon', 'quilt', 'attic'].map((r) => nodePosition(inn, `Lamp_${r}`));
    this.lamps.push(...lamps);
    const upper = this.stage.stairTop.y;
    const s = this.shared;
    s.uUpperFloor.value = upper;
    s.uFirePos.value.copy(this.fire).add(this.v.set(0, 0.22, 0.42));
    for (let i = 0; i < 6; i++) {
      s.uLampPos.value[i]!.copy(lamps[i]!).z += 0.16;
      const floor = i >= 3 ? upper : 0;
      s.uFrontPos.value[i]!.set(((i % 3) - 1) * COLUMN_PITCH + 0.35, floor + 1.95, 0.75);
    }
    if (!this.stage.openings.doorway) {
      // The wall behind the door is solid in this file: show a slice of night there instead.
      const g = new PlaneGeometry(1.36, 1.86);
      const n = g.attributes.position!.count;
      const color = new Float32Array(n * 4);
      const surface = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        const low = g.attributes.position!.getY(i) < 0 ? 1 : 0.35;
        color.set([0.02, 0.03, 0.07, 1], i * 4);
        surface.set([0.010 * low, 0.015 * low, 0.034 * low, 1], i * 4);
      }
      g.setAttribute('color', new BufferAttribute(color, 4));
      g.setAttribute('surface', new BufferAttribute(surface, 4));
      this.backdrop = this.solid(g, this.clay, false);
      this.backdrop.position.set(this.stage.doorX, 0.96, this.door.position.z - 0.05);
    }
    disposeTree(inn);
  }

  private buildProps(props: Object3D): void {
    const take = (name: string): BufferGeometry => {
      const node = props.getObjectByName(name)!;
      node.updateWorldMatrix(true, true);
      return bakeRigid(node, node.matrixWorld.clone().invert());
    };
    const ground = smoothGround(this.rng);
    const land = this.solid(ground, createClayMaterial(this.shared, { felt: 1.4 }), false);
    land.renderOrder = 2;
    this.statics.push(land);
    const parts: { geometry: BufferGeometry; matrix: Matrix4 }[] = [];
    const source = new Map<string, BufferGeometry>();
    const holder = new Object3D();
    const place = (name: string, x: number, z: number, scale = 1, turn = 0, sink = 0.05): void => {
      if (!source.has(name)) source.set(name, take(name));
      holder.position.set(x, heightAt(ground, x, z) - sink, z);
      holder.rotation.set(0, turn, 0);
      holder.scale.setScalar(scale);
      holder.updateMatrix();
      parts.push({ geometry: source.get(name)!, matrix: holder.matrix.clone() });
    };
    const trees: readonly (readonly [string, number, number, number])[] = [
      ['Tree1', -8.2, -3.4, 1.7], ['Tree2', -10.4, -1.2, 1.6], ['Tree3', -7.3, -0.6, 1.25], ['Tree1', -12.6, -5, 2],
      ['Tree2', -9.6, -7, 1.9], ['Tree1', 8.3, -3.2, 1.75], ['Tree3', 7.4, -0.3, 1.4], ['Tree2', 10.2, -1.6, 1.7],
      ['Tree1', 12.4, -4.8, 2.1], ['Tree2', 9.4, -7.4, 2], ['Tree3', 11.6, 1.2, 1.3], ['Tree1', 15.4, -3, 1.9],
      ['Tree3', -14.8, -2.2, 1.7],
    ];
    for (const [name, x, z, scale] of trees) place(name, x, z, scale, this.rng.range(0, TAU));
    for (const [x, z] of [[-7.6, 2.0], [7.7, 2.0]] as const) {
      place('LampPost', x, z, 1.12);
      this.streetLamps.push(new Vector3(x, heightAt(ground, x, z) + 1.12 * 1.85, z));
    }
    place('Fence', 9.75, 1.7, 1, -0.06);
    place('Fence', 11.75, 1.55, 1, 0.1);
    place('Fence', -9.8, 1.75, 1, 0.05);
    place('Fence', -11.8, 1.6, 1, -0.08);
    const outside = this.solid(mergeBaked(parts));
    outside.renderOrder = 1;
    this.statics.push(outside);
    source.forEach((g) => g.dispose());
    for (const room of ROOMS) {
      const blanket = this.solid(take(`Blanket_${room}`), createClayMaterial(this.shared, { drape: true, felt: 7 }), false);
      const bed = this.stage!.bed(room);
      blanket.position.copy(bed);
      this.blankets.set(room, blanket);
    }
    for (const id of GUESTS) {
      const keep = this.solid(take(KEEPSAKES[id]), this.clay, false);
      keep.visible = false;
      this.keepsakes.set(id, keep);
    }
    disposeTree(props);
  }

  private buildGuest(id: GuestId, models: Record<ModelName, Object3D>): void {
    const rig = new Rig(id, models[id], this.shared);
    let ball: Ball | null = null;
    if (id === 'pip') {
      const geometry = bakeRigid(models.curl);
      const box = geometry.boundingBox!;
      const radius = (box.max.y - box.min.y) / 2;
      geometry.translate(0, -(box.max.y + box.min.y) / 2, -(box.max.z + box.min.z) / 2);
      const mesh = this.solid(geometry, createClayMaterial(this.shared, { guest: true, felt: 9 }), false);
      ball = { mesh, radius };
      disposeTree(models.curl);
    }
    rig.mesh.castShadow = false;
    this.scene.add(rig.root, rig.mesh);
    const actor = new Actor(id, rig, this.stage!, this.onEffect, ball);
    this.actors.set(id, actor);
    this.list.push(actor);
  }

  // ---------- effects ----------

  private readonly onEffect = (kind: ActorEffect, a: Actor): void => {
    const p = a.position;
    const h = a.rig.metrics.height;
    const s = this.sprites;
    if (kind === 'snore') {
      const size = 0.03 + h * 0.075;
      s.spawn(ZED, a.headWorld.x + h * 0.24, a.headWorld.y + h * 0.36, a.headWorld.z + 0.18, 0.09, 0.26, 0.05, 2.7, size, 0.9, 0.86, 0.91, 1, 0.95);
    } else if (kind === 'puff') {
      s.burst(SMOKE, 7, p.x, p.y + h * 0.4, p.z + 0.2, 0.55, 0.12, 0.98, 0.9, 0.8);
    } else if (kind === 'dizzy') {
      s.burst(STAR, 5, a.headWorld.x, a.headWorld.y + h * 0.35, a.headWorld.z + 0.1, 0.5, 0.08, 1, 0.84, 0.4);
    } else if (p.z > 0.2) {
      s.burst(SMOKE, 3, p.x, p.y + 0.04, p.z, 0.25, 0.08, 0.93, 0.96, 1);
    }
  };

  handle(events: readonly GameEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'knock': this.rattle = 1; break;
        case 'caught': this.actors.get(e.guest)?.cheer(0.45); break;
        case 'uncurled': this.above('pip', HEART, 5, 0.075, 0.95, 0.5, 0.5); this.actors.get('pip')?.cheer(1.2); break;
        case 'gagSurvived': this.above('tofu', STAR, 5, 0.07, 1, 0.84, 0.4); break;
        case 'gagFailed': this.actors.get('tofu')?.cheer(1.2); break;
        case 'copyOk': this.actors.get('mochi')?.cheer(1); this.above('mochi', STAR, 4, 0.07, 1, 0.84, 0.4); break;
        case 'copyMiss': this.actors.get('mochi')?.shakeHead(); break;
        case 'giggleSpread': this.above(e.to, HEART, 3, 0.06, 1, 0.72, 0.45); this.actors.get(e.to)?.cheer(1); break;
        case 'arrived': this.above(e.guest, HEART, 2, 0.06, 0.95, 0.55, 0.55); break;
        case 'stirred': this.actors.get(e.guest)?.cheer(1.1); break;
        case 'innHop': for (const a of this.list) if (a.present) a.hop(1.7 * (this.settings.reducedMotion ? 0.4 : 1)); break;
        case 'chime': this.sparkle = 1; break;
        default: break;
      }
    }
  }

  private above(id: GuestId, kind: number, count: number, size: number, r: number, g: number, b: number): void {
    const a = this.actors.get(id);
    if (!a?.present) return;
    this.sprites.burst(kind, count, a.headWorld.x, a.headWorld.y + a.rig.metrics.height * 0.42, a.headWorld.z + 0.15, 0.42, size, r, g, b);
  }

  // ---------- state from the app ----------

  setScreen(screen: ScreenId): void {
    if (screen === this.screen) return;
    const cut = screen === 'morning' || this.screen === 'morning';
    this.screen = screen;
    if (cut) this.rig.snap();
  }
  setSettings(s: Settings): void { this.settings = { ...s }; }
  setSkyline(values: readonly number[]): void { this.sky.setSkyline(values); }
  setHover(target: { guest?: GuestId; room?: RoomId; door?: boolean } | null): void { this.hover = target; }

  render(snapshot: GameSnapshot | null, signal: SignalState, dtS: number): void {
    if (this.disposed || this.lost || this.capturing || !this.stage || document.hidden) return;
    const now = performance.now();
    this.adapt(now - this.lastFrameMs);
    this.lastFrameMs = now;
    const dt = clamp(dtS, 0, 0.05);
    this.time += dt;
    const onStage = this.screen === 'night' || this.screen === 'lightsOut' || this.screen === 'morning';
    const shown = snapshot && onStage ? snapshot : this.animateTitle(signal);
    this.snapshot = shown;

    const f = this.frame;
    f.time = this.time;
    f.dt = dt;
    f.screen = this.screen;
    f.reduced = this.settings.reducedMotion;
    f.frozen = shown.frozen && this.screen === 'night';
    let count = 0;
    for (const g of shown.guests) if (this.actors.has(g.id)) count++;
    let index = 0;
    for (const actor of this.list) {
      let state: GuestSnapshot | null = null;
      for (const g of shown.guests) if (g.id === actor.id) state = g;
      if (state) actor.update(state, f, shown.attending === actor.id, index++, count);
      else if (actor.present) actor.hide();
    }

    this.aim(shown);
    this.rig.update(dt, this.time, f.reduced);
    // Narrow windows push the camera far back; the inn itself must stay clear of the fog.
    this.fog.near = Math.max(27, this.rig.camera.position.z + 8);
    this.fog.far = this.fog.near + 31;
    this.light(shown, signal, dt);
    this.moveDoor(dt);
    this.moveBlankets(shown, dt);
    this.decorate(signal, dt);
    this.draw();
  }

  /** The title guests breathe and smile on their own; during setup they already copy the player. */
  private animateTitle(signal: SignalState): GameSnapshot {
    const t = this.time;
    const live = this.screen === 'setup' && signal.source !== 'none' && signal.tracking === 'ok';
    const s = this.title;
    s.attending = this.screen === 'setup' ? 'pip' : null;
    for (let i = 0; i < s.guests.length; i++) {
      const g = s.guests[i]!;
      const wave = (t / 9 + i * 0.37) % 1;
      const m = g.mirror;
      m.breath = live ? signal.breath.level : 0.5 - 0.5 * Math.cos(t * 1.25 + i * 1.3);
      m.smile = live ? signal.smile : ramp(0.05, 0.12, wave) * (1 - ramp(0.55, 0.65, wave));
      m.eyesClosed = live && signal.eyesClosed ? 1 : 0;
      m.surprise = live ? signal.surprise : 0;
    }
    return s;
  }

  private aim(s: GameSnapshot): void {
    const aspect = this.width / this.height;
    if (this.screen === 'morning') { this.rig.morning(aspect); return; }
    let busy = false;
    for (const g of s.guests) if (g.phase === 'choosing' || (g.phase === 'walking' && g.id === s.attending)) busy = true;
    const actor = s.attending ? this.actors.get(s.attending) : undefined;
    let settled = false;
    let loose = 0;
    for (const g of s.guests) {
      if (g.id === s.attending && g.room && (g.phase === 'awake' || g.phase === 'drowsy' || g.phase === 'asleep')) settled = true;
      if (g.id === s.attending && (g.gag || g.copy)) loose = g.gag ? 1 : 0.4;
    }
    if (actor && settled && !busy && this.screen !== 'lightsOut') {
      const h = actor.rig.metrics.head;
      const size = clamp(h.max.y - h.min.y, 0.3, 0.8);
      const centre = this.v.set(actor.position.x, actor.position.y + (h.max.y + h.min.y) / 2, actor.position.z);
      const column = Math.round(actor.position.x / COLUMN_PITCH) * COLUMN_PITCH;
      this.rig.close(centre, size, aspect, column, loose);
      // The setup mirror sits in the middle of the window, so Pip looks on from the right.
      if (this.screen === 'setup') this.rig.shift(0.31);
      return;
    }
    // The title text needs the left third of a wide window.
    const room = this.screen === 'title' || this.screen === 'consent' ? ramp(1.35, 1.7, aspect) : 0;
    this.rig.wide(aspect, 0, mix(this.screen === 'lightsOut' ? 0.97 : 1, 1.12, room));
    // While a guest waits for a key, the key board covers the lower right corner.
    let choosing = false;
    for (const g of s.guests) if (g.phase === 'choosing') choosing = true;
    this.rig.shift(choosing && this.screen === 'night' ? -0.135 * ramp(1.3, 1.75, aspect) : 0.165 * room);
  }

  private light(s: GameSnapshot, signal: SignalState, dt: number): void {
    const morning = this.screen === 'morning';
    this.dawn = damp(this.dawn, morning ? 1 : 0, morning ? 0.9 : 3, dt);
    if (morning && this.dawn > 0.995) this.dawn = 1;
    const d = this.dawn;
    const out = this.screen === 'lightsOut' ? ramp(0, 0.25, s.lightsOut?.progress ?? 0) : 0;
    this.dark = damp(this.dark, out, 2.2, dt);
    const u = this.shared;
    for (let i = 0; i < 6; i++) this.roomGlow[i] = i === 0 ? 0.85 : 0.72;
    for (const g of s.guests) {
      if (!g.room || morning) continue;
      const i = slotOf(g.room);
      if (g.phase === 'asleep') this.roomGlow[i] = 0.2;
      else if (g.phase !== 'walking') this.roomGlow[i] = mix(1, 0.5, clamp01(g.sleepiness)) + (s.attending === g.id ? 0.06 : 0);
    }
    for (let i = 0; i < 6; i++) {
      const goal = (morning ? 0.5 : this.roomGlow[i]!) * (1 - this.dark * 0.9);
      const l = (this.level[i] = damp(this.level[i]!, goal, 1.5, dt));
      const warm = l * (1 + 0.012 * Math.sin(this.time * 7.3 + i * 2));
      u.uLampCol.value[i]!.copy(HONEY).multiplyScalar(2.5 * warm);
      u.uFrontCol.value[i]!.setRGB(1, 0.80, 0.60).multiplyScalar(0.30 + 0.85 * l);
      // Dim rooms stay readable in soft blue.
      u.uAmbient.value[i]!.setRGB(mix(0.10, 0.27, l), mix(0.13, 0.20, l), mix(0.24, 0.17, l));
      u.uEmit.value[i] = 0.05 + 0.5 * Math.min(1, l * 1.1);
    }
    if (this.hover?.room) {
      const k = 0.34 + 0.08 * Math.sin(this.time * 4);
      const c = u.uAmbient.value[slotOf(this.hover.room)]!;
      c.setRGB(c.r + k * 1.2, c.g + k, c.b + k * 0.7);
    }
    // Fire: flicker, and embers that beat with the real pulse when there is one.
    let beat = 0;
    if (signal.pulseBpm !== null) {
      this.pulsePhase = (this.pulsePhase + (dt * signal.pulseBpm) / 60) % 1;
      beat = heartbeat(this.pulsePhase);
    }
    const flick = this.settings.reducedMotion ? 1 : 1 + 0.10 * Math.sin(this.time * 11.3) * Math.sin(this.time * 7.1) + 0.05 * Math.sin(this.time * 23);
    this.fireLevel = (flick + beat * 0.4) * (1 - this.dark * 0.72) * mix(1, 0.45, d);
    u.uFireCol.value.setRGB(1, 0.42, 0.13).multiplyScalar(2.4 * this.fireLevel);

    u.uHemiSky.value.setRGB(mix(0.115, 0.62, d), mix(0.165, 0.58, d), mix(0.36, 0.72, d));
    u.uHemiGround.value.setRGB(mix(0.075, 0.46, d), mix(0.095, 0.38, d), mix(0.19, 0.40, d));
    u.uRim.value.setRGB(mix(0.16, 0.75, d), mix(0.23, 0.50, d), mix(0.45, 0.32, d));
    u.uGable.value.setRGB(1, 0.62, 0.32).multiplyScalar(3.2 * (1 - d * 0.85) * (1 - this.dark * 0.6));
    u.uSparkle.value = mix(0.5, 0.9, d);
    this.key.color.copy(MOON).lerp(SUN, d);
    this.key.intensity = mix(1.05, 2.7, d);
    this.key.position.set(mix(8, -14, d), mix(15, 9, d), mix(14, 11, d));
    this.key.target.position.set(0, 2, 0);
    if (Math.abs(this.dawn - this.shadowDawn) > 0.04 || (this.dawn === 1 && this.shadowDawn !== 1)) {
      this.shadowDawn = this.dawn;
      this.key.updateMatrixWorld();
      this.key.target.updateMatrixWorld();
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.fog.color.copy(NIGHT_HORIZON).lerp(DAWN_HORIZON, d);
    this.sky.horizon.setRGB(mix(0.29, 1, d), mix(0.33, 0.83, d), mix(0.50, 0.64, d));
    this.sky.update(this.time, d, dt);
    this.snow.material.uniforms.uTime!.value = this.time;
    this.snow.material.uniforms.uAmount!.value = (this.settings.reducedMotion ? 0.4 : 1) * mix(1, 0.25, d);
    for (let i = 0; i < 6; i++) u.uOccluder.value[i]!.set(0, -50, 0, 0.01);
    for (const a of this.list) {
      if (!a.present || a.position.z > 0.1 || a.position.z < -2.6) continue;
      const column = clamp(Math.floor((a.position.x + COLUMN_PITCH * 1.5) / COLUMN_PITCH), 0, 2);
      const i = column + (a.position.y > u.uUpperFloor.value - 0.4 ? 3 : 0);
      const body = a.rig.metrics.body;
      const r = clamp((body.max.x - body.min.x) * 0.5, 0.12, 0.45);
      u.uOccluder.value[i]!.set(a.position.x, a.position.y + r * 1.05, a.position.z, r);
    }
    for (const a of this.list) {
      const on = this.hover?.guest === a.id ? 0.10 + 0.03 * Math.sin(this.time * 5) : 0;
      const h = a.rig.material.hover;
      h.setRGB(damp(h.r, on, 12, dt), damp(h.g, on * 0.8, 12, dt), damp(h.b, on * 0.45, 12, dt));
      a.ball?.mesh.material.hover.copy(h);
    }
  }
  private fireLevel = 1;

  private moveDoor(dt: number): void {
    let goal = 0;
    for (const a of this.list) {
      const t = a.enterProgress;
      if (t !== 0) goal = Math.max(goal, ramp(-0.28, -0.02, t) * (1 - ramp(0.72, 0.98, t)));
    }
    this.doorOpen = damp(this.doorOpen, goal, 9, dt);
    this.rattle = Math.max(0, this.rattle - dt * 1.4);
    const shake = Math.sin(this.rattle * 60) * 0.02 * this.rattle;
    const door = this.door!;
    door.rotation.y = -1.75 * this.doorOpen - Math.abs(shake);
    const on = this.hover?.door ? 0.12 : this.rattle * 0.05;
    const h = door.material.hover;
    h.setRGB(damp(h.r, on, 12, dt), damp(h.g, on * 0.8, 12, dt), damp(h.b, on * 0.45, 12, dt));
    if (this.backdrop) this.backdrop.visible = this.doorOpen > 0.01;
    const mob = this.mobile!;
    mob.rotation.y = Math.sin(this.time * 0.35) * 0.5;
    mob.rotation.z = Math.sin(this.time * 0.9) * 0.03;
  }

  private readonly cover = new Map<RoomId, number>();
  private moveBlankets(s: GameSnapshot, dt: number): void {
    for (const [room, mesh] of this.blankets) {
      let actor: Actor | null = null;
      if (this.screen !== 'morning') for (const g of s.guests) if (g.room === room && g.phase !== 'walking') actor = this.actors.get(g.id) ?? null;
      const tucked = actor ? actor.sleep : 0;
      const c = damp(this.cover.get(room) ?? 0, tucked, 3.5, dt);
      this.cover.set(room, c);
      const bed = this.stage!.bed(room);
      const e = c * c * (3 - 2 * c);
      const deep = mix(1, 3.1, e);
      mesh.scale.set(1, 1, deep);
      mesh.position.set(bed.x, bed.y + 0.02, bed.z + mix(0.6, 0.36, e));
      const drape = mesh.material.drape!;
      if (actor && !actor.isBall) {
        const m = actor.rig.metrics;
        const h = m.height;
        const wide = (m.body.max.x - m.body.min.x) * 0.5;
        drape.centre.set(0, mix(0.01, -0.12, clamp01((h - 0.55) / 0.7)), (bed.z + h * 0.10 - mesh.position.z) / deep, e);
        drape.radii.set(wide * 1.25 + 0.05, (m.body.max.y - m.body.min.y) * 0.62 + this.breathOf(actor) * 0.05 * h, (h * 0.5) / deep);
      } else drape.centre.w = 0;
    }
  }
  private breathOf(a: Actor): number {
    return a.inhale;
  }

  private decorate(signal: SignalState, dt: number): void {
    const s = this.sprites;
    const t = this.time;
    const d = this.dawn;
    s.begin(t);
    const close = this.rig.closeness;
    for (let i = 0; i < 6; i++) {
      const p = this.lamps[i]!;
      const l = this.level[i]!;
      s.put(GLOW, p.x, p.y, p.z + 0.1, 0.62, 1, 0.66, 0.30, 0.34 * l * (1 - d * 0.6));
      s.put(GLOW, p.x, p.y, p.z + 0.1, 1.5, 1, 0.55, 0.22, 0.12 * l * (1 - d * 0.6));
    }
    for (const p of this.streetLamps) {
      s.put(GLOW, p.x, p.y, p.z, 0.75, 1, 0.76, 0.42, 0.5 * (1 - d * 0.75));
      s.put(GLOW, p.x, p.y, p.z, 2.6, 1, 0.6, 0.28, 0.16 * (1 - d * 0.75));
    }
    const f = this.fire;
    const lit = clamp01(this.fireLevel);
    if (lit > 0.03) {
      const size = 0.30 * (0.55 + 0.45 * lit);
      s.put(FLAME, f.x - 0.13, f.y + size * 0.62, f.z + 0.1, size * 0.72, 1, 1, 1, lit, 0.06, 0.2, 0.05);
      s.put(FLAME, f.x + 0.14, f.y + size * 0.58, f.z + 0.11, size * 0.66, 1, 1, 1, lit, -0.08, 0.6, 0.06);
      s.put(FLAME, f.x, f.y + size * 0.9, f.z + 0.13, size, 1, 1, 1, lit, 0, 0.9, 0.08);
    }
    s.put(GLOW, f.x, f.y + 0.1, f.z + 0.3, 0.85, 1, 0.42, 0.13, 0.36 * this.fireLevel);
    this.emberAt -= dt;
    if (this.emberAt < 0) {
      this.emberAt = this.rng.range(0.25, 0.7) / (0.35 + this.fireLevel);
      s.spawn(GLOW, f.x + this.rng.range(-0.2, 0.2), f.y + 0.1, f.z + 0.2, this.rng.range(-0.08, 0.08), this.rng.range(0.4, 0.7), 0.08,
        this.rng.range(0.7, 1.4), 0.035, -0.4, 1, 0.62, 0.22, 1);
    }
    this.smokeAt -= dt;
    if (this.smokeAt < 0) {
      this.smokeAt = 0.55;
      const c = mix(0.52, 0.95, d);
      s.spawn(SMOKE, this.smoke.x + this.rng.range(-0.06, 0.06), this.smoke.y + 0.05, this.smoke.z, 0.22, 0.62, 0.02, 5.2, 0.2, 2.4,
        c, mix(0.57, 0.86, d), mix(0.74, 0.84, d), 0.3);
    }
    if (this.sparkle > 0) {
      this.sparkle -= dt * 0.5;
      if (this.rng.next() < 0.35) {
        s.spawn(STAR, this.rng.range(-5, 5), this.rng.range(0.5, 5), 0.3, 0, 0.3, 0, 1.4, 0.08, 0.2, 1, 0.88, 0.5, 0.9);
      }
    }
    const morning = this.screen === 'morning';
    let k = 0;
    for (const a of this.list) {
      const keep = this.keepsakes.get(a.id)!;
      keep.visible = morning && a.present && (this.snapshot?.result?.keepsakes.includes(a.id) ?? false);
      if (morning && a.present) {
        const g = this.groundUnder(a.position.x, a.position.z);
        a.lowerTo(g);
        s.put(SHADOW, a.position.x + 0.12, g + 0.03, a.position.z, a.rig.metrics.height * 0.58, 0.30, 0.26, 0.44, 0.8, 0, 0, 0);
        if (keep.visible) {
          const kx = a.position.x + 0.48;
          const kz = a.position.z + 0.62;
          keep.position.set(kx, this.groundUnder(kx, kz) + 0.01, kz);
          keep.rotation.y = 0.35 * Math.sin(t * 0.8 + k);
          s.put(SHADOW, kx, keep.position.y + 0.02, kz, 0.24, 0.30, 0.26, 0.44, 0.4, 0, 0, 0);
        }
        k++;
      } else if (!morning && a.present && a.walking && a.position.z > 0.15) {
        s.put(SHADOW, a.position.x, a.position.y + 0.03, a.position.z, a.rig.metrics.height * 0.4, 0.05, 0.07, 0.16, 0.45, 0, 0, 0);
      }
    }
    void signal;
    void close;
    s.end(dt);
  }

  private groundUnder(x: number, z: number): number {
    const g = this.statics[1]!.geometry;
    const x0 = Math.floor(x);
    const z0 = Math.floor(z);
    const u = x - x0;
    const v = z - z0;
    return mix(mix(heightAt(g, x0, z0), heightAt(g, x0 + 1, z0), u), mix(heightAt(g, x0, z0 + 1), heightAt(g, x0 + 1, z0 + 1), u), v);
  }

  private draw(): void {
    this.renderer.info.reset();
    this.renderer.render(this.scene, this.rig.camera);
  }

  // ---------- picking and labels ----------

  private toScreen(p: Vector3): Vector3 {
    p.project(this.rig.camera);
    p.x = (p.x * 0.5 + 0.5) * this.width;
    p.y = (-p.y * 0.5 + 0.5) * this.height;
    return p;
  }

  pick(x: number, y: number): { guest?: GuestId; room?: RoomId; door?: boolean } | null {
    if (!this.stage) return null;
    let best: GuestId | null = null;
    let near = Infinity;
    for (const a of this.list) {
      if (!a.present || a.position.z < -2.4) continue;
      const h = a.isBall ? a.rig.metrics.height * 0.7 : a.rig.metrics.height;
      const c = this.v.set(a.position.x, a.position.y + h * 0.5, a.position.z);
      const depth = c.distanceTo(this.rig.camera.position);
      this.toScreen(c);
      const r = Math.max(20, ((h * 0.56) / depth / Math.tan(this.rig.camera.fov * Math.PI / 360)) * this.height * 0.5);
      const q = Math.hypot((x - c.x) / (r * 0.85), (y - c.y) / r);
      if (q < 1 && depth < near) { near = depth; best = a.id; }
    }
    if (best) return { guest: best };
    // Intersect the pointer ray with the open front of the inn.
    const o = this.rig.camera.position;
    const dir = this.w.set((x / this.width) * 2 - 1, -(y / this.height) * 2 + 1, 0.5).unproject(this.rig.camera).sub(o);
    const t = (-0.6 - o.z) / dir.z;
    if (!(t > 0)) return null;
    const wx = o.x + dir.x * t;
    const wy = o.y + dir.y * t;
    const upper = this.shared.uUpperFloor.value;
    if (Math.abs(wx) > COLUMN_PITCH * 1.5 || wy < -0.1 || wy > upper * 2) return null;
    const slot = clamp(Math.floor(wx / COLUMN_PITCH + 1.5), 0, 2) + (wy > upper ? 3 : 0);
    if (slot === 0) return { door: true };
    for (const r of ROOMS) if (slotOf(r) === slot) return { room: r };
    return null;
  }

  anchor(target: { guest: GuestId } | { room: RoomId } | { door: true }): { x: number; y: number } | null {
    if (!this.stage) return null;
    const p = this.v;
    if ('guest' in target) {
      const a = this.actors.get(target.guest);
      if (!a?.present) return null;
      const h = a.isBall ? a.rig.metrics.height * 0.75 : a.rig.metrics.height;
      p.set(a.position.x, a.position.y + h * 1.06, a.position.z);
    } else if ('room' in target) {
      const slot = slotOf(target.room);
      p.set(((slot % 3) - 1) * COLUMN_PITCH, (slot >= 3 ? this.shared.uUpperFloor.value : 0) + 2.1, 0);
    } else {
      p.set(this.stage.doorX, 2.15, -2.2);
    }
    this.toScreen(p);
    if (p.z > 1 || p.x < 0 || p.y < 0 || p.x > this.width || p.y > this.height) return null;
    return { x: p.x, y: p.y };
  }

  // ---------- output ----------

  async capturePostcard(title: string): Promise<Uint8Array> {
    if (this.lost || !this.stage) throw new Error('The picture could not be taken because the 3D view is not running.');
    const W = 1600, H = 1000;
    const card = document.createElement('canvas');
    card.width = W;
    card.height = H;
    const ctx = card.getContext('2d');
    if (!ctx) throw new Error('This browser could not create the postcard.');
    await document.fonts?.load('600 54px "Fredoka Variable"').catch(() => undefined);
    const { width, height } = this;
    this.capturing = true;
    try {
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(W, H, false);
      this.rig.resize(W, H);
      this.snow.material.uniforms.uHeight!.value = H;
      this.draw();
      ctx.drawImage(this.renderer.domElement, 0, 0, W, H);
    } finally {
      this.capturing = false;
      this.resize(width, height);
      this.draw();
    }
    const fade = ctx.createLinearGradient(0, H - 210, 0, H);
    fade.addColorStop(0, 'rgba(38,28,62,0)');
    fade.addColorStop(1, 'rgba(38,28,62,0.62)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, H - 210, W, 210);
    ctx.strokeStyle = '#fbebd3';
    ctx.lineWidth = 26;
    ctx.strokeRect(13, 13, W - 26, H - 26);
    ctx.fillStyle = '#fff4e0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    let px = 58;
    const face = '"Fredoka Variable", Fredoka, "Trebuchet MS", sans-serif';
    do ctx.font = `600 ${px}px ${face}`; while (ctx.measureText(title).width > W - 180 && --px > 24);
    ctx.shadowColor = 'rgba(30,20,50,0.55)';
    ctx.shadowBlur = 14;
    ctx.fillText(title, W / 2, H - 66);
    const blob = await new Promise<Blob | null>((done) => card.toBlob(done, 'image/png'));
    if (!blob) throw new Error('This browser could not save the postcard.');
    return new Uint8Array(await blob.arrayBuffer());
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(this.width, this.height, false);
    this.rig.resize(this.width, this.height);
    this.snow.material.uniforms.uHeight!.value = this.renderer.domElement.height;
  }

  /** Lowers the resolution when frames are slow for a second, and carefully raises it again. */
  private adapt(ms: number): void {
    if (ms <= 0 || ms > 250) return;
    this.fps = mix(this.fps, 1000 / ms, 0.05);
    this.slowFor = ms > 20 ? this.slowFor + ms : Math.max(0, this.slowFor - ms * 0.5);
    this.fastFor = ms < 17.5 ? this.fastFor + ms : 0;
    if (this.slowFor > 1000 && this.ratio > 0.75) {
      this.ratio = Math.max(0.75, this.ratio - 0.125);
      this.slowFor = 0;
      this.fastFor = -20000;
      this.resize(this.width, this.height);
    } else if (this.fastFor > 8000 && this.ratio < this.maxRatio) {
      this.ratio = Math.min(this.maxRatio, this.ratio + 0.125);
      this.fastFor = -20000;
      this.resize(this.width, this.height);
    }
  }

  stats(): { fps: number; drawCalls: number; triangles: number; pixelRatio: number } {
    const r = this.renderer.info.render;
    return { fps: Math.round(this.fps), drawCalls: r.calls, triangles: r.triangles, pixelRatio: this.renderer.getPixelRatio() };
  }

  /** For the lab page and tests. */
  get debug(): { stage: InnStage | null; actors: ReadonlyMap<GuestId, Actor>; camera: CameraRig } {
    return { stage: this.stage, actors: this.actors, camera: this.rig };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    window.removeEventListener('pointermove', this.onPointer);
    this.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      (o.geometry as BufferGeometry).dispose();
      (o.material as ClayMaterial).dispose();
    });
    for (const a of this.list) a.rig.dispose();
    this.sprites.dispose();
    this.snow.geometry.dispose();
    this.snow.material.dispose();
    this.sky.dispose();
    this.shared.uNoise.value.dispose();
    this.key.dispose();
    this.scene.clear();
    this.renderer.dispose();
  }
}
