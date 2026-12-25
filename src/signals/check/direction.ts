/**
 * Whether the chest trace rises or falls when a person breathes in. The person marks each breath in by holding a key,
 * so this needs no assumption about the trace.
 */
import { percentile } from '../filters.ts';

export interface Hold { fromMs: number; toMs: number }
export interface Direction {
  /** 1: rises with a breath in. -1: falls. Null: the breaths do not agree clearly enough to say. */
  value: 1 | -1 | null;
  rising: number;
  falling: number;
  unclear: number;
}

const MIN_HOLD_MS = 600;
const NEAR_MS = 150;
/** Share of the breath's own swing that must follow the key. 1 is a perfect match, 0 is no relation. */
const CLEAR = 0.35;
const MIN_AGREEING = 5;

export function breathDirection(chest: readonly { tMs: number; value: number }[], holds: readonly Hold[]): Direction {
  const out: Direction = { value: null, rising: 0, falling: 0, unclear: 0 };
  const near = (tMs: number): number | null => {
    const values = chest.filter((s) => Math.abs(s.tMs - tMs) <= NEAR_MS).map((s) => s.value);
    return values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;
  };
  holds.forEach((hold, i) => {
    const held = hold.toMs - hold.fromMs;
    if (held < MIN_HOLD_MS) return;
    const endMs = Math.min(holds[i + 1]?.fromMs ?? Infinity, hold.toMs + 1.2 * held);
    const before = near(hold.fromMs);
    const top = near(hold.toMs);
    const after = near(endMs);
    const during = chest.filter((s) => s.tMs >= hold.fromMs && s.tMs <= endMs).map((s) => s.value).sort((a, b) => a - b);
    const swing = percentile(during, 0.95) - percentile(during, 0.05);
    if (before === null || top === null || after === null || !(swing > 0)) { out.unclear++; return; }
    // Comparing both halves cancels a steady drift.
    const score = (top - before - (after - top)) / 2 / swing;
    if (score > CLEAR) out.rising++;
    else if (score < -CLEAR) out.falling++;
    else out.unclear++;
  });
  const others = (agreeing: number) => out.rising + out.falling + out.unclear - agreeing;
  if (out.rising >= MIN_AGREEING && others(out.rising) <= 1) out.value = 1;
  else if (out.falling >= MIN_AGREEING && others(out.falling) <= 1) out.value = -1;
  return out;
}
