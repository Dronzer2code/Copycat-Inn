import { afterEach, describe, expect, it, vi } from 'vitest';
import { FRAME_HEADER_BYTES, type CameraMessage, type RawSignalPacket, type SignalEvent } from '../../src/shared/contracts.ts';
import type { CameraEvents } from '../../src/signals/camera.ts';
import { CaptureClock } from '../../src/signals/capture-clock.ts';
import { readHeader, writeHeader } from '../../src/signals/frame-format.ts';
import { createSignalHub, SignalError, type Recording } from '../../src/signals/index.ts';
import { frameSize, halveNv12, interleaveUv, outputSize, rgbaToNv12 } from '../../src/signals/nv12.ts';
import type { FromWorker } from '../../src/signals/worker-protocol.ts';
import { emptyPacket, one, packet } from './synthetic.ts';

const FRAME = 1000 / 60;

function cameraHub() {
  let now = 1000;
  let events!: CameraEvents;
  let closed = 0;
  const hub = createSignalHub({
    now: () => now,
    keys: null,
    openCamera: async (e) => { events = e; return { stream: {} as MediaStream, close: () => { closed++; } }; },
  });
  const send = (m: CameraMessage) => events.message(m);
  /** Runs at 60 fps, with one good packet per 30 fps video frame while `face` is true. */
  const play = (ms: number, options: { face?: boolean; happy?: number } = {}) => {
    const { face = true, happy = 3 } = options;
    for (let i = 0; i < ms / FRAME; i++) {
      now += FRAME;
      if (face && i % 2 === 0) {
        send(packet(now, {
          chest: one(now - 60, -Math.cos((2 * Math.PI * now) / 4500)), happy: one(now - 60, happy), eyeOpen: one(now - 60, 0.3),
        }));
      }
      hub.update(now);
    }
  };
  const start = async () => {
    const promise = hub.useCamera();
    await Promise.resolve();
    events.picture();
    send({ type: 'status', status: 'running' });
    await promise;
  };
  return { hub, send, play, start, picture: () => events.picture(), fail: (e: SignalError) => events.failed(e), closed: () => closed, at: () => now };
}

