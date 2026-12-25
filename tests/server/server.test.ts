import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fork, type ChildProcess } from 'node:child_process';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createApp, type App } from '../../server/app.ts';
import { SessionClock } from '../../server/clock.ts';
import { supervise } from '../../server/supervise.ts';
import { readKey, redact } from '../../server/key.ts';
import type { DecodedMetrics } from '../../server/decode.ts';
import { TIMINGS, type SdkLike, type SessionTimings } from '../../server/session.ts';
import type { CheckReport } from '../../src/signals/check/report.ts';
import type { ServerMessage } from '../../src/signals/worker-protocol.ts';
import { writeHeader } from '../../src/signals/frame-format.ts';

const KEY = 'test-key-0123456789-abcdefghij';

class FakeSdk implements SdkLike {
  static all: FakeSdk[] = [];
  handlers = new Map<string, (...args: never[]) => void>();
  frames: { bytes: number; w: number; h: number; stride: number; format: number; ts: number }[] = [];
  stopped = 0;
  destroyed = 0;
  startError: Error | null = null;
  stopDelay = 0;
  constructor() { FakeSdk.all.push(this); }
  on(event: string, cb: (...args: never[]) => void) { this.handlers.set(event, cb); }
  emit(event: string, ...args: unknown[]) { (this.handlers.get(event) as ((...a: unknown[]) => void) | undefined)?.(...args); }
  useCustomInput() { /* nothing */ }
  start() { if (this.startError) throw this.startError; this.emit('processingStatus', 3); }
  sendFrame(buf: Uint8Array, w: number, h: number, stride: number, format: number, ts: number) {
    this.frames.push({ bytes: buf.byteLength, w, h, stride, format, ts });
    return true;
  }
  stopAsync() { this.stopped++; return new Promise<void>((r) => { setTimeout(r, this.stopDelay); }); }
  destroy() { this.destroyed++; return Promise.resolve(); }
}

let root: string;
let app: App;
let port: number;
let logs: string[];
let next: (sdk: FakeSdk) => void;
let loadError: Error | null;

async function boot(key: string | null = KEY, timings: Partial<SessionTimings> = {}) {
  logs = [];
  app = createApp({
    key, distDir: join(root, 'dist'), checkDir: join(root, 'qa'), sdkVersion: '3.5.0', timings, log: (l) => logs.push(l),
    load: async () => {
      if (loadError) throw loadError;
      return {
        create: () => { const sdk = new FakeSdk(); next(sdk); return sdk; },
        decode: (buf) => JSON.parse(Buffer.from(buf).toString()) as DecodedMetrics,
      };
    },
  });
  port = await app.listen(0);
}

beforeEach(async () => {
  FakeSdk.all = [];
  next = () => undefined;
  loadError = null;
  root = mkdtempSync(join(tmpdir(), 'inn-'));
  mkdirSync(join(root, 'dist/assets'), { recursive: true });
  writeFileSync(join(root, 'dist/index.html'), '<!doctype html><title>Inn</title>');
  writeFileSync(join(root, 'dist/assets/pip.glb'), 'glTF');
  writeFileSync(join(root, 'dist/.hidden.txt'), KEY);
  writeFileSync(join(root, '.env.txt'), `PRESAGE_KEY=${KEY}`);
  await boot();
});
afterEach(async () => {
  await app.close();
  rmSync(root, { recursive: true, force: true });
});

/** Sends the path exactly as written; fetch() would tidy it first. */
function get(path: string, headers: Record<string, string> = {}, method = 'GET') {
  return new Promise<{ status: number; body: string; headers: Record<string, unknown> }>((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method, headers }, (res) => {
      let body = '';
      res.on('data', (d) => { body += String(d); });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, body, headers: res.headers }));
    });
    req.on('error', reject);
    req.end();
  });
}

