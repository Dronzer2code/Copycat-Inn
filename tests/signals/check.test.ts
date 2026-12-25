import { describe, expect, it } from 'vitest';
import { SignalCheck, type StepId } from '../../src/signals/check/check.ts';
import { breathDirection, type Hold } from '../../src/signals/check/direction.ts';
import { cleanReport } from '../../src/signals/check/report.ts';
import type { CameraEvents } from '../../src/signals/camera.ts';
import { createSignalHub } from '../../src/signals/index.ts';
import { emptyPacket, noise } from './synthetic.ts';

const STEP = 1000 / 30;

/** Six breaths of uneven length. `react` is how late the person presses and lets go. */
function person(sign: 1 | -1, options: { react?: number; noise?: number; drift?: number; lag?: number } = {}) {
  const { react = 200, lag = 0, drift = 0 } = options;
  const n = noise(11);
  const chest: { tMs: number; value: number }[] = [];
  const holds: Hold[] = [];
  let t = 0;
  const level: [number, number, number][] = [];
  for (const [inMs, outMs] of [[1600, 2400], [2000, 2600], [1500, 2100], [2300, 3000], [1700, 2500], [1900, 2700]] as const) {
    level.push([t, inMs, outMs]);
    holds.push({ fromMs: t + react, toMs: t + inMs + react });
    t += inMs + outMs;
  }
  for (let s = 0; s < t + 1500; s += STEP) {
    const at = s - lag;
    const b = level.findLast((x) => x[0] <= at);
    const into = b ? at - b[0] : 0;
    const fill = !b ? 0 : into < b[1] ? (1 - Math.cos((Math.PI * into) / b[1])) / 2 : into < b[1] + b[2] ? (1 + Math.cos((Math.PI * (into - b[1])) / b[2])) / 2 : 0;
    chest.push({ tMs: s, value: sign * fill + (drift * s) / 1000 + (options.noise ?? 0) * n() });
  }
  return { chest, holds };
}

describe('breath direction', () => {
  for (const sign of [1, -1] as const) {
    it(`finds ${sign}, with drift, noise, slow hands and a late trace`, () => {
      for (const o of [{}, { drift: 0.1 }, { drift: -0.15 }, { noise: 0.1 }, { react: 450 }, { react: 0, lag: 300 }, { drift: 0.08, noise: 0.08, react: 300 }]) {
        const p = person(sign, o);
        expect([o, breathDirection(p.chest, p.holds).value]).toEqual([o, sign]);
      }
    });
  }

  it('does not guess', () => {
    const p = person(1);
    expect(breathDirection([], p.holds)).toEqual({ value: null, rising: 0, falling: 0, unclear: 6 });
    expect(breathDirection(p.chest, p.holds.slice(0, 4)).value).toBeNull();
    // Half the breaths marked the wrong way round.
    const mixed = p.holds.map((h, i) => (i % 2 ? { fromMs: h.toMs, toMs: h.toMs + 1900 } : h));
    expect(breathDirection(p.chest, mixed).value).toBeNull();
    let guesses = 0;
    for (let seed = 0; seed < 200; seed++) {
      const n = noise(seed);
      if (breathDirection(p.chest.map((s) => ({ tMs: s.tMs, value: n() })), p.holds).value !== null) guesses++;
    }
    expect(guesses).toBeLessThanOrEqual(2);
  });
});

