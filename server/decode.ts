/** SDK protobuf metrics -> RawSignalPacket. Samples that cannot be read are left out, never filled in. */
import type { RawSignalPacket, TimedValue } from '../src/shared/contracts.ts';
import { eyeOpenness, type Point } from './eyes.ts';

type Int64 = number | { toNumber(): number } | null | undefined;
interface Measurement { value?: number | null; stable?: boolean | null; timestamp?: Int64 }
interface Detection { detected?: boolean | null; stable?: boolean | null; timestamp?: Int64 }

/** The part of the generated `Metrics` message this game reads. */
export interface DecodedMetrics {
  breathing?: { upperTrace?: Measurement[] | null; rate?: Measurement[] | null } | null;
  cardio?: { pulseRate?: Measurement[] | null } | null;
  face?: {
    blinking?: Detection[] | null;
    talking?: Detection[] | null;
    landmarks?: { value?: Point[] | null; stable?: boolean | null; timestamp?: Int64 }[] | null;
    expression?: {
      stable?: boolean | null;
      timestamp?: Int64;
      scores?: { type?: number | null; confidence?: number | null }[] | null;
    }[] | null;
  } | null;
}

export interface DecodeContext {
  /** Browser milliseconds for an SDK timestamp, or null when unknown. */
  toBrowserMs(sdkUs: number): number | null;
  nowMs: number;
  frameWidth: number;
  frameHeight: number;
}

const HAPPY = 5;
const SURPRISE = 8;

function toNumber(v: Int64): number {
  if (typeof v === 'number') return v;
  return v && typeof v.toNumber === 'function' ? v.toNumber() : NaN;
}

/** Null when the message holds nothing usable, so an empty message never looks like fresh data. */
export function toPacket(m: DecodedMetrics, ctx: DecodeContext): RawSignalPacket | null {
  let samples = 0;
  const time = (ts: Int64) => ctx.toBrowserMs(toNumber(ts));

  const timed = <T extends { timestamp?: Int64; stable?: boolean | null }>(
    list: T[] | null | undefined, read: (item: T) => number | null | undefined,
  ): TimedValue[] => {
    const out: TimedValue[] = [];
    for (const item of list ?? []) {
      const tMs = time(item.timestamp);
      const value = read(item);
      if (tMs === null || typeof value !== 'number' || !Number.isFinite(value)) continue;
      out.push({ tMs, value, stable: item.stable === true });
    }
    samples += out.length;
    return out;
  };
  const flags = (list: Detection[] | null | undefined) => {
    const out: { tMs: number; detected: boolean; stable: boolean }[] = [];
    for (const item of list ?? []) {
      const tMs = time(item.timestamp);
      if (tMs !== null) out.push({ tMs, detected: item.detected === true, stable: item.stable === true });
    }
    samples += out.length;
    return out;
  };
  const score = (type: number) => timed(m.face?.expression, (e) => e.scores?.find((s) => s.type === type)?.confidence);

  const packet: RawSignalPacket = {
    sentAtMs: ctx.nowMs,
    chest: timed(m.breathing?.upperTrace, (s) => s.value),
    breathRate: timed(m.breathing?.rate, (s) => s.value),
    pulse: timed(m.cardio?.pulseRate, (s) => s.value),
    happy: score(HAPPY),
    surprise: score(SURPRISE),
    blinking: flags(m.face?.blinking),
    talking: flags(m.face?.talking),
    eyeOpen: timed(m.face?.landmarks, (l) => eyeOpenness(l.value ?? [], ctx.frameWidth, ctx.frameHeight)),
  };
  return samples > 0 ? packet : null;
}