class Client {
  messages: ServerMessage[] = [];
  readonly ws: WebSocket;
  constructor(ws: WebSocket) {
    this.ws = ws;
    ws.on('message', (d) => this.messages.push(JSON.parse(String(d)) as ServerMessage));
  }
  static open(origin: string | null = `http://127.0.0.1:${port}`, path = '/signals', headers: Record<string, string> = {}): Promise<Client> {
    const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`, { ...(origin ? { origin } : {}), headers });
    const client = new Client(ws);
    return new Promise((resolve, reject) => { ws.on('open', () => resolve(client)); ws.on('error', reject); });
  }
  send(type: 'start' | 'stop') { this.ws.send(JSON.stringify({ type })); }
  frame(captureUs: number, w = 32, h = 16) {
    const buf = new ArrayBuffer(16 + w * h * 1.5);
    writeHeader(buf, { format: 4, width: w, height: h, stride: w, captureUs });
    this.ws.send(buf);
  }
  async until(test: (m: ServerMessage) => boolean): Promise<ServerMessage> {
    for (let i = 0; i < 300; i++) {
      const found = this.messages.find(test);
      if (found) return found;
      await wait(10);
    }
    throw new Error(`not received; got ${JSON.stringify(this.messages)}`);
  }
}
const wait = (ms: number) => new Promise((r) => { setTimeout(r, ms); });
const isStatus = (status: string) => (m: ServerMessage) => m.type === 'status' && m.status === status;

describe('page and API', () => {
  it('serves the page with types and security headers', async () => {
    const page = await get('/?paw=1');
    expect(page).toMatchObject({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'x-content-type-options': 'nosniff' } });
    const csp = String(page.headers['content-security-policy']);
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).toContain(`ws://127.0.0.1:${port}`);
    expect(csp).not.toContain("'unsafe-eval'");
    expect(await get('/assets/pip.glb')).toMatchObject({ status: 200, headers: { 'content-type': 'model/gltf-binary' } });
    expect((await get('/', {}, 'POST')).status).toBe(405);
  });

  it('refuses paths outside dist, hidden files and foreign hosts', async () => {
    const paths = [
      '/../.env.txt', '/%2e%2e/.env.txt', '/..%2f.env.txt', '/..%5c.env.txt', '/assets/../../.env.txt', '/assets/%2e%2e%2f%2e%2e%2f.env.txt',
      '//../.env.txt', '/.env.txt', '/.hidden.txt', '/C:/Windows/win.ini', '/%00', '/%', '/assets', '/assets/', '/index.html::$DATA', '/index.html.',
    ];
    for (const path of paths) {
      const res = await get(path);
      expect([path, res.status]).toEqual([path, 404]);
      expect(res.body).not.toContain(KEY);
    }
    expect((await get('/api/health', { Host: `evil.example:${port}` })).status).toBe(403);
    expect((await get('/', { Host: '127.0.0.1:1' })).status).toBe(403);
  });

  it('reports health without the key', async () => {
    const res = await get('/api/health');
    expect(JSON.parse(res.body)).toEqual({ ok: true, hasKey: true, sdkVersion: '3.5.0' });
  });

  it('refuses sockets from other origins, hosts and paths', async () => {
    await expect(Client.open('http://evil.example')).rejects.toThrow('403');
    await expect(Client.open(null)).rejects.toThrow('403');
    await expect(Client.open(`http://127.0.0.1:${port + 1}`)).rejects.toThrow('403');
    await expect(Client.open(undefined, '/signals', { Host: 'evil.example' })).rejects.toThrow('403');
    await expect(Client.open(undefined, '/other')).rejects.toThrow('404');
  });
});

