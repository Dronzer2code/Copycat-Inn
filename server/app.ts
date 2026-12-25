/** HTTP and WebSocket front of the backend. Everything here is reachable from this computer only. */
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { WebSocketServer, type WebSocket } from 'ws';
import { FRAME_HEADER_BYTES, type ClientMessage, type Health } from '../src/shared/contracts.ts';
import { MAX_FRAME_HEIGHT, MAX_FRAME_WIDTH } from '../src/signals/frame-format.ts';
import type { ServerMessage } from '../src/signals/worker-protocol.ts';
import { SignalSession, type LoadSdk, type Peer, type SessionTimings } from './session.ts';
import { saveCheck } from './check.ts';
import { serveStatic, text } from './static.ts';

export const HOST = '127.0.0.1';
const MAX_SOCKETS = 4;
const HEARTBEAT_MS = 10_000;

export interface AppOptions {
  key: string | null;
  distDir: string;
  /** Where the owner's signal check is saved. */
  checkDir: string;
  load: LoadSdk;
  sdkVersion: string;
  /** Extra page origins, for the Vite dev server only. */
  devOrigins?: readonly string[];
  timings?: Partial<SessionTimings>;
  log?: (line: string) => void;
}

export interface App {
  server: Server;
  /** Port 0 picks a free one. Resolves with the port in use. */
  listen(port: number): Promise<number>;
  close(): Promise<void>;
}

function securityHeaders(port: number): Record<string, string> {
  return {
    'Content-Security-Policy': [
      "default-src 'self'",
      // wasm-unsafe-eval lets the page compile WebAssembly mesh decoders; it does not allow eval().
      "script-src 'self' 'wasm-unsafe-eval'",
      "worker-src 'self' blob:",
      `connect-src 'self' ws://127.0.0.1:${port} ws://localhost:${port} blob: data:`,
      "img-src 'self' blob: data:",
      "media-src 'self' blob: data:",
      "font-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
      "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
    ].join('; '),
    'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
  };
}

export function createApp(options: AppOptions): App {
  const session = new SignalSession(options);
  let port = 0;
  let headers = securityHeaders(0);

  /** Rejects DNS rebinding: a foreign name that resolves to 127.0.0.1 still sends its own Host. */
  const hostOk = (req: IncomingMessage) => req.headers.host === `127.0.0.1:${port}` || req.headers.host === `localhost:${port}`;
  const originOk = (origin: string | undefined) => origin !== undefined
    && (origin === `http://127.0.0.1:${port}` || origin === `http://localhost:${port}` || (options.devOrigins ?? []).includes(origin));

  const server = createServer((req, res) => {
    for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
    if (!hostOk(req)) return text(res, 403, 'Forbidden');
    const [path = '/', query = ''] = (req.url ?? '/').split('#', 1)[0]!.split('?', 2);
    const broken = () => { if (res.headersSent) res.destroy(); else text(res, 500, 'Something went wrong'); };
    if (path === '/api/check' && req.method === 'POST') {
      // Browsers always send Origin with a POST, so other sites cannot write files here.
      if (!originOk(req.headers.origin)) return text(res, 403, 'Forbidden');
      saveCheck(options.checkDir, options.sdkVersion, req, res).catch(broken);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      return text(res, 405, 'Method not allowed');
    }
    if (path === '/api/health') {
      const health: Health = { ok: true, hasKey: options.key !== null, sdkVersion: options.sdkVersion };
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(health));
      return;
    }
    const page = path === '/' && new URLSearchParams(query).get('check') === 'signals' ? '/check.html' : path;
    serveStatic(options.distDir, page, req, res).catch(broken);
  });

  const sockets = new WebSocketServer({
    noServer: true,
    perMessageDeflate: false,
    maxPayload: FRAME_HEADER_BYTES + MAX_FRAME_WIDTH * MAX_FRAME_HEIGHT * 4,
  });

  server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => socket.destroy());
    const path = (req.url ?? '').split('?', 1)[0];
    const refuse = (status: string) => socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
    if (!hostOk(req) || !originOk(req.headers.origin)) return refuse('403 Forbidden');
    if (path !== '/signals') return refuse('404 Not Found');
    if (sockets.clients.size >= MAX_SOCKETS) return refuse('503 Service Unavailable');
    sockets.handleUpgrade(req, socket, head, (ws) => connect(ws));
  });

  const answered = new WeakSet<WebSocket>();
  function connect(ws: WebSocket): void {
    const peer: Peer = {
      send(message: ServerMessage) { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message)); },
    };
    answered.add(ws);
    ws.on('pong', () => answered.add(ws));
    ws.on('error', () => ws.terminate());
    ws.on('close', () => void session.stop(peer));
    ws.on('message', (data: Buffer, isBinary: boolean) => {
      answered.add(ws);
      if (isBinary) return session.frame(peer, data);
      if (data.byteLength > 256) return;
      let message: Partial<ClientMessage> | null;
      try {
        message = JSON.parse(data.toString('utf8')) as Partial<ClientMessage> | null;
      } catch {
        return;
      }
      if (message?.type === 'start') void session.start(peer);
      else if (message?.type === 'stop') void session.stop(peer);
      else if (message?.type === 'camera') session.note(peer, message.note);
    });
  }

  // A page that vanished without closing its socket must not keep a native session alive.
  const heartbeat = setInterval(() => {
    for (const ws of sockets.clients) {
      if (!answered.has(ws)) { ws.terminate(); continue; }
      answered.delete(ws);
      ws.ping();
    }
  }, HEARTBEAT_MS);
  heartbeat.unref();

  return {
    server,
    listen: (wanted) => new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(wanted, HOST, () => {
        server.off('error', reject);
        port = (server.address() as AddressInfo).port;
        headers = securityHeaders(port);
        resolve(port);
      });
    }),
    async close() {
      clearInterval(heartbeat);
      await session.close();
      for (const ws of sockets.clients) ws.terminate();
      sockets.close();
      server.closeAllConnections();
      await new Promise<void>((resolve) => { server.close(() => resolve()); });
    },
  };
}
