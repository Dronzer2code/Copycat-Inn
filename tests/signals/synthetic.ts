/** Made-up waveforms for tests. Nothing in the game imports this. */
import type { CameraMessage, RawSignalPacket } from '../../src/shared/contracts.ts';

/** Repeatable noise, roughly normal with unit variance. */
export function noise(seed: number): () => number {
  let s = seed >>> 0;
  const uniform = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => uniform() + uniform() + uniform() + uniform() + uniform() + uniform() - 3;
}

export function emptyPacket(sentAtMs = 0): RawSignalPacket {
  return { sentAtMs, chest: [], breathRate: [], pulse: [], happy: [], surprise: [], blinking: [], talking: [], eyeOpen: [] };
}

export function packet(sentAtMs: number, parts: Partial<RawSignalPacket>): CameraMessage {
  return { type: 'packet', packet: { ...emptyPacket(sentAtMs), ...parts } };
}

export const one = (tMs: number, value: number) => [{ tMs, value, stable: true }];
