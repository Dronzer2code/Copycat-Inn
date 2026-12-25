import { chromium, type Browser, type Page } from '@playwright/test';
import { build } from 'esbuild';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Report, Scenes, StudyReport } from './offline.page.ts';

// Rendered in the installed Edge, because Node has no Web Audio.
let browser: Browser;
let page: Page;

declare const scenes: Scenes;

beforeAll(async () => {
  const out = await build({
    entryPoints: [fileURLToPath(new URL('./offline.page.ts', import.meta.url))],
    bundle: true, write: false, format: 'iife', target: 'es2023', logLevel: 'silent',
  });
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  page = await browser.newPage();
  await page.addScriptTag({ content: out.outputFiles[0]!.text });
}, 40_000);
afterAll(async () => { await browser?.close(); });

/** AUDIO_REPORT=<file> keeps the measurements. */
function note(name: string, r: unknown): void {
  if (process.env.AUDIO_REPORT) appendFileSync(process.env.AUDIO_REPORT, `${name} ${JSON.stringify(r)}\n`);
}

function healthy(name: string, r: Report): void {
  note(name, r);
  expect(r.bad).toBe(0);
  expect(r.peak).toBeGreaterThan(0.02);
  expect(r.peak).toBeLessThan(0.98);
  expect(r.clicks).toEqual([]);
  expect(r.maxVoices).toBeLessThanOrEqual(36);
  expect(r.maxNodes).toBeLessThan(260);
}

describe('sound engine, rendered offline', () => {
  test('the click detector notices a real click', async () => {
    expect(await page.evaluate(() => scenes.cut())).toBeGreaterThan(0);
  });
  test('silent until unlocked, and the audio thread stops while muted', async () => {
    expect(await page.evaluate(() => scenes.life())).toEqual(['none', 'running', 'suspended', 'running', 'suspended', 'running']);
  });
  test('title music', async () => healthy('title', await page.evaluate(() => scenes.title())), 40_000);
  test('every event', async () => {
    const r = await page.evaluate(() => scenes.events());
    healthy('events', r);
    // The music keeps writing while it is updated; once that stops, every node is given back.
    expect(r.endVoices).toBe(0);
    expect(r.endNodes).toBe(0);
  }, 40_000);
  test('all events at once stay below full scale', async () => {
    const r = await page.evaluate(() => scenes.storm());
    note('storm', r);
    expect(r.bad).toBe(0);
    expect(r.peak).toBeLessThan(0.98);
    expect(r.maxVoices).toBeLessThanOrEqual(36);
    expect(r.endNodes).toBe(0);
  }, 40_000);
  test('changing screens', async () => healthy('screens', await page.evaluate(() => scenes.screens())), 40_000);
  test('lights out', async () => healthy('dark', await page.evaluate(() => scenes.dark())), 40_000);
  test('a played night', async () => healthy('night 3', await page.evaluate(() => scenes.night(3, 30, 40, 'clumsy'))), 40_000);
});

const mean = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0) / list.length;
/** Mean loudness between two moments. */
const heard = (r: StudyReport, from: number, to: number): number => mean(r.lufsS.slice(from, to));

describe('Snow Day, played by timers alone as in a hidden tab', () => {
  test('goes on while hidden, but not while muted or on other screens', async () => {
    expect(await page.evaluate(() => scenes.hidden())).toEqual({
      title: 'running 0', 'title hidden': 'suspended 0', snowday: 'running 1', 'snowday hidden': 'running 1',
      muted: 'suspended 0', 'bell while muted': '0', unmuted: 'running 1', 'bell while hidden': 'true',
      'left while hidden': 'suspended 0', 'title again': 'running 0',
    });
  }, 40_000);
  test('five minutes of focus, one timer per second', async () => {
    const r = await page.evaluate(() => scenes.study(300, 1, [{ at: 0, step: 'focus' }]));
    healthy('focus', r);
    expect(r.leastReady).toBeGreaterThan(5);
    // Never silent, never suddenly loud.
    const settled = r.lufsS.slice(3);
    expect(Math.min(...settled)).toBeGreaterThan(-32);
    expect(Math.max(...settled)).toBeLessThan(r.lufs + 6);
    const title = await page.evaluate(() => scenes.titleLoudness());
    note('title loudness', title);
    expect(r.lufs).toBeLessThan(title + 0.5);
    expect(r.lufs).toBeGreaterThan(title - 4);
  }, 60_000);
  test('a late timer never makes the music hurry', async () => {
    const r = await page.evaluate(() => scenes.gaps());
    healthy('gaps', r);
    const steps = r.bars.slice(1).map((b, i) => b - r.bars[i]!);
    expect(Math.min(...steps)).toBeGreaterThan(3.3);
    // Ten seconds are bridged. After twenty there may be a pause, and then it simply goes on.
    expect(Math.max(...steps.filter((_, i) => r.bars[i + 1]! < 40))).toBeLessThan(3.4);
    expect(Math.max(...steps)).toBeLessThan(14);
    expect(heard(r, 62, 75)).toBeGreaterThan(-26);
  }, 60_000);
  test('pause, start, both bells and leaving', async () => {
    const r = await page.evaluate(() => scenes.study(90, 1, [
      { at: 0, step: 'focus' }, { at: 20.3, step: 'pause' }, { at: 35.3, step: 'focus' }, { at: 50.3, step: 'focusDone' },
      { at: 65.3, step: 'breakDone' }, { at: 80.3, step: 'leave' },
    ]));
    healthy('session', r);
    expect(heard(r, 24, 34)).toBeLessThan(heard(r, 5, 20));
    expect(heard(r, 24, 34)).toBeGreaterThan(-28);
    // A bell is noticed, but it is no louder than the music's own loudest second plus a little.
    expect(Math.max(...r.lufsS.slice(50, 54))).toBeLessThan(Math.max(...r.lufsS.slice(5, 20)) + 3);
    // From 0.7 s after leaving only a little fire is left, and every node is given back.
    expect(Math.max(...r.lufsS.slice(81))).toBeLessThan(-34);
    expect(r.endVoices).toBe(0);
    expect(r.endNodes).toBe(0);
  }, 60_000);
  test('someone playing with the button does not pile up music', async () => {
    const r = await page.evaluate(() => scenes.study(12, 0.1,
      Array.from({ length: 40 }, (_, i) => ({ at: 1 + i * 0.15, step: i % 2 === 0 ? 'focus' as const : 'pause' as const }))));
    healthy('button', r);
  }, 40_000);
  // AUDIO_SAMPLES=1 writes qa/audio/*.wav for listening.
  test.runIf(process.env.AUDIO_SAMPLES)('samples to listen to', async () => {
    const dir = fileURLToPath(new URL('../../qa/audio/', import.meta.url));
    mkdirSync(dir, { recursive: true });
    const save = (name: string, r: StudyReport): void => {
      const data = Buffer.from(r.pcm!, 'base64');
      const head = Buffer.alloc(44);
      head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16);
      head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(r.rate, 24); head.writeUInt32LE(r.rate * 4, 28);
      head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40);
      writeFileSync(`${dir}${name}.wav`, Buffer.concat([head, data]));
    };
    save('snowday-focus-60s', await page.evaluate(() => scenes.study(60, 1, [{ at: 0, step: 'focus' }], { dust: true, pcm: true, seed: 11 })));
    // Four seconds of focus, the bell, then the break.
    save('snowday-bell-break-30s', await page.evaluate(() => scenes.study(30, 1,
      [{ at: 0, step: 'focus' }, { at: 4.5, step: 'focusDone' }], { dust: true, pcm: true, seed: 12 })));
  }, 60_000);
});