describe('camera lifecycle', () => {
  it('goes starting, warming, ok, lost and back', async () => {
    const c = cameraHub();
    const promise = c.hub.useCamera();
    await Promise.resolve();
    c.hub.update(1000);
    expect(c.hub.state).toMatchObject({ source: 'camera', tracking: 'starting', pulseBpm: null });
    c.send({ type: 'status', status: 'running' });
    let resolved = false;
    void promise.then(() => { resolved = true; });
    await new Promise((r) => { setTimeout(r, 5); });
    // The backend being ready is not enough: some cameras open and then die without a single frame.
    expect(resolved).toBe(false);
    c.picture();
    await promise;
    c.play(100);
    expect(c.hub.state.tracking).toBe('warming');
    expect(c.hub.state.breath.ready).toBe(false);
    c.play(14_000);
    expect(c.hub.state.tracking).toBe('ok');
    expect(c.hub.state.breath.ready).toBe(true);
    c.play(1400, { face: false });
    expect(c.hub.state.tracking).toBe('ok');
    c.play(200, { face: false });
    expect(c.hub.state).toMatchObject({ tracking: 'lost', eyesClosed: false, smile: 0, breath: { ready: false, phase: 'none' } });
    expect(c.hub.state.hint).toBeTruthy();
    c.play(1500);
    expect(c.hub.state).toMatchObject({ tracking: 'ok', hint: null, breath: { ready: true } });
  });

  it('an empty packet is not a sign of life', async () => {
    const c = cameraHub();
    await c.start();
    c.play(14_000);
    for (let i = 0; i < 20; i++) { c.send({ type: 'packet', packet: emptyPacket() }); c.play(100, { face: false }); }
    expect(c.hub.state.tracking).toBe('lost');
  });

  it('starts play without breath after the warm-up limit, and says why', async () => {
    const c = cameraHub();
    await c.start();
    for (let i = 0; i < 800; i++) { c.play(FRAME, { face: false }); c.send(packet(c.at(), { happy: one(c.at(), 3) })); }
    expect(c.hub.state.tracking).toBe('ok');
    expect(c.hub.state.breath).toEqual({ ready: false, level: 0, phase: 'none' });
    expect(c.hub.state.hint).toMatch(/shoulders/);
  });

  it('shows a hint only when it lasts', async () => {
    const c = cameraHub();
    await c.start();
    c.play(14_000);
    c.send({ type: 'validation', code: 5, hint: '' });
    c.play(300);
    expect(c.hub.state.hint).toBeNull();
    c.play(500);
    expect(c.hub.state.hint).toMatch(/lamp/);
    c.send({ type: 'validation', code: 0, hint: '' });
    c.play(20);
    expect(c.hub.state.hint).toBeNull();
  });

  it('shows a pulse only from stable readings, and forgets old ones', async () => {
    const c = cameraHub();
    await c.start();
    c.send(packet(c.at(), { pulse: [{ tMs: c.at(), value: 71, stable: false }] }));
    c.play(20);
    expect(c.hub.state.pulseBpm).toBeNull();
    c.send(packet(c.at(), { pulse: one(c.at(), 68) }));
    c.play(20);
    expect(c.hub.state.pulseBpm).toBe(68);
    c.play(11_000);
    expect(c.hub.state.pulseBpm).toBeNull();
  });

  it('learns the neutral face, and rejects when nobody is there', async () => {
    const c = cameraHub();
    await c.start();
    c.play(500);
    let done = false;
    const captured = c.hub.captureNeutral(2000).then(() => { done = true; });
    c.play(1900, { happy: 30 });
    await Promise.resolve();
    expect(done).toBe(false);
    c.play(200, { happy: 30 });
    await captured;
    c.play(500, { happy: 33 });
    expect(c.hub.state.smile).toBe(0);
    const empty = c.hub.captureNeutral(1000);
    c.play(5000, { face: false });
    await expect(empty).rejects.toThrow('no-face');
  });

  it('reports why it died and releases the camera', async () => {
    const c = cameraHub();
    await c.start();
    expect(c.hub.stream).not.toBeNull();
    c.fail(new SignalError('credits', false));
    expect(c.hub).toMatchObject({ failure: 'credits', stream: null, state: { source: 'camera', tracking: 'off' } });
    expect(c.closed()).toBe(1);
    c.hub.usePaw();
    expect(c.hub.failure).toBeNull();
  });

  it('rejects a start that fails or is overtaken', async () => {
    const c = cameraHub();
    const failing = c.hub.useCamera();
    await Promise.resolve();
    c.fail(new SignalError('auth', false));
    await expect(failing).rejects.toMatchObject({ reason: 'auth' });
    const overtaken = c.hub.useCamera();
    c.hub.usePaw();
    await expect(overtaken).rejects.toBeInstanceOf(SignalError);
    expect(c.hub.state).toMatchObject({ source: 'paw', tracking: 'ok' });
    expect(c.hub.stream).toBeNull();
  });
});