describe('session', () => {
  it('starts, passes frames on, decodes metrics onto the browser clock and stops cleanly', async () => {
    const c = await Client.open();
    c.send('start');
    await c.until(isStatus('running'));
    const sdk = FakeSdk.all[0]!;
    for (const us of [5_000_000, 5_033_000.7, 5_033_000, 5_010_000, 5_066_000]) c.frame(us);
    c.ws.send(Buffer.from('not a frame'));
    await wait(80);
    expect(sdk.frames.map((f) => f.ts - sdk.frames[0]!.ts)).toEqual([0, 33_000, 66_000]);
    expect(sdk.frames[0]).toMatchObject({ bytes: 768, w: 32, h: 16, stride: 32, format: 4 });
    expect(Math.abs(sdk.frames[0]!.ts / 1000 - Date.now())).toBeLessThan(2000);

    const ts = sdk.frames[1]!.ts;
    const metrics: DecodedMetrics = {
      breathing: { upperTrace: [{ value: 0.4, timestamp: ts }, { value: 9, timestamp: ts - 60_000_000 }] },
      face: { expression: [{ timestamp: ts, stable: true, scores: [{ type: 5, confidence: 80 }] }], landmarks: [{ timestamp: ts, value: [] }] },
    };
    sdk.emit('metrics', Buffer.from(JSON.stringify(metrics)), ts);
    sdk.emit('metrics', Buffer.from('{}'), ts);
    sdk.emit('validationStatus', 1, ts, `No face ${KEY}`);
    sdk.emit('validationStatus', 1, ts, 'No face');
    const message = await c.until((m) => m.type === 'packet');
    expect(message).toMatchObject({
      packet: { chest: [{ tMs: 5033, value: 0.4, stable: false }], happy: [{ tMs: 5033, value: 80, stable: true }], surprise: [], eyeOpen: [], pulse: [] },
    });
    await c.until((m) => m.type === 'validation');
    expect(c.messages.filter((m) => m.type === 'packet')).toHaveLength(1);
    expect(c.messages.filter((m) => m.type === 'validation')).toHaveLength(1);

    c.send('stop');
    await c.until(isStatus('off'));
    expect([sdk.stopped, sdk.destroyed]).toEqual([1, 1]);
    expect(JSON.stringify(c.messages)).not.toContain(KEY);
    c.ws.close();
  });

  it('refuses a second tab, then hands over once the first closes', async () => {
    const a = await Client.open();
    a.send('start');
    await a.until(isStatus('running'));
    FakeSdk.all[0]!.stopDelay = 60;
    const b = await Client.open();
    b.send('start');
    expect(await b.until((m) => m.type === 'failure')).toEqual({ type: 'failure', reason: 'camera-busy', retryable: true });
    b.send('stop');
    a.ws.close();
    await wait(30);
    b.send('start');
    await b.until(isStatus('running'));
    expect(FakeSdk.all).toHaveLength(2);
    // The old native session was fully gone before the new one was made.
    expect(FakeSdk.all[0]!.destroyed).toBe(1);
    b.ws.close();
  });

  it('maps errors, removes the key from logs and tears down', async () => {
    const cases = [[2, 'auth'], [4, 'credits'], [5, 'network'], [6, 'network'], [13, 'metric-not-authorized'], [14, 'low-fps'], [8, 'unknown']] as const;
    for (const [code, reason] of cases) {
      const c = await Client.open();
      c.send('start');
      await c.until(isStatus('running'));
      const sdk = FakeSdk.all.at(-1)!;
      sdk.emit('error', 10, 'one bad frame', true);
      sdk.emit('error', code, `rejected key ${KEY}`, code === 5);
      expect(await c.until((m) => m.type === 'failure')).toEqual({ type: 'failure', reason, retryable: code === 5 });
      await c.until(isStatus('off'));
      expect(sdk.destroyed).toBe(1);
      expect(JSON.stringify(c.messages)).not.toContain(KEY);
      c.ws.close();
    }
    expect(logs.join('\n')).toContain('[redacted]');
    expect(logs.join('\n')).not.toContain(KEY);
  });

  it('reports a start that throws', async () => {
    next = (sdk) => { sdk.startError = Object.assign(new Error(`bad ${KEY}`), { code: 2, retryable: false }); };
    const c = await Client.open();
    c.send('start');
    expect(await c.until((m) => m.type === 'failure')).toEqual({ type: 'failure', reason: 'auth', retryable: false });
    await c.until(isStatus('off'));
    expect(FakeSdk.all[0]!.destroyed).toBe(1);
    expect(logs.join()).not.toContain(KEY);
    c.ws.close();
  });

  it('says when the native SDK cannot load here, without a retry', async () => {
    loadError = new Error(`dlopen: GLIBC_2.35 not found ${KEY}`);
    const c = await Client.open();
    c.send('start');
    expect(await c.until((m) => m.type === 'failure')).toEqual({ type: 'failure', reason: 'unsupported', retryable: false });
    await c.until(isStatus('off'));
    expect(logs.join()).toContain('GLIBC_2.35');
    expect(logs.join()).not.toContain(KEY);
    expect((await get('/')).status).toBe(200);
    c.ws.close();
  });

  it('ends an idle session, and never waits forever for a stuck SDK', async () => {
    await app.close();
    await boot(KEY, { ...TIMINGS, idleMs: 200, teardownMs: 100 });
    next = (sdk) => { sdk.stopDelay = 1500; };
    const c = await Client.open();
    c.send('start');
    await c.until(isStatus('running'));
    expect(await c.until((m) => m.type === 'failure')).toMatchObject({ reason: 'low-fps' });
    await c.until(isStatus('off'));
    c.messages = [];
    c.send('start');
    expect(await c.until((m) => m.type === 'failure')).toMatchObject({ reason: 'unknown', retryable: true });
    expect(FakeSdk.all).toHaveLength(1);
    const before = performance.now();
    await app.close();
    expect(performance.now() - before).toBeLessThan(1000);
    await boot();
  });

  it('says so when there is no key', async () => {
    await app.close();
    await boot(null);
    expect(JSON.parse((await get('/api/health')).body)).toMatchObject({ hasKey: false });
    const c = await Client.open();
    c.send('start');
    expect(await c.until((m) => m.type === 'failure')).toEqual({ type: 'failure', reason: 'no-key', retryable: false });
    expect(FakeSdk.all).toHaveLength(0);
    c.ws.close();
  });
});

