/** The 16-byte frame header from the contract. Shared by the camera worker and the backend, so no DOM or Node imports. */
import { FRAME_HEADER_BYTES } from '../shared/contracts.ts';

export const PIXEL_RGBA = 2;
export const PIXEL_NV12 = 4;
export const MAX_FRAME_WIDTH = 1920;
export const MAX_FRAME_HEIGHT = 1080;

export interface FrameHeader {
  format: typeof PIXEL_RGBA | typeof PIXEL_NV12;
  width: number;
  height: number;
  stride: number;
  captureUs: number;
}

export function payloadBytes(format: number, height: number, stride: number): number {
  return format === PIXEL_NV12 ? stride * height * 1.5 : stride * height;
}

export function writeHeader(target: ArrayBuffer, h: FrameHeader): void {
  const view = new DataView(target, 0, FRAME_HEADER_BYTES);
  view.setUint8(0, h.format);
  view.setUint8(1, 0);
  view.setUint16(2, h.width, true);
  view.setUint16(4, h.height, true);
  view.setUint16(6, h.stride, true);
  view.setFloat64(8, h.captureUs, true);
}

/** Null when the message is not a well-formed frame. */
export function readHeader(message: Uint8Array): FrameHeader | null {
  if (message.byteLength <= FRAME_HEADER_BYTES) return null;
  const view = new DataView(message.buffer, message.byteOffset, FRAME_HEADER_BYTES);
  const format = view.getUint8(0);
  const width = view.getUint16(2, true);
  const height = view.getUint16(4, true);
  const stride = view.getUint16(6, true);
  const captureUs = view.getFloat64(8, true);
  if (format !== PIXEL_NV12 && format !== PIXEL_RGBA) return null;
  if (view.getUint8(1) !== 0) return null;
  if (width < 16 || height < 16 || width > MAX_FRAME_WIDTH || height > MAX_FRAME_HEIGHT) return null;
  if (format === PIXEL_NV12 && (width % 2 !== 0 || height % 2 !== 0)) return null;
  if (stride !== (format === PIXEL_NV12 ? width : width * 4)) return null;
  if (!Number.isFinite(captureUs) || captureUs < 0 || captureUs > 1e15) return null;
  if (message.byteLength !== FRAME_HEADER_BYTES + payloadBytes(format, height, stride)) return null;
  return { format, width, height, stride, captureUs };
}
