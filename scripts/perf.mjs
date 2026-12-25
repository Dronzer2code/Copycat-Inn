// Measures the 3D view in the installed Edge on the real GPU: fps, frame times, draw calls, triangles, memory.
// Usage: node scripts/perf.mjs [--seconds 8] [--size 1920x1080] [--url http://127.0.0.1:5231/dev/render-lab.html]
// Without --url it starts its own Vite server for dev/render-lab.html and stops it again.
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const seconds = Number(arg('seconds', '8'));
const [width, height] = arg('size', '1920x1080').split('x').map(Number);
let url = arg('url', '');
let server = null;
if (!url) {
  const { createServer } = await import('vite');
  server = await createServer({
    root: fileURLToPath(new URL('..', import.meta.url)), configFile: false, logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, hmr: false },
    cacheDir: fileURLToPath(new URL('../node_modules/.vite-perf', import.meta.url)),
    optimizeDeps: { include: ['three', 'three/examples/jsm/loaders/GLTFLoader.js'] },
  });
  await server.listen();
  url = `http://127.0.0.1:${server.httpServer.address().port}/dev/render-lab.html`;
}

const SOFTWARE = /swiftshader|llvmpipe|basic render|software/i;
async function open(headless) {
  const browser = await chromium.launch({
    channel: 'msedge', headless,
    args: ['--ignore-gpu-blocklist', '--enable-precise-memory-info', '--force_high_performance_gpu', '--js-flags=--expose-gc'],
  });
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(url, { timeout: 45000 });
  await page.waitForFunction(() => window.lab?.ready || window.lab?.error, null, { timeout: 45000 });
  const error = await page.evaluate(() => window.lab.error);
  if (error) { await browser.close(); throw new Error(error); }
  const renderer = await page.evaluate(() => {
    const gl = document.getElementById('c').getContext('webgl2');
    const e = gl.getExtension('WEBGL_debug_renderer_info');
    return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
  return { browser, page, renderer };
}

let failed = false;
try {
  let session = await open(true);
  let mode = 'headless';
  if (SOFTWARE.test(session.renderer)) {
    await session.browser.close();
    session = await open(false);
    mode = 'headed';
  }
  const { browser, page, renderer } = session;
  console.log(`renderer  ${renderer} (${mode}, ${width}x${height})`);
  if (SOFTWARE.test(renderer)) console.log('WARNING: this is software rendering, the numbers say nothing about the real GPU.');
  for (const scene of ['wide', 'close-up']) {
    const r = await page.evaluate(async ({ scene, seconds }) => {
      lab.pause(true);
      const guests = lab.full();
      lab.world.setScreen('night');
      lab.set('night', lab.snap(guests, { attending: scene === 'wide' ? null : 'bramble' }));
      // Let the camera arrive in real time; flooding the GPU queue here would distort the first frames.
      await new Promise((done) => { let last = performance.now(); const t0 = last; const go = (now) => { lab.world.render(lab.current, lab.signal, (now - last) / 1000); last = now; if (now - t0 < 4000) requestAnimationFrame(go); else done(); }; requestAnimationFrame(go); });
      // Pure GPU cost per frame: draw a batch, then wait for the last pixel.
      const gl = document.getElementById('c').getContext('webgl2');
      const pixel = new Uint8Array(4);
      const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      wait();
      const g0 = performance.now();
      for (let i = 0; i < 20; i++) lab.world.render(lab.current, lab.signal, 0);
      wait();
      const gpuMs = +((performance.now() - g0) / 20).toFixed(2);
      globalThis.gc?.();
      const heap0 = performance.memory?.usedJSHeapSize ?? 0;
      const times = [];
      const cpu = [];
      await new Promise((done) => {
        let last = performance.now();
        const start = last;
        const tick = (now) => {
          times.push(now - last);
          last = now;
          const t = (now - start) / 1000;
          for (const g of guests) { g.mirror.breath = 0.5 + 0.5 * Math.sin(t * 1.4); g.mirror.smile = Math.sin(t) > 0 ? 1 : 0; }
          const a = performance.now();
          lab.world.render(lab.current, lab.signal, times.at(-1) / 1000);
          cpu.push(performance.now() - a);
          if (t < seconds) requestAnimationFrame(tick); else done();
        };
        requestAnimationFrame(tick);
      });
      const heap1 = performance.memory?.usedJSHeapSize ?? 0;
      const sort = (l) => l.slice(1).sort((x, y) => x - y);
      const f = sort(times), c = sort(cpu);
      const at = (l, q) => +l[Math.min(l.length - 1, Math.floor(l.length * q))].toFixed(2);
      return {
        frameMs: { p50: at(f, 0.5), p95: at(f, 0.95), p99: at(f, 0.99), max: at(f, 1) },
        cpuMs: { p50: at(c, 0.5), p95: at(c, 0.95) },
        heapMB: +(heap1 / 1048576).toFixed(1), heapGrowthKBps: +((heap1 - heap0) / 1024 / seconds).toFixed(1),
        gpuMs, ...lab.world.stats(), fpsReported: lab.world.stats().fps, fps: +(1000 / (f.reduce((s, x) => s + x, 0) / f.length)).toFixed(1),
      };
    }, { scene, seconds });
    console.log(`${scene.padEnd(9)} ${JSON.stringify(r)}`);
    if (r.drawCalls > 120 || r.triangles > 130000) { failed = true; console.log('FAIL: over the budget of 120 draw calls or 130k triangles'); }
  }
  await browser.close();
} finally {
  await server?.close();
}
process.exit(failed ? 1 : 0);