describe('signal check', () => {
  const report: CheckReport = {
    version: 1, finished: true, camera: { fps: 29.97, width: 1280, height: 720 }, delayMs: 84, validation: [{ code: 0, seconds: 80.04 }], pulse: 'present',
    rest: { pass: true }, smile: { pass: true, reactionMs: 900, heldMs: 4000 }, blinks: { pass: true, asked: 5, counted: 5 },
    eyesClosed: { pass: true, heldMs: 3000, reopened: true },
    breath: { pass: true, asked: 6, counted: 6, readyAfterS: 12.2, polarity: -1, rising: 0, falling: 6, unclear: 0 },
    straightFace: { pass: true, smilingShare: 0, talkingShare: 0.01 },
  };
  const post = (body: string, headers: Record<string, string> = {}) => fetch(`http://127.0.0.1:${port}/api/check`, {
    method: 'POST', body, headers: { 'Content-Type': 'application/json', Origin: `http://127.0.0.1:${port}`, ...headers },
  });
  const saved = () => (existsSync(join(root, 'qa')) ? readdirSync(join(root, 'qa')) : []);

  it('serves the page at /?check=signals', async () => {
    writeFileSync(join(root, 'dist/check.html'), 'CHECK');
    expect((await get('/?check=signals')).body).toBe('CHECK');
    expect((await get('/?check=other')).body).toContain('Inn');
  });

  it('saves results, and only the known fields', async () => {
    const res = await post(JSON.stringify({ ...report, apiKey: KEY, pulseBpm: 70, camera: { ...report.camera, label: 'My webcam' }, landmarks: [1, 2] }));
    expect(res.status).toBe(201);
    const { file } = await res.json() as { file: string };
    expect(file).toMatch(/^qa\/signals-check-\d{17}\.json$/);
    const { savedAt, sdkVersion, ...rest } = JSON.parse(readFileSync(join(root, file), 'utf8')) as Record<string, unknown>;
    expect(savedAt).toBeTruthy();
    expect(sdkVersion).toBe('3.5.0');
    expect(rest).toEqual({ ...report, camera: { fps: 30, width: 1280, height: 720 }, validation: [{ code: 0, seconds: 80 }] });
  });

  it('refuses other sites, other types, wrong shapes and large bodies', async () => {
    expect((await post(JSON.stringify(report), { Origin: 'http://evil.example' })).status).toBe(403);
    expect((await get('/api/check', { 'Content-Type': 'application/json' }, 'POST')).status).toBe(403);
    expect((await post(JSON.stringify(report), { 'Content-Type': 'text/plain' })).status).toBe(415);
    for (const bad of ['', '[]', 'null', '{"version":1}', JSON.stringify({ ...report, delayMs: 'soon' }), JSON.stringify({ ...report, breath: { ...report.breath, polarity: 2 } })]) {
      expect([bad.slice(0, 20), (await post(bad)).status]).toEqual([bad.slice(0, 20), 400]);
    }
    expect((await post(JSON.stringify({ ...report, extra: 'x'.repeat(20_000) }))).status).toBe(413);
    expect((await get('/api/check')).status).toBe(404);
    expect(saved()).toEqual([]);
  });
});

describe('key', () => {
  it('looks in the environment, .env, then .env.txt', () => {
    expect(readKey(root, {})).toBe(KEY);
    writeFileSync(join(root, '.env'), '\uFEFF# note\r\nOTHER=1\r\nexport PRESAGE_API_KEY="from-env-file"\r\n');
    expect(readKey(root, {})).toBe('from-env-file');
    expect(readKey(root, { PRESAGE_API_KEY: 'from-env' })).toBe('from-env');
    expect(readKey(join(root, 'dist'), {})).toBeNull();
  });
  it('redacts the key and anything that looks like one', () => {
    const text = redact(`key=${KEY} b64=${Buffer.from(KEY).toString('base64')} other=${'x'.repeat(40)}`, KEY);
    expect(text).toBe('key=[redacted] b64=[redacted] [redacted]');
  });
});

