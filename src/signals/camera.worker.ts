/** Reads camera frames, packs them as NV12 and sends them to the backend. The page thread never touches a frame. */
import { FRAME_HEADER_BYTES } from '../shared/contracts.ts';
import { CaptureClock } from './capture-clock.ts';
import { PIXEL_NV12, writeHeader } from './frame-format.ts';
import { brighten, cameraRate, meanLuma, nextGain } from './light.ts';
import { frameSize, halveNv12, interleaveUv, rgbaToNv12 } from './nv12.ts';
import type { ExposureState, FromWorker, ToWorker } from './worker-protocol.ts';

const scope = self as unknown as {
  postMessage(message: FromWorker): void;
  addEventListener(type: 'message', listener: (e: MessageEvent<ToWorker>) => void): void;
};
/** Cameras that insist on 60 fps are thinned to about 32. Uneven spacing is fine as long as the average is not above it. */
const FRAME_BUDGET_US = 31_000;
const MAX_CREDIT_US = 2.5 * FRAME_BUDGET_US;

const REPORT_MS = 3000;

const clock = new CaptureClock();
let socket: WebSocket | null = null;
let reader: ReadableStreamDefaultReader<VideoFrame> | null = null;
let accepted = false;
let pictured = false;
let exposure: ExposureState = 'auto';
/** Brightness of the camera's own picture, and what it is multiplied by before sending. */
let luma: number | null = null;
let gain = 1;
let stopped = false;
let message = new ArrayBuffer(0);
let large = new Uint8Array(0);
let rgba = new Uint8Array(0);
let canvas: OffscreenCanvasRenderingContext2D | null = null;

scope.addEventListener('message', ({ data }) => {
  if (data.type === 'open') open(data);
  else if (data.type === 'exposure') exposure = data.state;
  else stop();
});

function open(options: Extract<ToWorker, { type: 'open' }>): void {
  const ws = new WebSocket(options.url);
  socket = ws;
  ws.onopen = () => ws.send(JSON.stringify({ type: 'start' }));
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
  let lastUs = 0;
  let creditUs = MAX_CREDIT_US;
  let broken: string | null = null;
  let failures = 0;
  let reported = { at: 0, count: 0 };
  let second = { fromUs: 0, sent: 0, gaps: [] as number[] };
  while (!stopped) {
    let frame: VideoFrame | undefined;
    try {
      frame = (await frames.read()).value;
    } catch (error) {
      broken = String(error);
    }
    if (!frame) break;
    if (!pictured) scope.postMessage({ type: 'picture' });
    pictured = true;
    try {
      const captureUs = clock.next(frame.timestamp, performance.now() + toPage);
      creditUs = Math.min(MAX_CREDIT_US, creditUs + captureUs - seenUs);
      seenUs = captureUs;
      if (second.fromUs === 0) second = { fromUs: captureUs, sent: 0, gaps: [] };
      else second.gaps.push(captureUs - lastUs);
      lastUs = captureUs;
      const spanUs = captureUs - second.fromUs;
      if (spanUs >= 1_000_000) {
        const cameraFps = cameraRate(second.gaps);
        scope.postMessage({ type: 'light', cameraFps, luma, gain });
        if (socket?.readyState === WebSocket.OPEN) {
          const note = `${cameraFps.toFixed(1)} fps from the camera, ${((second.sent * 1e6) / spanUs).toFixed(1)} sent, height ${frameSize(frame).height}, `
            + `brightness ${luma === null ? 'unknown' : Math.round(luma)}, gain ${gain.toFixed(1)}, exposure ${exposure}`;
          socket.send(JSON.stringify({ type: 'camera', note }));
        }
        second = { fromUs: captureUs, sent: 0, gaps: [] };
      }
      const ready = accepted && socket?.readyState === WebSocket.OPEN && creditUs >= FRAME_BUDGET_US;
      if (ready && socket!.bufferedAmount <= message.byteLength * 2) {
        const used = await pack(frame, captureUs);
        if (!stopped && socket?.readyState === WebSocket.OPEN) socket.send(new Uint8Array(message, 0, used));
        creditUs -= FRAME_BUDGET_US;
        second.sent++;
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
  const count = width * height;
  const used = FRAME_HEADER_BYTES + count + count / 2;
  // The spare half plane after the message holds separate U and V until they are interleaved.
  if (message.byteLength !== used + count / 2) message = new ArrayBuffer(used + count / 2);
  const pixels = new Uint8Array(message, FRAME_HEADER_BYTES, count + count / 2);
  // Chroma is shared by 2x2 pixels, so a crop has to start on an even pixel.
  const x = view.x & ~1;
  const y = view.y & ~1;
  const halved = width < Math.floor(view.width) - 1;
  // Only cameras far above full HD need more than halving. The canvas handles those.
  const huge = halved && width * 2 < Math.floor(view.width) - 3;
  if ((frame.format === 'NV12' || frame.format === 'I420') && !huge) {
    const w = halved ? width * 2 : width;
    const h = halved ? height * 2 : height;
    const full = w * h;
    // A canvas would scale too, but reading it back costs half the frame rate while the game is drawing.
    if (halved && large.byteLength !== full * 2) large = new Uint8Array(full * 2);
    const into = halved ? large : new Uint8Array(message, FRAME_HEADER_BYTES);
    const rect = { x, y, width: w, height: h };
    if (frame.format === 'NV12') {
      await frame.copyTo(into, { rect, layout: [{ offset: 0, stride: w }, { offset: full, stride: w }] });
    } else {
      const spare = full * 1.5;
      await frame.copyTo(into, { rect, layout: [{ offset: 0, stride: w }, { offset: spare, stride: w / 2 }, { offset: spare + full / 4, stride: w / 2 }] });
      interleaveUv(into.subarray(spare, spare + full / 4), into.subarray(spare + full / 4, spare + full / 2), into.subarray(full, spare));
    }
    if (halved) halveNv12(large, w, h, pixels);
  } else {
    rgbaToNv12(await readRgba(frame, { x, y, width, height }, halved), width, height, pixels);
  }
  const now = meanLuma(pixels, count);
  luma = luma === null ? now : luma + (now - luma) * 0.1;
  gain = nextGain(gain, luma);
  brighten(pixels, count, gain);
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