describe('a camera that dies', () => {
  /** Stands in for the browser: a track whose life the test controls, and a worker the test speaks for. */
  function browser() {
    const track = Object.assign(new EventTarget(), {
      readyState: 'live', stop() { this.readyState = 'ended'; }, getCapabilities: () => ({}), applyConstraints: () => Promise.resolve(),
    });
    const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
    const workers: { onmessage?: (e: { data: FromWorker }) => void }[] = [];
    let media: () => Promise<unknown> = () => Promise.resolve(stream);
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => media() } });
    vi.stubGlobal('location', { href: 'http://127.0.0.1:4173/' });
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ ok: true, hasKey: true }) }));
    vi.stubGlobal('MediaStreamTrackProcessor', class { readable = {}; });
    vi.stubGlobal('Worker', class { constructor() { workers.push(this as (typeof workers)[number]); } postMessage() { /* not needed */ } terminate() { /* not needed */ } });
    const say = (data: FromWorker) => workers.at(-1)!.onmessage!({ data });
    const start = async () => {
      const hub = createSignalHub({ keys: null });
      const before = workers.length;
      const result = hub.useCamera().then(() => 'running', (e: SignalError) => e.reason);
      for (let i = 0; i < 20 && workers.length === before; i++) await new Promise((r) => { setTimeout(r, 1); });
      return { hub, result };
    };
    const running = () => say({ type: 'server', message: { type: 'status', status: 'running' } });
    return { track, start, say, running, refuse: (name: string) => { media = () => Promise.reject(new DOMException('x', name)); } };
  }
  afterEach(() => vi.unstubAllGlobals());

  it('tells "never sent a picture" from "unplugged" and "none there"', async () => {
    const b = browser();
    // What Edge does when its capture process crashes: the track opens, the backend starts, then the track just ends.
    const silent = await b.start();
    b.running();
    b.track.dispatchEvent(new Event('ended'));
    b.say({ type: 'ended', error: null });
    expect(await silent.result).toBe('no-picture');
    expect(silent.hub).toMatchObject({ failure: 'no-picture', stream: null });

    vi.stubGlobal('MediaStreamTrackProcessor', undefined);
    const old = createSignalHub({ keys: null }).useCamera();
    await expect(old).rejects.toMatchObject({ reason: 'browser', retryable: false });
    vi.stubGlobal('MediaStreamTrackProcessor', class { readable = {}; });

    // Edge then lists no cameras, which must not be reported as a missing camera.
    b.refuse('NotFoundError');
    expect(await (await b.start()).result).toBe('no-picture');

    const c = browser();
    const good = await c.start();
    c.say({ type: 'picture' });
    c.running();
    expect(await good.result).toBe('running');
    c.track.dispatchEvent(new Event('ended'));
    expect(good.hub.failure).toBe('no-camera');
    c.refuse('NotFoundError');
    expect(await (await c.start()).result).toBe('no-camera');
  });

  it('two quick starts leave one camera open', async () => {
    const closed: number[] = [];
    let n = 0;
    const live: CameraEvents[] = [];
    const hub = createSignalHub({
      keys: null,
      openCamera: async (events) => { const id = n++; live.push(events); return { stream: {} as MediaStream, close: () => { closed.push(id); } }; },
    });
    const first = hub.useCamera();
    const second = hub.useCamera();
    await expect(first).rejects.toBeInstanceOf(SignalError);
    live[1]!.picture();
    live[1]!.message({ type: 'status', status: 'running' });
    await second;
    // The end of the abandoned camera must not touch the one in use.
    live[0]!.failed(new SignalError('no-camera'));
    expect(closed).toEqual([0]);
    expect(hub.failure).toBeNull();
    expect(hub.stream).not.toBeNull();
  });
});

describe('slow or batching backend', () => {
  /** Delivers everything measured since the last packet every `everyMs`, `delayMs` after it was measured. */
  async function batched(everyMs: number, delayMs: number, ms: number, rateHz = 30) {
    const c = cameraHub();
    await c.start();
    const t0 = c.at();
    const seen: { t: number; smile: number; closed: boolean; tracking: string; hint: string | null }[] = [];
    let blinks = 0;
    let from = 0;
    let nextAt = everyMs + delayMs;
    for (let t = 0; t < ms; t = c.at() - t0) {
      if (t >= nextAt) {
        const parts = { ...emptyPacket(), chest: [], happy: [], eyeOpen: [] } as RawSignalPacket;
        for (; from <= t - delayMs; from += 1000 / rateHz) {
          const tMs = t0 + from;
          // Smiles from 20 s to 26 s and closes the eyes from 30 s to 36 s.
          parts.happy.push({ tMs, value: from > 20_000 && from < 26_000 ? 90 : 3, stable: true });
          parts.eyeOpen.push({ tMs, value: from > 30_000 && from < 36_000 ? 0.12 : 0.3, stable: true });
          parts.chest.push({ tMs, value: -Math.cos((2 * Math.PI * from) / 4500), stable: true });
        }
        c.send({ type: 'packet', packet: parts });
        nextAt += everyMs;
      }
      c.play(FRAME, { face: false });
      const s = c.hub.state;
      blinks += c.hub.drainEvents().filter((e) => e.type === 'blink').length;
      seen.push({ t, smile: s.smile, closed: s.eyesClosed, tracking: s.tracking, hint: s.hint });
    }
    return { seen, blinks, delay: c.hub.delayMs, between: (a: number, b: number) => seen.filter((x) => x.t > a && x.t < b) };
  }

  for (const [everyMs, delayMs, rateHz] of [[33, 60, 30], [200, 700, 30], [1000, 300, 30], [1000, 900, 30], [700, 200, 1.5]] as const) {
    it(`keeps smile and closed eyes for packets every ${everyMs} ms, ${delayMs} ms late, ${rateHz} samples/s`, async () => {
      const r = await batched(everyMs, delayMs, 40_000, rateHz);
      const settle = 1000 + everyMs + delayMs + 1000 / rateHz;
      expect(r.between(20_000 + settle, 26_000).every((x) => x.smile > 0.9)).toBe(true);
      expect(r.between(30_000 + 700 + settle, 36_000).every((x) => x.closed)).toBe(true);
      expect(r.between(36_000 + settle + 1000 / rateHz, 40_000).some((x) => x.closed || x.smile > 0)).toBe(false);
      expect(r.between(15_000, 40_000).every((x) => x.tracking === 'ok' && x.hint === null)).toBe(true);
      expect(r.blinks).toBe(1);
      expect(Math.abs(r.delay! - delayMs)).toBeLessThan(1000 / rateHz + 20);
    });
  }

  it('says it is late, instead of reading zeros, beyond the limit', async () => {
    const r = await batched(500, 2500, 40_000);
    for (const x of r.between(8_000, 40_000)) {
      expect(x.tracking).not.toBe('ok');
      expect(x.hint).toMatch(/running late/);
    }
  });

  it('says so when only the smile stops coming', async () => {
    const c = cameraHub();
    await c.start();
    c.play(14_000, { happy: 90 });
    for (let i = 0; i < 100; i++) { c.send(packet(c.at(), { eyeOpen: one(c.at(), 0.3), chest: one(c.at(), Math.sin(c.at() / 700)) })); c.play(33, { face: false }); }
    expect(c.hub.state).toMatchObject({ tracking: 'ok', smile: 0 });
    expect(c.hub.state.hint).toMatch(/toward the screen/);
  });
});

