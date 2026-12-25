/** Composed shots with eased moves. Every number is in world metres and vertical degrees. */
import { PerspectiveCamera, Vector3 } from 'three';
import { clamp, DEG, mix, SpringBank } from './mathx.ts';

export const FOV = 28;
const HALF = Math.tan((FOV / 2) * DEG);

export class CameraRig {
  readonly camera = new PerspectiveCamera(FOV, 16 / 9, 0.1, 140);
  readonly focus = new Vector3();
  /** 0 wide .. 1 close, for fading things that only make sense in one of them. */
  closeness = 0;
  private readonly springs = new SpringBank(8, 0.5, 1);
  private width = 1280;
  private height = 720;
  private shifted = 0;
  private readonly px = new SpringBank(2, 1.1, 1);
  private started = false;

  constructor() {
    this.set(0, 4.3, 22, 0, 3.2, 0, 0);
  }

  private set(x: number, y: number, z: number, tx: number, ty: number, tz: number, close: number): void {
    const t = this.springs.target;
    t[0] = x; t[1] = y; t[2] = z; t[3] = tx; t[4] = ty; t[5] = tz; t[6] = close; t[7] = 0;
  }

  /** Distance at which `size` world units fill `share` of the screen height. */
  static distance(size: number, share: number): number {
    return size / share / (2 * HALF);
  }

  pointer(nx: number, ny: number): void {
    this.px.target[0] = clamp(nx, -1, 1);
    this.px.target[1] = clamp(ny, -1, 1);
  }

  /** The whole inn. `lean` moves the view a little towards a column. */
  wide(aspect: number, lean = 0, zoom = 1): void {
    // Fit 12.6 x 9.0 metres, whichever side is tighter.
    const d = Math.max(9.3 / (2 * HALF), 12.7 / (2 * HALF * aspect)) * zoom;
    this.set(1.1 + lean * 0.4, 4.5, d, lean, 3.12, -0.6, 0);
  }

  /** A guest's face. `head` is the centre of the head and `size` its height. */
  close(head: Vector3, size: number, aspect: number, roomX: number, loose = 0): void {
    const d = CameraRig.distance(size, mix(aspect < 1.5 ? 0.33 : 0.4, 0.27, loose));
    const side = clamp((roomX - head.x) * 0.5 + 0.22, -0.5, 0.5);
    this.set(head.x + side * d * 0.32, head.y + d * 0.075, head.z + d, head.x, head.y - size * mix(0.17, -0.05, loose), head.z, 1);
  }

  /** Slides the picture sideways, as a share of the width, to make room for the interface. */
  shift(share: number): void {
    this.springs.target[7] = share;
  }

  morning(aspect: number): void {
    const wide = clamp(aspect / (16 / 9), 0.7, 1.3);
    const z = mix(24.5, 21.5, clamp((aspect - 1.33) / 0.45, 0, 1));
    this.set(-3.1, 1.75, z, -3.1 + (wide - 1) * 1.2, 3.25, 0, 0);
  }

  /** Low and close, in front of the garden. The study card takes the left of a wide window, or the bottom of a tall one. */
  study(aspect: number): void {
    const side = clamp((aspect - 1.15) / 0.45, 0, 1);
    const across = mix(7.2, 10.9, side);
    const d = Math.max(across / (2 * HALF * aspect), 11.6);
    this.set(2.1, 2.5, 4.6 + d, 1.85, mix(0.4, 1.75, side), 1.5, 0);
    this.shift(0.175 * side);
  }

  snap(): void {
    this.started = false;
  }

  update(dt: number, time: number, reduced: boolean): void {
    const s = this.springs;
    if (!this.started) {
      this.started = true;
      s.snap();
    }
    s.step(dt);
    this.px.step(dt);
    const x = s.x;
    this.closeness = x[6]!;
    const distance = Math.hypot(x[0]! - x[3]!, x[1]! - x[4]!, x[2]! - x[5]!);
    const sway = reduced ? 0 : 0.0035 * distance;
    const amount = reduced ? 0 : distance * mix(0.05, 0.035, this.closeness);
    this.camera.position.set(
      x[0]! + this.px.x[0]! * amount + Math.sin(time * 0.21) * sway,
      x[1]! - this.px.x[1]! * amount * 0.45 + Math.sin(time * 0.27 + 1) * sway * 0.6,
      x[2]!,
    );
    this.focus.set(x[3]!, x[4]!, x[5]!);
    this.camera.lookAt(this.focus);
    this.camera.updateMatrixWorld();
    if (Math.abs(x[7]! - this.shifted) > 1e-4) this.project();
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    this.project();
  }

  private project(): void {
    const { width, height } = this;
    this.shifted = this.springs.x[7]!;
    this.camera.setViewOffset(width, height, -this.shifted * width, 0, width, height);
  }
}
