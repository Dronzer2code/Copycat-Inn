/** Plays like a person who only reads the screen: it opens the door, picks a room, and does what the note asks for. */
import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { NightId, RoomId } from '../../src/shared/contracts.ts';

export const SPEED = 8;

interface Seen { screen: string | undefined; knock: boolean; rack: boolean; need: string | undefined; guest: string | undefined }

const look = (page: Page): Promise<Seen> => page.evaluate(() => {
  const shown = (s: string): HTMLElement | null => {
    const el = document.querySelector<HTMLElement>(s);
    return el && !el.hidden ? el : null;
  };
  const note = shown('.note');
  return {
    screen: document.body.dataset['screen'], knock: shown('.knock') !== null, rack: shown('.rack') !== null,
    need: note?.dataset['need'], guest: note?.dataset['guest'],
  };
});

/** Starts the page with earlier nights already finished, so each night can be tested on its own. */
export async function openAt(page: Page, night: NightId, speed = SPEED, base = ''): Promise<void> {
  await page.addInitScript((n) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    const nights = Object.fromEntries(Array.from({ length: n - 1 }, (_, i) => [i + 1, { stars: 2, keepsakes: ['pip'], skyline: [0.3, 0.7] }]));
    localStorage.setItem('copycat-inn', JSON.stringify({ version: 1, nights, settings: { muted: true, volume: 0.5, reducedMotion: true } }));
  }, night);
  await page.goto(`${base}/?speed=${speed}`);
  await expect(page.getByRole('button', { name: 'Play in Paw Mode' })).toBeVisible({ timeout: 30_000 });
}

/** Returns every guest/need pair the notes showed. */
export async function playNight(page: Page, rooms: readonly RoomId[], limitMs = 60_000): Promise<Set<string>> {
  const asked = new Set<string>();
  const queue = [...rooms];
  const end = Date.now() + limitMs;
  let held: string | null = null;
  const hold = async (key: string | null): Promise<void> => {
    if (held === key) return;
    if (held) await page.keyboard.up(held);
    held = key;
    if (key) await page.keyboard.down(key);
  };
  for (;;) {
    const s = await look(page);
    if (s.screen !== 'night') break;
    if (Date.now() > end) throw new Error(`The night is stuck. Last note: ${s.guest}/${s.need}. Asked so far: ${[...asked].join(', ')}`);
    if (s.need) asked.add(`${s.guest}/${s.need}`);
    if (s.knock) {
      await page.locator('.knock').click();
      await expect(page.locator('.knock')).toBeHidden();
    } else if (s.rack) {
      const room = queue.shift();
      if (!room) throw new Error('More guests than rooms in the test');
      await page.locator(`.key[data-room=${room}]`).click();
      await expect(page.locator('.rack')).toBeHidden();
    } else if (s.need === 'smile') await hold('s');
    else if (s.need === 'eyesClosed') await hold('e');
    else if (s.need === 'breath') {
      await hold(null);
      await page.keyboard.down('Space');
      await page.waitForTimeout(2400 / SPEED);
      await page.keyboard.up('Space');
      await page.waitForTimeout(3200 / SPEED);
    } else if (s.need === 'blink') {
      await hold(null);
      await page.keyboard.press('b');
      await page.waitForTimeout(1500 / SPEED);
    } else await hold(null);
    await page.waitForTimeout(30);
  }
  await hold(null);
  return asked;
}

export async function lightsOut(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Lights out' })).toBeVisible();
  await page.keyboard.down('Space');
  await expect(page.locator('.lights')).toHaveAttribute('data-phase', 'open');
  await page.keyboard.up('Space');
  await expect(page.locator('.morning-card')).toBeVisible();
}
