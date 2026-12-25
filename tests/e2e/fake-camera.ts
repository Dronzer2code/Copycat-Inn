/** Draws the short looping video that stands in for the webcam. Edge's built-in fake camera crashes at random; a file does not. */
import { closeSync, mkdirSync, openSync, writeSync } from 'node:fs';
import { dirname, join } from 'node:path';

const W = 640, H = 360, FRAMES = 12;
/** An ignored folder that Playwright does not clear. */
export const FAKE_CAMERA = join(import.meta.dirname, '../../node_modules/.cache/copycat-inn/camera.y4m');

export default function drawFakeCamera(): void {
  mkdirSync(dirname(FAKE_CAMERA), { recursive: true });
  const file = openSync(FAKE_CAMERA, 'w');
  writeSync(file, `YUV4MPEG2 W${W} H${H} F20:1 Ip A1:1 C420jpeg\n`);
  for (let f = 0; f < FRAMES; f++) {
    const y = Buffer.alloc(W * H, 150);
    const at = Math.round((f / FRAMES) * (W - 80));
    for (let row = 140; row < 220; row++) y.fill(210, row * W + at, row * W + at + 80);
    writeSync(file, 'FRAME\n');
    writeSync(file, y);
    writeSync(file, Buffer.alloc((W * H) / 4, 118));
    writeSync(file, Buffer.alloc((W * H) / 4, 142));
  }
  closeSync(file);
}
