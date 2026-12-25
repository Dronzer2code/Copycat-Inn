/** Reads camera frames, packs them as NV12 and sends them to the backend. The page thread never touches a frame. */
import { FRAME_HEADER_BYTES } from '../shared/contracts.ts';
import { CaptureClock } from './capture-clock.ts';
import { PIXEL_NV12, writeHeader } from './frame-format.ts';
import { frameSize, interleaveUv, rgbaToNv12 } from './nv12.ts';
import { FRAME_HEIGHTS, type FrameHeight, type FromWorker, type ToWorker } from './worker-protocol.ts';

const scope = self as unknown as {
  postMessage(message: FromWorker): void;
  addEventListener(type: 'message', listener: (e: MessageEvent<ToWorker>) => void): void;
};
/** Cameras that insist on 60 fps are thinned to about 32. Uneven spacing is fine as long as the average is not above it. */
const FRAME_BUDGET_US = 31_000;
const MAX_CREDIT_US = 2.5 * FRAME_BUDGET_US;

/** Raw video over a local socket is quick on an idle PC and slow on a busy one, so the size is chosen by measuring. */
const TRIAL_FRAMES = 8;
const TRIAL_LIMIT_MS = 1200;
/** 30 fps plus headroom for the game itself. */
const WANTED_FPS = 38;
const SHRINK_WAIT_MS = 1500;
const CHECK_FRAMES = 90;
const REPORT_MS = 3000;
const MIN_SENT_SHARE = 0.75;

const clock = new CaptureClock();
let socket: WebSocket | null = null;
let reader: ReadableStreamDefaultReader<VideoFrame> | null = null;
let accepted = false;
let frameHeight = 0;
let wantedHeight: FrameHeight = 720;
let stopped = false;
let message = new ArrayBuffer(0);
let rgba = new Uint8Array(0);
let canvas: OffscreenCanvasRenderingContext2D | null = null;

scope.addEventListener('message', ({ data }) => {
  if (data.type === 'open') open(data);
  else stop();
});

function open(options: Extract<ToWorker, { type: 'open' }>): void {
  const ws = new WebSocket(options.url);
  socket = ws;
  ws.onopen = () => void begin(ws);
  ws.onmessage = (e) => {
    if (typeof e.data !== 'string') return;
    const parsed = JSON.parse(e.data) as Extract<FromWorker, { type: 'server' }>['message'];
    if (parsed.type === 'status') accepted = parsed.status === 'starting' || parsed.status === 'running';
    scope.postMessage({ type: 'server', message: parsed });
  };
  ws.onclose = () => {
    if (!stopped) scope.postMessage({ type: 'closed' });
    stop();
  };
  reader = options.frames.getReader();
  void pump(reader, options.timeOrigin);
}

async function begin(ws: WebSocket): Promise<void> {
  const fps = await trial(ws);
  // Bytes per frame, relative to 1280x720.
  const height = fps >= WANTED_FPS ? 720 : fps >= WANTED_FPS * 0.5625 ? 540 : 480;
  if (height < 720) {
    shrink(height);
    // Changing size before the measurement starts keeps the chest trace in one piece.
    const until = performance.now() + SHRINK_WAIT_MS;
    while (!stopped && frameHeight > height && performance.now() < until) await pause(30);
  }
  if (!stopped && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'start' }));
}

/** Full-size frames per second the connection can carry. The backend ignores frames before 'start'. */
async function trial(ws: WebSocket): Promise<number> {
  const blank = new Uint8Array(FRAME_HEADER_BYTES + 1280 * 720 * 1.5);
  ws.send(blank);
  while (ws.bufferedAmount > 0 && ws.readyState === WebSocket.OPEN) await pause(2);
  const from = performance.now();
  let sent = 0;
  while (sent < TRIAL_FRAMES && performance.now() - from < TRIAL_LIMIT_MS) {
    if (stopped || ws.readyState !== WebSocket.OPEN) return 0;
    if (ws.bufferedAmount <= blank.byteLength) { ws.send(blank); sent++; } else await pause(1);
  }
  while (ws.bufferedAmount > 0 && ws.readyState === WebSocket.OPEN && performance.now() - from < TRIAL_LIMIT_MS) await pause(1);
  return (sent * 1000) / (performance.now() - from);
}

function shrink(height: FrameHeight): void {
  wantedHeight = height;
  scope.postMessage({ type: 'shrink', height });
}

const pause = (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); });

function stop(): void {
  if (stopped) return;
  stopped = true;
  accepted = false;
  reader?.cancel().catch(() => undefined);
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'stop' }));
  socket?.close();
}

