/**
 * The browser stamps frames with performance.now(); the SDK documents its timestamps as microseconds since the Linux
 * epoch. This maps one to the other and back, so every sample returns on the clock the browser used.
 *
 * SDK 3.5.0 refuses every frame after a pause of 2 to 4 s (error 11), for good, because it compares with the last frame
 * it accepted. A hidden tab or a busy PC would end the session, so long pauses are cut short on the SDK side only.
 */
const EARLY_US = 5_000_000;
const LATE_US = 2_000_000;
const LONGEST_PAUSE_US = 1_500_000;
const CLOSED_PAUSE_US = 100_000;
const MAX_STRETCHES = 16;

/** Frames without a long pause between them share one offset. All in microseconds. */
interface Stretch { offset: number; first: number; last: number }

export class SessionClock {
  /** Newest first. */
  private stretches: Stretch[] = [];
  private anchor = { captureMs: 0, at: 0 };

  /** SDK timestamp for a frame, or null when the frame is not newer than the previous one. */
  toSdk(captureUs: number, epochMs: number = Date.now()): number | null {
    const capture = Math.trunc(captureUs);
    const current = this.stretches[0];
    if (current && capture <= current.last) return null;
    if (!current || capture - current.last > LONGEST_PAUSE_US) {
      const at = current ? current.last + current.offset + CLOSED_PAUSE_US : Math.trunc(epochMs * 1000);
      this.stretches.unshift({ offset: at - capture, first: capture, last: capture });
      this.stretches.length = Math.min(this.stretches.length, MAX_STRETCHES);
      this.anchor = { captureMs: capture / 1000, at: performance.now() };
      return at;
    }
    current.last = capture;
    return capture + current.offset;
  }

  /** Browser milliseconds for an SDK timestamp. Null when it matches no frame that was sent. */
  toBrowserMs(sdkUs: number): number | null {
    if (!Number.isFinite(sdkUs)) return null;
    const oldest = this.stretches.length - 1;
    for (const [i, s] of this.stretches.entries()) {
      const capture = sdkUs - s.offset;
      const from = i === oldest ? s.first - EARLY_US : s.first;
      if (capture >= from) return capture <= s.last + LATE_US ? capture / 1000 : null;
    }
    return null;
  }

  /** The present moment on the browser clock, good to within one network hop. */
  nowMs(): number {
    return this.anchor.at === 0 ? 0 : this.anchor.captureMs + performance.now() - this.anchor.at;
  }
}