describe('starting', () => {
  afterEach(() => vi.useRealTimers());

  function pending() {
    let events!: CameraEvents;
    let allow!: () => void;
    const closed = vi.fn();
    const hub = createSignalHub({
      keys: null, openCamera: (e) => { events = e; return new Promise((resolve) => { allow = () => { e.opened(); resolve({ stream: {} as MediaStream, close: closed }); }; }); },
    });
    return { hub, closed, allow: () => allow(), events: () => events };
  }

  it('waits as long as the player needs for the permission prompt', async () => {
    vi.useFakeTimers();
    const p = pending();
    const result = p.hub.useCamera().then(() => 'running', (e: SignalError) => e.reason);
    await vi.advanceTimersByTimeAsync(180_000);
    p.allow();
    await vi.advanceTimersByTimeAsync(40_000);
    p.events().picture();
    p.events().message({ type: 'status', status: 'running' });
    expect(await result).toBe('running');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(p.hub.failure).toBeNull();
  });

  it('still gives up on a backend that never starts', async () => {
    vi.useFakeTimers();
    const p = pending();
    const result = p.hub.useCamera().then(() => 'running', (e: SignalError) => e.reason);
    p.allow();
    await vi.advanceTimersByTimeAsync(46_000);
    expect(await result).toBe('network');
    expect(p.closed).toHaveBeenCalledTimes(1);
  });

  it('closes a camera allowed after the player has moved on', async () => {
    const p = pending();
    const result = p.hub.useCamera().then(() => 'running', (e: SignalError) => e.reason);
    p.hub.usePaw();
    expect(await result).toBe('unknown');
    p.allow();
    await new Promise((r) => { setTimeout(r, 5); });
    expect(p.closed).toHaveBeenCalledTimes(1);
    expect(p.hub.state.source).toBe('paw');
    expect(p.hub.stream).toBeNull();
  });
});

