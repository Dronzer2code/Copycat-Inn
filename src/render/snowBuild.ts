/** How far one snowman is, and what it needs next. Pure, so whole study sessions can be simulated in tests. */
import type { StudyState } from '../shared/contracts.ts';
import { clamp, clamp01 } from './mathx.ts';
import type { Load } from './snowPlay.ts';

/** Shares of the work. Base, middle, head, then face, arms, scarf and hat. */
export const BUILT_FROM = [0, 0.32, 0.58, 0.8, 0.85, 0.9, 0.95] as const;
export const BUILT_OVER = [0.32, 0.26, 0.19] as const;
/** From here on there is only dressing up left. */
export const SNOW_DONE = 0.77;
const FIRST_PART = 3;
const PARTS = 7;

/** Length of the whole focus round in seconds. */
export function roundLength(study: StudyState): number {
  return study.progress < 0.999 ? study.remainingS / (1 - study.progress) : Math.max(study.remainingS, 1);
}

/**
 * How much of the snowman should stand by now. It is due a little before the bell, so that the last trips
 * with the scarf and the hat still fit in.
 */
export function dueShare(study: StudyState): number {
  const total = roundLength(study);
  const spare = Math.min(total * 0.25, clamp(total * 0.12, 30, 60));
  return clamp01((study.progress * total) / Math.max(1, total - spare));
}

/** 0 for a long round, 1 for the shortest: the guests keep their pace and carry bigger chunks instead. */
export function heftFor(totalS: number): number {
  return clamp01(Math.log(1500 / Math.max(60, totalS)) / Math.log(5));
}

export class SnowBuild {
  /** Snow that has been brought, as a share of the work. */
  snow = 0;
  readonly placed = new Set<number>();
  /** How often something had to appear without being carried. */
  helped = 0;

  get done(): boolean { return this.snow >= SNOW_DONE && this.placed.size === PARTS - FIRST_PART; }

  clear(): void { this.snow = 0; this.placed.clear(); }

  /** Jumps to where it should be, without counting as help. */
  jump(share: number): void {
    this.snow = Math.min(share, SNOW_DONE);
    for (let k = FIRST_PART; k < PARTS; k++) if (share >= BUILT_FROM[k]!) this.placed.add(k);
  }

  /** A guest pressed something on. One armful always brings the snowman up to where it should be. */
  press(load: Load, share: number): void {
    // The last armful finishes the snow, or a sliver would be missing for ever.
    if (load === 'snow') this.snow = Math.max(this.snow, share > SNOW_DONE - 0.01 ? SNOW_DONE : share);
    else this.placed.add(load);
  }

  /** Next thing to fetch. `carried` is already on its way. */
  need(share: number, carried: ReadonlySet<Load>): Load | null {
    if (share < SNOW_DONE || this.snow < SNOW_DONE) return 'snow';
    for (let k = FIRST_PART; k < PARTS; k++) if (share >= BUILT_FROM[k]! && !this.placed.has(k) && !carried.has(k)) return k;
    return null;
  }

  /** The timer never waits. Far behind, for example after a hidden tab, the snow appears; at the bell (final) everything does. */
  catchUp(share: number, totalS: number, final: boolean): number[] {
    const slack = final ? 0 : clamp(70 / totalS, 0.05, 0.3);
    const snow = Math.min(share, SNOW_DONE);
    if (snow - this.snow > slack) { this.snow = snow; this.helped++; }
    const popped: number[] = [];
    for (let k = FIRST_PART; k < PARTS; k++) {
      if (!final || this.placed.has(k)) continue;
      this.placed.add(k);
      this.helped++;
      popped.push(k);
    }
    return popped;
  }
}
