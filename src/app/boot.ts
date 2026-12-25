/** Browser side of the app: loading screen, DOM events and the animation frame loop. */
import '@fontsource-variable/fredoka/standard.css';
import '../ui/style.css';
import type { AudioView, GameSim, Health, SignalHub, WorldView } from '../shared/contracts.ts';
import { Ui } from '../ui/ui.ts';
import { App } from './app.ts';
import { createSaveStore } from './save.ts';
import { testSpeed } from './stepper.ts';

export interface Modules {
  createSignalHub(): SignalHub;
  createSim(): GameSim;
  createWorldView(canvas: HTMLCanvasElement): WorldView;
  createAudio(): AudioView;
}

const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const root = document.querySelector<HTMLElement>('#ui')!;
const loading = document.querySelector<HTMLElement>('#loading')!;

function download(bytes: Uint8Array, name: string): void {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'image/png' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** `npm run build:web` makes the copy for a plain web host. */
const ONLINE = import.meta.env.MODE === 'web';

async function readHealth(): Promise<Health | null> {
  if (ONLINE) return null;
  try {
    const res = await fetch('/api/health');
    return res.ok ? ((await res.json()) as Health) : null;
  } catch {
    return null;
  }
}

/** Loading problems happen before the UI exists, so they use the loading card itself. */
function failToOpen(error: unknown): void {
  console.error(error);
  const detail = error instanceof Error ? error.message : String(error);
  loading.hidden = false;
  loading.classList.add('failed');
  loading.querySelector('h1')!.textContent = 'The inn could not open';
  loading.querySelector('p')!.textContent = `Something did not load: ${detail}`;
  const reload = loading.querySelector('button')!;
  reload.hidden = false;
  reload.addEventListener('click', () => location.reload());
  reload.focus();
}

async function open(make: Modules): Promise<void> {
  const view = make.createWorldView(canvas);
  const bar = loading.querySelector<HTMLElement>('.thread')!;
  view.resize(window.innerWidth, window.innerHeight);
  await Promise.all([
    view.load((f) => bar.style.setProperty('--p', f.toFixed(2))),
    document.fonts.load('600 20px "Fredoka Variable"').catch(() => { /* fallback font is fine */ }),
  ]);

  const audio = make.createAudio();
  const ui = new Ui(root, (intent) => app.act(intent));
  const app: App = new App({
    hub: make.createSignalHub(), sim: make.createSim(), view, audio, ui,
    store: createSaveStore(() => window.localStorage, () => matchMedia('(prefers-reduced-motion: reduce)').matches),
    speed: testSpeed(location.hostname, location.search),
    now: () => performance.now(),
    seed: () => (Math.random() * 0xffffffff) >>> 0,
    download,
    reload: () => location.reload(),
    later: (ms, fn) => {
      const id = setTimeout(fn, ms);
      return () => clearTimeout(id);
    },
    every: (ms, fn) => {
      const id = setInterval(fn, ms);
      return () => clearInterval(id);
    },
    wall: () => Date.now(),
    // The way src/signals takes frames from the camera. Firefox and Safari do not offer it on the page.
    cameraSupported: !ONLINE && 'MediaStreamTrackProcessor' in globalThis,
    online: ONLINE,
  });
  app.start();
  void readHealth().then((health) => app.setHealth(health));
  loading.hidden = true;

  const unlock = (): void => void audio.unlock().catch(() => { /* silent inn */ });
  window.addEventListener('pointerdown', unlock, { once: true, capture: true });
  window.addEventListener('keydown', unlock, { once: true, capture: true });

  window.addEventListener('resize', () => view.resize(window.innerWidth, window.innerHeight));
  canvas.addEventListener('pointermove', (e) => {
    canvas.style.cursor = app.pointerMove(e.clientX, e.clientY) ? 'pointer' : '';
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 0) app.pointerDown(e.clientX, e.clientY);
  });
  // A slider has no use for Space, so that stays with the game.
  const isControl = (t: EventTarget | null): boolean => t instanceof Element && t.closest('button, input:not([type=range]), a') !== null;
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (app.key(e.code, true, e.repeat, isControl(e.target))) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    if (app.key(e.code, false, false, isControl(e.target))) e.preventDefault();
  });
  window.addEventListener('blur', () => app.act({ type: 'paw', input: { inhale: false, smile: false, eyesClosed: false, surprise: false } }));
  document.addEventListener('visibilitychange', () => app.setHidden(document.hidden));
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); app.gpuLost(true); });
  canvas.addEventListener('webglcontextrestored', () => app.gpuLost(false));

  let broken = false;
  const tick = (now: number): void => {
    if (broken) return;
    try {
      app.frame(now);
      requestAnimationFrame(tick);
    } catch (error) {
      broken = true;
      console.error(error);
      app.fatal('Something tripped in the hallway. Your guestbook is safe. Reloading usually fixes it.');
    }
  };
  requestAnimationFrame(tick);
}

export function boot(make: Modules): void {
  open(make).catch(failToOpen);
}