describe('replay', () => {
  it('uses the same processing and is labelled', () => {
    const recording: Recording = Array.from({ length: 900 }, (_, i) => {
      const t = i * 33.33;
      return { atMs: t + 60, message: packet(t, { chest: one(t, -Math.cos((2 * Math.PI * t) / 5000)), happy: one(t, i > 700 ? 90 : 2) }) };
    });
    const hub = createSignalHub({ keys: null });
    hub.useReplay(recording);
    const events: SignalEvent[] = [];
    hub.beginRecording();
    for (let t = 0; t < 29_000; t += FRAME) { hub.update(500_000 + t); events.push(...hub.drainEvents()); }
    expect(hub.state).toMatchObject({ source: 'replay', tracking: 'ok' });
    expect(hub.state.smile).toBeGreaterThan(0.9);
    expect(events.filter((e) => e.type === 'breath').length).toBeGreaterThanOrEqual(3);
    const line = hub.endRecording(64);
    expect(line).toHaveLength(64);
    expect(Math.max(...line) - Math.min(...line)).toBeGreaterThan(0.6);
    expect(hub.endRecording(64)).toEqual([]);
  });
});

describe('Paw Mode', () => {
  function pawHub() {
    const listeners = new Map<string, (e: unknown) => void>();
    const target = { addEventListener: (n: string, f: (e: unknown) => void) => listeners.set(n, f), removeEventListener: (n: string) => listeners.delete(n) };
    const win = { ...target, document: { ...target, hidden: false } } as unknown as Window;
    const hub = createSignalHub({ keys: win });
    hub.usePaw();
    let now = 0;
    let prevented = 0;
    const key = (type: 'keydown' | 'keyup', k: string, extra: object = {}) => listeners.get(type)?.({
      key: k, code: k === ' ' ? 'Space' : `Key${k.toUpperCase()}`, target: null, preventDefault: () => { prevented++; }, ...extra,
    });
    const run = (ms: number) => { for (let i = 0; i < ms / FRAME; i++) { now += FRAME; hub.update(now); } };
    return { hub, key, run, listeners, prevented: () => prevented };
  }

  it('turns keys into labelled signals', () => {
    const p = pawHub();
    p.key('keydown', 's'); p.key('keydown', 'E'); p.run(800);
    expect(p.hub.state).toMatchObject({ source: 'paw', tracking: 'ok', eyesClosed: true, smile: 1, pulseBpm: null });
    p.key('keyup', 'S'); p.key('keyup', 'e'); p.run(900);
    expect(p.hub.state).toMatchObject({ eyesClosed: false, smile: 0 });
    p.key('keydown', 'b'); p.key('keydown', 'b', { repeat: true });
    expect(p.hub.drainEvents()).toEqual([{ type: 'blink' }]);
  });

  it('breathes with Space, and does not pay for holding or tapping', () => {
    const p = pawHub();
    const breathe = (holdMs: number) => { p.key('keydown', ' '); p.run(holdMs); p.key('keyup', ' '); p.run(3000); return p.hub.drainEvents(); };
    expect(breathe(2000)).toMatchObject([{ type: 'breath', depth: 1, pace: 1 }]);
    expect(breathe(200)).toEqual([]);
    const held = breathe(8000)[0] as Extract<SignalEvent, { type: 'breath' }>;
    expect(held.durationMs).toBeGreaterThan(9000);
    expect(held.pace).toBeLessThanOrEqual(1);
    expect(breathe(14_000)).toEqual([]);
    const quick = breathe(900)[0] as Extract<SignalEvent, { type: 'breath' }>;
    expect(quick.pace).toBeLessThan(0.5);
    expect(p.prevented()).toBeGreaterThan(0);
  });

  it('leaves keys alone in text fields, on buttons and with modifiers, and lets go on blur', () => {
    const p = pawHub();
    const inside = (role: 'text' | 'button') => ({ target: { closest: (sel: string) => (sel.includes('textarea') ? role === 'text' : role === 'button') ? {} : null } });
    p.key('keydown', 's', inside('text')); p.key('keydown', ' ', inside('text')); p.key('keydown', ' ', inside('button'));
    p.key('keydown', 's', { ctrlKey: true });
    p.run(500);
    expect(p.hub.state.smile).toBe(0);
    expect(p.hub.state.breath.level).toBe(0);
    expect(p.prevented()).toBe(0);
    p.key('keydown', 's', inside('button')); p.run(500);
    expect(p.hub.state.smile).toBe(1);
    p.listeners.get('blur')!({});
    p.run(900);
    expect(p.hub.state.smile).toBe(0);
    p.hub.setPaw({ surprise: true }); p.run(500);
    expect(p.hub.state.surprise).toBe(1);
  });

  it('ignores Paw input when Paw Mode is off', async () => {
    const p = pawHub();
    await p.hub.stop();
    expect(p.listeners.size).toBe(0);
    p.hub.setPaw({ smile: true }); p.hub.pawBlink(); p.run(100);
    expect(p.hub.state).toMatchObject({ source: 'none', tracking: 'off', smile: 0 });
    expect(p.hub.drainEvents()).toEqual([]);
  });
});

