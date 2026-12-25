import { chromium, type Browser, type Page } from '@playwright/test';
import { build } from 'esbuild';
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Report, Scenes } from './offline.page.ts';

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
