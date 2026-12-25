/** Keeps the breath level of one night in memory, for the skyline. Nothing here is stored or sent. */
const STEP_MS = 100;
const MAX_POINTS = 20_000;
/** Each skyline value averages this much time, enough to calm noise without flattening a breath. */
const SMOOTH_MS = 400;

export class BreathRecorder {
  private levels: number[] = [];
  private stepMs = STEP_MS;
  private lastMs = -Infinity;
  private on = false;

  begin(): void {
    this.levels = [];
    this.stepMs = STEP_MS;
    this.lastMs = -Infinity;
    this.on = true;
  }

  /** Moments without a readable breath are skipped, not filled. */
  add(nowMs: number, level: number): void {
    if (!this.on || nowMs - this.lastMs < this.stepMs) return;
    this.lastMs = nowMs;
    this.levels.push(level);
    if (this.levels.length >= MAX_POINTS) {
      this.levels = this.levels.filter((_, i) => i % 2 === 0);
      this.stepMs *= 2;
    }
  }

  /** `samples` levels spread evenly over the recording. Empty when no breath was read. */
  end(samples: number): number[] {
    const { levels } = this;
    this.levels = [];
    this.on = false;
    if (levels.length < 2 || samples < 1) return [];
    const half = Math.floor(SMOOTH_MS / this.stepMs / 2);
    return Array.from({ length: Math.floor(samples) }, (_, i) => {
      const centre = Math.round(((i + 0.5) / samples) * (levels.length - 1));
      const near = levels.slice(Math.max(0, centre - half), centre + half + 1);
      return near.reduce((sum, v) => sum + v, 0) / near.length;
    });
  }
}
