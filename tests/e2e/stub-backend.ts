/**
 * Stands in front of the real server and answers the /signals WebSocket itself, so camera screens can be tested
 * without a webcam, a face or a Presage session. The socket lives in a Web Worker, where Playwright cannot stub it.
 */
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { WebSocketServer } from 'ws';
import type { WebSocket } from 'ws';
import type { CameraFailure, CameraMessage, RawSignalPacket } from '../../src/shared/contracts.ts';
import { FRAME_HEADER_BYTES } from '../../src/shared/contracts.ts';

const BREATH_MS = 4000;
const SAMPLE_MS = 1000 / 30;

export interface StubBackend {
  url: string;
  /** What the pretend player is doing. */
  player: { present: boolean; smile: boolean; eyesClosed: boolean; /** Shoulders in view. */ chest: boolean };
  /** Sent instead of "running" when set. */
  refuse: CameraFailure | null;
  hasKey: boolean;
  frames: number;
  sessions: number;
  blink(): void;
  fail(reason: CameraFailure): void;
  /** Cuts the connection without a word. */
  drop(): void;
  close(): Promise<void>;
}

export async function startStub(target: string): Promise<StubBackend> {
  let socket: WebSocket | null = null;
  let blinkUntil = 0;
  let lastFrameMs = 0;
  const say = (m: CameraMessage): void => { if (socket?.readyState === 1) socket.send(JSON.stringify(m)); };

  const http = createServer((req, res) => {
    if (req.url === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, hasKey: stub.hasKey, sdkVersion: 'stub' }));
      return;
    }
    fetch(target + req.url).then(async (up) => {
      const headers = Object.fromEntries([...up.headers].filter(([k]) => !['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(k)));
      const port = String((http.address() as AddressInfo).port);
      if (headers['content-security-policy']) headers['content-security-policy'] = headers['content-security-policy'].replaceAll(new URL(target).port, port);
      res.writeHead(up.status, headers);
      res.end(Buffer.from(await up.arrayBuffer()));
    }).catch(() => { res.writeHead(502); res.end(); });
  });

  const wss = new WebSocketServer({ server: http, path: '/signals' });
  wss.on('connection', (ws) => {
    socket = ws;
    lastFrameMs = 0;
    let sampledMs = 0;
    ws.on('message', (data: Buffer, binary: boolean) => {
      if (binary) {
        stub.frames++;
        if (data.length > FRAME_HEADER_BYTES) lastFrameMs = data.readDoubleLE(8) / 1000;
        return;
      }
      const { type } = JSON.parse(data.toString()) as { type: string };
      if (type === 'stop') return say({ type: 'status', status: 'off' });
      // Like the real server: the page also sends notes about its camera, which start nothing.
      if (type !== 'start') return;
      stub.sessions++;
      say({ type: 'status', status: 'starting' });
      setTimeout(() => {
        if (stub.refuse) say({ type: 'failure', reason: stub.refuse, retryable: true });
        else say({ type: 'status', status: 'running' });
      }, 200);
    });
    const timer = setInterval(() => {
      if (lastFrameMs === 0 || stub.refuse) return;
      say({ type: 'validation', code: stub.player.present ? 0 : 1, hint: '' });
      if (!stub.player.present) { sampledMs = lastFrameMs; return; }
      if (sampledMs === 0) sampledMs = lastFrameMs - 200;
      const p: RawSignalPacket = { sentAtMs: lastFrameMs, chest: [], breathRate: [], pulse: [], happy: [], surprise: [], blinking: [], talking: [], eyeOpen: [] };
      const shut = stub.player.eyesClosed || Date.now() < blinkUntil;
      for (; sampledMs < lastFrameMs; sampledMs += SAMPLE_MS) {
        const tMs = sampledMs;
        if (stub.player.chest) p.chest.push({ tMs, value: Math.sin((tMs / BREATH_MS) * 2 * Math.PI), stable: true });
        p.happy.push({ tMs, value: stub.player.smile ? 95 : 4, stable: true });
        p.surprise.push({ tMs, value: 2, stable: true });
        p.eyeOpen.push({ tMs, value: shut ? 0.05 : 0.3, stable: true });
        p.blinking.push({ tMs, detected: shut, stable: true });
        p.talking.push({ tMs, detected: false, stable: true });
      }
      say({ type: 'packet', packet: p });
    }, 100);
    ws.on('close', () => clearInterval(timer));
  });

  const stub: StubBackend = {
    url: '', player: { present: true, smile: false, eyesClosed: false, chest: true }, refuse: null, hasKey: true, frames: 0, sessions: 0,
    blink: () => { blinkUntil = Date.now() + 250; },
    fail: (reason) => say({ type: 'failure', reason, retryable: true }),
    drop: () => socket?.terminate(),
    close: () => new Promise((resolve) => {
      for (const c of wss.clients) c.terminate();
      wss.close();
      http.closeAllConnections();
      http.close(() => resolve());
    }),
  };
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  stub.url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  return stub;
}
