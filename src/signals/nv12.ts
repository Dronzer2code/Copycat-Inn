/** Pixel conversion to NV12. Pure, so it is tested without a browser. */
import { MAX_FRAME_HEIGHT, MAX_FRAME_WIDTH } from './frame-format.ts';

/** Interleaves separate U and V planes into the NV12 chroma plane. */
export function interleaveUv(u: Uint8Array, v: Uint8Array, out: Uint8Array): void {
  for (let i = 0, o = 0; i < u.length; i++, o += 2) {
    out[o] = u[i]!;
    out[o + 1] = v[i]!;
  }
}

/** RGBA to limited-range BT.601 NV12, the variant OpenCV-based pipelines expect. Width and height must be even. */
export function rgbaToNv12(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number, out: Uint8Array): void {
  const chroma = width * height;
  for (let y = 0; y < height; y += 2) {
    let a = y * width * 4;
    let b = a + width * 4;
    let ya = y * width;
    let yb = ya + width;
    let uv = chroma + (y >> 1) * width;
    for (let x = 0; x < width; x += 2) {
      let r = 0; let g = 0; let bl = 0;
      for (let k = 0; k < 2; k++) {
        const r1 = rgba[a]!; const g1 = rgba[a + 1]!; const b1 = rgba[a + 2]!;
        const r2 = rgba[b]!; const g2 = rgba[b + 1]!; const b2 = rgba[b + 2]!;
        out[ya++] = ((66 * r1 + 129 * g1 + 25 * b1 + 128) >> 8) + 16;
        out[yb++] = ((66 * r2 + 129 * g2 + 25 * b2 + 128) >> 8) + 16;
        r += r1 + r2; g += g1 + g2; bl += b1 + b2;
        a += 4; b += 4;
      }
      out[uv++] = ((-38 * r - 74 * g + 112 * bl + 512) >> 10) + 128;
      out[uv++] = ((112 * r - 94 * g - 18 * bl + 512) >> 10) + 128;
    }
  }
}

/** Even output size, scaled down only when the source is larger than the backend accepts. */
export function outputSize(width: number, height: number, maxWidth: number, maxHeight: number): { width: number; height: number } {
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  const even = (v: number) => Math.max(2, Math.floor((v * scale) / 2) * 2);
  return { width: even(width), height: even(height) };
}

/**
 * The size to send. After applyConstraints asks for less, Edge keeps delivering the full pixels and only lowers the
 * display size, so the display size has to count or a slow connection would never get smaller frames.
 */
export function frameSize(
  frame: { visibleRect: { width: number; height: number } | null; codedWidth: number; codedHeight: number; displayHeight: number },
): { width: number; height: number } {
  return outputSize(frame.visibleRect?.width ?? frame.codedWidth, frame.visibleRect?.height ?? frame.codedHeight,
    MAX_FRAME_WIDTH, Math.min(MAX_FRAME_HEIGHT, frame.displayHeight));
}