/** Plays a whole check against the real hub. `person` decides what the camera sees at each step. */
async function runCheck(options: { sign?: 1 | -1; blind?: boolean; delayMs?: number } = {}) {
  const { sign = 1, blind = false, delayMs = 80 } = options;
  let now = 1000;
  let events!: CameraEvents;
  let check!: SignalCheck;
  let chimes = 0;
  const hub = createSignalHub({
    now: () => now, keys: null, tap: (m) => check.see(m),
    openCamera: async (e) => { events = e; e.opened(); return { stream: null, close: () => undefined }; },
  });
  check = new SignalCheck({ captureNeutral: (ms) => hub.captureNeutral(ms), chime: () => { chimes++; } });
  const started = hub.useCamera();
  events.picture();
  events.message({ type: 'status', status: 'running' });
  await started;
  events.frames({ fps: 29.8, width: 1280, height: 720 });
  events.message({ type: 'validation', code: 0, hint: '' });

  const steps: StepId[] = [];
  let stepAt = now;
  let phase = 0;
  const queue: { at: number; packet: ReturnType<typeof emptyPacket> }[] = [];
  const n = noise(5);
  for (let i = 0; check.step !== 'done' && i < 60 * 240; i++) {
    now += 1000 / 60;
    if (check.step !== steps.at(-1)) { steps.push(check.step); stepAt = now; }
    const inStep = now - stepAt;
    phase += 1000 / 60 / 4200;
    const inhale = phase % 1 < 0.42;
    if (check.step === 'breath') check.hold(inhale && check.breathsHeld < 6, now - 0);
    if (i % 2 === 0) {
      const p = phase % 1;
      const fill = p < 0.42 ? (1 - Math.cos((Math.PI * p) / 0.42)) / 2 : (1 + Math.cos((Math.PI * (p - 0.42)) / 0.58)) / 2;
      const shut = check.step === 'eyes' ? inStep > 700 : check.step === 'blinks' && inStep > 2000 && inStep < 7000 && inStep % 1000 < 140;
      queue.push({
        at: now + delayMs,
        packet: {
          ...emptyPacket(now),
          chest: [{ tMs: now, value: 4 + sign * fill + 0.03 * n(), stable: false }],
          pulse: [{ tMs: now, value: 71.25, stable: true }],
          ...(blind ? {} : {
            happy: [{ tMs: now, value: check.step === 'smile' && inStep > 800 ? 92 : 6, stable: true }],
            talking: [{ tMs: now, detected: false, stable: true }],
            eyeOpen: [{ tMs: now, value: shut ? 0.14 : 0.3, stable: true }],
          }),
        },
      });
    }
    while (queue[0] && queue[0].at <= now) events.message({ type: 'packet', packet: queue.shift()!.packet });
    hub.update(now);
    check.update(now, hub.state, hub.drainEvents(), hub);
    if (i % 60 === 0) await Promise.resolve();
  }
  return { report: check.report(), steps, chimes, seconds: now / 1000 };
}

describe('guided check', () => {
  for (const sign of [1, -1] as const) {
    it(`passes a person the camera reads well, polarity ${sign}`, async () => {
      const r = await runCheck({ sign });
      expect(r.steps).toEqual(['find', 'rest', 'smile', 'blinks', 'eyes', 'open', 'breath', 'straight']);
      expect(r.chimes).toBe(1);
      expect(r.seconds).toBeLessThan(110);
      expect(r.report).toMatchObject({
        finished: true, pulse: 'present', camera: { fps: 29.8, width: 1280, height: 720 },
        rest: { pass: true }, smile: { pass: true }, blinks: { pass: true, counted: 5 }, eyesClosed: { pass: true, reopened: true },
        breath: { pass: true, polarity: sign }, straightFace: { pass: true, smilingShare: 0, talkingShare: 0 },
      });
      expect(Math.abs(r.report.delayMs! - 80)).toBeLessThan(40);
      expect(cleanReport(JSON.parse(JSON.stringify(r.report)))).not.toBeNull();
      expect(JSON.stringify(r.report)).not.toContain('71.25');
    });
  }

  it('ends and fails everything about the face when no face is read', async () => {
    const r = await runCheck({ blind: true });
    expect(r.seconds).toBeLessThan(300);
    for (const part of ['rest', 'smile', 'blinks', 'eyesClosed', 'straightFace'] as const) expect(r.report[part].pass).toBe(false);
    expect(r.report.straightFace.talkingShare).toBeNull();
    expect(cleanReport(r.report)).not.toBeNull();
  });
});
