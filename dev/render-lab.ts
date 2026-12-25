/** Development page for the 3D view: no simulation, no camera, no UI. Drives the view with hand-made snapshots. */
import { Mesh, MeshStandardMaterial, Object3D } from 'three';
import type { GameSnapshot, GuestId, GuestSnapshot, RoomId, ScreenId, SignalState } from '../src/shared/contracts.ts';
import { SPECS, type ModelName } from '../src/render/assetContract.ts';
import { createFileSource, type ModelSource } from '../src/render/assets.ts';
import { InnWorld } from '../src/render/world.ts';

const files = createFileSource('/');
const standIns: string[] = [];

/** Missing guests are replaced by a rescaled, tinted pip with the same node and morph names. Lab only. */
const source: ModelSource = async (name, progress) => {
  try {
    return await files(name, progress);
  } catch (cause) {
    if (!['tofu', 'olive', 'mochi'].includes(name)) throw cause;
    standIns.push(name);
    const scene = await files('pip', progress);
    const tint = { tofu: '#fff1d6', olive: '#c99a63', mochi: '#ff9d5c' }[name as 'tofu'];
    scene.traverse((o) => {
      if (o instanceof Mesh) {
        const m = (o.material as MeshStandardMaterial).clone();
        if (!/Glass|Catch|Thread/.test(m.name)) m.color.set(tint);
        o.material = m;
      }
    });
    const add = (parent: string, child: string): void => {
      const n = new Object3D();
      n.name = child;
      scene.getObjectByName(parent)!.add(n);
    };
    if (name === 'tofu') { add('EarL', 'EarTipL'); add('EarR', 'EarTipR'); }
    if (name === 'mochi') { add('Tail', 'Tail2'); add('Tail2', 'Tail3'); }
    if (name === 'olive') add('Head', 'Specs');
    const k = SPECS[name as ModelName].height! / 0.55;
    const wrap = new Object3D();
    scene.scale.setScalar(k);
    wrap.add(scene);
    return wrap;
  }
};

const canvas = document.getElementById('c') as HTMLCanvasElement;
const world = new InnWorld(canvas, source);
const signal: SignalState = {
  source: 'replay', tracking: 'ok', hint: null, breath: { ready: true, level: 0.5, phase: 'inhale' },
  smile: 0, surprise: 0, eyesClosed: false, talking: false, pulseBpm: 66,
};
const guest = (id: GuestId, room: RoomId | null, over: Partial<GuestSnapshot> = {}): GuestSnapshot => ({
  id, room, phase: 'awake', walk: 1, sleepiness: 0, uncurl: 1,
  mirror: { smile: 0, breath: 0.4, eyesClosed: 0, surprise: 0 }, giggling: false, gag: null, copy: null, ...over,
});
const full = (over: Partial<GuestSnapshot> = {}): GuestSnapshot[] => [
  guest('bramble', 'hearth', over), guest('pip', 'quilt', over), guest('tofu', 'pantry', over),
  guest('olive', 'attic', over), guest('mochi', 'moon', over),
];
const snap = (guests: GuestSnapshot[], over: Partial<GameSnapshot> = {}): GameSnapshot => ({
  night: 3, timeS: 0, frozen: false, guests, attending: null, roomOf: {}, allAsleep: false, lightsOut: null, result: null, ...over,
});

let current: GameSnapshot | null = null;
let running = true;
let last = performance.now();
function loop(now: number): void {
  requestAnimationFrame(loop);
  const dt = (now - last) / 1000;
  last = now;
  if (running) world.render(current, signal, dt);
}

const lab = {
  world, signal, guest, full, snap, standIns, ready: false, error: '',
  set(screen: ScreenId, s: GameSnapshot | null): void { world.setScreen(screen); current = s; },
  get current(): GameSnapshot | null { return current; },
  pause(on: boolean): void { running = !on; },
  /** Advance without waiting for real time. `each` may edit the snapshot at every step. */
  run(seconds: number, each?: (t: number) => void): void {
    for (let t = 0; t < seconds; t += 1 / 30) { each?.(t); world.render(current, signal, 1 / 30); }
  },
};
declare global { interface Window { lab: typeof lab } }
window.lab = lab;
window.addEventListener('resize', () => world.resize(innerWidth, innerHeight));
world.load(() => undefined).then(() => { lab.ready = true; requestAnimationFrame(loop); }, (e: unknown) => {
  lab.error = String(e);
  document.getElementById('s')!.textContent = lab.error;
});