describe('frames', () => {
  it('writes the header from the contract', () => {
    const buf = new ArrayBuffer(FRAME_HEADER_BYTES + 32 * 16 * 1.5);
    const h = { format: 4, width: 32, height: 16, stride: 32, captureUs: 123456789.5 } as const;
    writeHeader(buf, h);
    const b = Buffer.from(buf);
    expect([b[0], b[1], b.readUInt16LE(2), b.readUInt16LE(4), b.readUInt16LE(6), b.readDoubleLE(8)]).toEqual([4, 0, 32, 16, 32, 123456789.5]);
    expect(readHeader(b)).toEqual(h);
    expect(readHeader(b.subarray(0, b.length - 1))).toBeNull();
    expect(readHeader(b.subarray(0, 8))).toBeNull();
    for (const [at, value] of [[0, 9], [1, 1], [2, 31], [6, 40]] as const) {
      const bad = Buffer.from(b);
      bad[at] = value;
      expect(readHeader(bad)).toBeNull();
    }
    const nan = Buffer.from(b);
    nan.writeDoubleLE(NaN, 8);
    expect(readHeader(nan)).toBeNull();
  });

  it('converts to NV12', () => {
    const out = new Uint8Array(6);
    const pixels = (r: number, g: number, b: number) => Uint8Array.from({ length: 16 }, (_, i) => [r, g, b, 255][i % 4]!);
    rgbaToNv12(pixels(255, 255, 255), 2, 2, out);
    expect([...out]).toEqual([235, 235, 235, 235, 128, 128]);
    rgbaToNv12(pixels(255, 0, 0), 2, 2, out);
    expect(out[0]).toBeGreaterThanOrEqual(81); expect(out[0]).toBeLessThanOrEqual(82);
    expect(out[4]).toBe(90); expect(out[5]).toBe(240);
    interleaveUv(Uint8Array.of(1, 2), Uint8Array.of(8, 9), out);
    expect([...out.subarray(0, 4)]).toEqual([1, 8, 2, 9]);
    expect(outputSize(1281, 721, 1920, 1080)).toEqual({ width: 1280, height: 720 });
    expect(outputSize(3840, 2160, 1920, 1080)).toEqual({ width: 1920, height: 1080 });
  });

  it('sends small pictures as they are and large ones at half size', () => {
    const size = (width: number, height: number) => frameSize({ visibleRect: { width, height }, codedWidth: width, codedHeight: height });
    expect(size(640, 480)).toEqual({ width: 640, height: 480 });
    expect(size(1280, 720)).toEqual({ width: 640, height: 360 });
    expect(size(1920, 1080)).toEqual({ width: 960, height: 540 });
    expect(frameSize({ visibleRect: null, codedWidth: 640, codedHeight: 480 })).toEqual({ width: 640, height: 480 });
  });

  it('halves NV12 without mixing brightness and colour', () => {
    const from = new Uint8Array(8 * 4 * 1.5);
    for (let i = 0; i < 32; i++) from[i] = i % 8 < 4 ? 40 : 200;
    for (let i = 32; i < 48; i += 2) { from[i] = 90; from[i + 1] = 170; }
    const to = new Uint8Array(4 * 2 * 1.5);
    halveNv12(from, 8, 4, to);
    expect([...to]).toEqual([40, 40, 200, 200, 40, 40, 200, 200, 90, 170, 90, 170]);
  });

  it('puts media timestamps on the page clock, strictly increasing', () => {
    const clock = new CaptureClock();
    expect(clock.next(5_000_000, 100)).toBe(100_000);
    // The second frame was delivered with 10 ms less delay, so the estimate improves.
    expect(clock.next(5_033_000, 123)).toBe(123_000);
    expect(clock.next(5_066_000, 180)).toBe(156_000);
    expect(clock.next(5_066_000, 181)).toBe(156_001);
    // Media clock restarted after sleep.
    expect(clock.next(0, 9000)).toBe(9_000_000);
  });
});