async function pump(frames: ReadableStreamDefaultReader<VideoFrame>, pageOrigin: number): Promise<void> {
  const toPage = performance.timeOrigin - pageOrigin;
  let seenUs = 0;
  let creditUs = MAX_CREDIT_US;
  let broken: string | null = null;
  let failures = 0;
  let due = 0;
  let sent = 0;
  let reported = { at: 0, count: 0 };
  while (!stopped) {
    let frame: VideoFrame | undefined;
    try {
      frame = (await frames.read()).value;
    } catch (error) {
      broken = String(error);
    }
    if (!frame) break;
    if (frameHeight === 0) scope.postMessage({ type: 'picture' });
    try {
      const captureUs = clock.next(frame.timestamp, performance.now() + toPage);
      creditUs = Math.min(MAX_CREDIT_US, creditUs + captureUs - seenUs);
      seenUs = captureUs;
      frameHeight = frameSize(frame).height;
      const ready = accepted && socket?.readyState === WebSocket.OPEN && creditUs >= FRAME_BUDGET_US;
      if (ready && ++due >= CHECK_FRAMES) {
        const next = FRAME_HEIGHTS[FRAME_HEIGHTS.indexOf(wantedHeight) + 1];
        // A smaller picture at 30 fps measures better than a large one that stutters.
        if (sent < due * MIN_SENT_SHARE && next && frameHeight > next) shrink(next);
        due = 0;
        sent = 0;
      }
      if (ready && socket!.bufferedAmount <= message.byteLength * 2) {
        const used = await pack(frame, captureUs);
        if (!stopped && socket?.readyState === WebSocket.OPEN) socket.send(new Uint8Array(message, 0, used));
        creditUs -= FRAME_BUDGET_US;
        sent++;
        reported.count++;
        const elapsed = performance.now() - reported.at;
        if (reported.at === 0) {
          reported = { at: performance.now(), count: 0 };
        } else if (elapsed >= REPORT_MS) {
          const size = new DataView(message);
          scope.postMessage({
            type: 'frames', fps: (reported.count * 1000) / elapsed, width: size.getUint16(2, true), height: size.getUint16(4, true),
          });
          reported = { at: performance.now(), count: 0 };
        }
        failures = 0;
      }
    } catch (error) {
      // One odd frame is skipped. A format that never works is reported instead of failing silently.
      if (++failures === 30) scope.postMessage({ type: 'unreadable', detail: String(error) });
    } finally {
      frame.close();
    }
  }
  if (!stopped) scope.postMessage({ type: 'ended', error: broken });
}

/** Fills `message` with header and NV12 pixels. Returns the number of bytes in use. */
async function pack(frame: VideoFrame, captureUs: number): Promise<number> {
  const view = frame.visibleRect ?? { x: 0, y: 0, width: frame.codedWidth, height: frame.codedHeight };
  const { width, height } = frameSize(frame);
  const luma = width * height;
  const quarter = luma / 4;
  const used = FRAME_HEADER_BYTES + luma + luma / 2;
  // The spare half plane after the message holds separate U and V until they are interleaved.
  if (message.byteLength !== used + luma / 2) message = new ArrayBuffer(used + luma / 2);
  const pixels = new Uint8Array(message, FRAME_HEADER_BYTES, luma + luma / 2);
  const chromaAt = FRAME_HEADER_BYTES + luma;
  const scaled = view.width - width > 1 || view.height - height > 1;
  // Chroma is shared by 2x2 pixels, so a crop has to start on an even pixel.
  const rect = { x: view.x & ~1, y: view.y & ~1, width, height };

  if (frame.format === 'NV12' && !scaled) {
    await frame.copyTo(message, { rect, layout: [{ offset: FRAME_HEADER_BYTES, stride: width }, { offset: chromaAt, stride: width }] });
  } else if (frame.format === 'I420' && !scaled) {
    await frame.copyTo(message, {
      rect,
      layout: [
        { offset: FRAME_HEADER_BYTES, stride: width },
        { offset: used, stride: width / 2 },
        { offset: used + quarter, stride: width / 2 },
      ],
    });
    interleaveUv(new Uint8Array(message, used, quarter), new Uint8Array(message, used + quarter, quarter),
      new Uint8Array(message, chromaAt, luma / 2));
  } else {
    rgbaToNv12(await readRgba(frame, rect, scaled), width, height, pixels);
  }
  writeHeader(message, { format: PIXEL_NV12, width, height, stride: width, captureUs });
  return used;
}

async function readRgba(
  frame: VideoFrame, rect: { x: number; y: number; width: number; height: number }, scaled: boolean,
): Promise<Uint8Array | Uint8ClampedArray> {
  const { width, height } = rect;
  if (!scaled) {
    if (rgba.byteLength !== width * height * 4) rgba = new Uint8Array(width * height * 4);
    try {
      await frame.copyTo(rgba, { rect, format: 'RGBA', layout: [{ offset: 0, stride: width * 4 }] });
      return rgba;
    } catch {
      // Older browsers cannot convert while copying; the canvas below can.
    }
  }
  if (!canvas || canvas.canvas.width !== width || canvas.canvas.height !== height) {
    canvas = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
  }
  if (!canvas) throw new Error('no 2D canvas');
  canvas.drawImage(frame, 0, 0, width, height);
  return canvas.getImageData(0, 0, width, height).data;
}
