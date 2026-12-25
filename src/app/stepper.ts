/** Fixed-step accumulator. Long frames are clamped so a hitch never fast-forwards the night. */
export const STEP_S = 1 / 30;
const MAX_FRAME_S = 0.25;

export class Stepper {
  private acc = 0;
  private lastMs: number | null = null;

  /** Returns the real frame time (clamped, unscaled) and how many sim steps are due. */
  frame(nowMs: number, speed: number, running: boolean): { dtS: number; steps: number } {
    const dtS = this.lastMs === null ? 0 : Math.min(MAX_FRAME_S, Math.max(0, (nowMs - this.lastMs) / 1000));
    this.lastMs = nowMs;
    if (!running) {
      this.acc = 0;
      return { dtS, steps: 0 };
    }
    this.acc += dtS * speed;
    const steps = Math.floor(this.acc / STEP_S + 1e-9);
    this.acc = Math.max(0, this.acc - steps * STEP_S);
    return { dtS, steps };
  }
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** `?speed=8` shortens Paw Mode nights for automated tests. Ignored anywhere but on this computer. */
export function testSpeed(hostname: string, search: string): number {
  if (!LOCAL_HOSTS.has(hostname)) return 1;
  const value = Number(new URLSearchParams(search).get('speed'));
  return Number.isFinite(value) && value >= 1 && value <= 20 ? value : 1;
}
