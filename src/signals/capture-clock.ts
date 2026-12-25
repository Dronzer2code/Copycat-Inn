/**
 * VideoFrame timestamps run on a media clock of unknown origin. This maps them to the page's performance.now(), in
 * microseconds, strictly increasing. The shortest delay seen is the best estimate of the true offset.
 */
const REANCHOR_US = 500_000;

export class CaptureClock {
  private offsetUs: number | null = null;
  private lastUs = -Infinity;

  /** `arrivedMs` is performance.now() of the page when the frame was read. */
  next(frameUs: number, arrivedMs: number): number {
    const seen = arrivedMs * 1000 - frameUs;
    // Smaller: an earlier frame was delayed. Much larger: the media clock paused or restarted.
    if (this.offsetUs === null || seen < this.offsetUs || seen - this.offsetUs > REANCHOR_US) this.offsetUs = seen;
    this.lastUs = Math.max(Math.trunc(frameUs + this.offsetUs), this.lastUs + 1);
    return this.lastUs;
  }
}