describe('clock', () => {
  it('returns SDK times to the browser clock and rejects strangers', () => {
    const clock = new SessionClock();
    expect(clock.toBrowserMs(5)).toBeNull();
    const a = clock.toSdk(2_000_000, 1_800_000_000_000)!;
    expect(a).toBe(1_800_000_000_000_000);
    expect(clock.toSdk(1_999_999)).toBeNull();
    clock.toSdk(2_500_000);
    expect(clock.toBrowserMs(a + 250_000)).toBe(2250);
    expect(clock.toBrowserMs(a + 9_000_000)).toBeNull();
    expect(clock.toBrowserMs(2_100_000)).toBeNull();
  });

  it('hides long pauses from the SDK and still maps both sides back', () => {
    const clock = new SessionClock();
    const a = clock.toSdk(1_000_000, 1000)!;
    expect(clock.toSdk(2_400_000)! - a).toBe(1_400_000);
    const b = clock.toSdk(30_000_000)!;
    expect(b - a).toBe(1_500_000);
    expect(clock.toSdk(30_033_000)! - b).toBe(33_000);
    expect(clock.toBrowserMs(b + 10_000)).toBe(30_010);
    expect(clock.toBrowserMs(a + 1_400_000)).toBe(2400);
  });
});

describe('native crashes', () => {
  it('never shows one SDK instance two picture sizes', async () => {
    const c = await Client.open();
    c.send('start');
    await c.until(isStatus('running'));
    let t = 1_000_000;
    const push = async (w: number, h: number, n: number) => { for (let i = 0; i < n; i++) { c.frame(t += 33_000, w, h); await wait(5); } };
    await push(64, 32, 5);
    await push(48, 24, 20);
    await push(32, 16, 20);
    await wait(50);
    expect(FakeSdk.all).toHaveLength(3);
    for (const sdk of FakeSdk.all) {
      expect(sdk.frames.length).toBeGreaterThan(0);
      expect(new Set(sdk.frames.map((f) => `${f.w}x${f.h}`)).size).toBe(1);
    }
    // The replaced ones are fully closed, the last one is still measuring, and the player saw no failure.
    expect(FakeSdk.all.map((s) => s.destroyed)).toEqual([1, 1, 0]);
    expect(c.messages.filter((m) => m.type === 'failure')).toEqual([]);
    c.ws.close();
  });

  it('brings the server back after a crash, and stops for good when asked', async () => {
    const file = join(root, 'child.mjs');
    writeFileSync(file, `process.send('ready'); process.on('message', (m) => { if (m === 'shutdown') process.exit(0); if (m === 'crash') process.abort(); });`);
    const children: ChildProcess[] = [];
    let ready = 0;
    let exits: number[] = [];
    const s = supervise(() => { const child = fork(file, [], { stdio: 'ignore' }); children.push(child); return child; },
      { onReady: () => { ready++; }, log: () => undefined, exit: (code) => { exits = [...exits, code]; } });
    const until = async (test: () => boolean) => { for (let i = 0; i < 400 && !test(); i++) await wait(10); expect(test()).toBe(true); };
    await until(() => ready === 1);
    children[0]!.send('crash');
    await until(() => children.length === 2);
    await wait(300);
    expect(exits).toEqual([]);
    s.stop();
    await until(() => exits.length === 1);
    expect(exits).toEqual([0]);
    expect(ready).toBe(1);
  });

  it('replaces a server that is frozen inside a native call', async () => {
    const file = join(root, 'frozen.mjs');
    writeFileSync(file, `process.send('ready'); setInterval(() => process.send('alive'), 50); process.on('message', (m) => { if (m === 'shutdown') process.exit(0); if (m === 'freeze') Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0); });`);
    const children: ChildProcess[] = [];
    const exits: number[] = [];
    const s = supervise(() => { const child = fork(file, [], { stdio: 'ignore' }); children.push(child); return child; },
      { silenceMs: 600, log: () => undefined, exit: (code) => { exits.push(code); } });
    const until = async (test: () => boolean) => { for (let i = 0; i < 400 && !test(); i++) await wait(10); expect(test()).toBe(true); };
    await until(() => children.length === 1);
    await wait(1500);
    expect(children).toHaveLength(1);
    children[0]!.send('freeze');
    await until(() => children.length === 2);
    await wait(300);
    s.stop();
    await until(() => exits.length === 1);
    expect(exits).toEqual([0]);
  });
});
