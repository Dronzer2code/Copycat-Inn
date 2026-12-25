import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { lightsOut, openAt, playNight } from './player.ts';

const saved = (page: import('@playwright/test').Page): Promise<Record<string, { stars: number; skyline: number[] }>> =>
  page.evaluate(() => (JSON.parse(localStorage.getItem('copycat-inn') ?? '{}') as { nights: Record<string, { stars: number; skyline: number[] }> }).nights);

test('night 1 from the front door to the postcard', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await openAt(page, 1);
  await page.getByRole('button', { name: 'Play in Paw Mode' }).click();
  await expect(page.getByTestId('paw-label')).toContainText('simulated signals');

  const asked = await playNight(page, ['quilt', 'moon', 'hearth']);
  expect([...asked]).toEqual(expect.arrayContaining(['pip/smile', 'pip/breath', 'bramble/breath', 'olive/blink']));
  await expect(page.getByTestId('paw-label')).toBeVisible();
  await lightsOut(page);
  await expect(page.locator('.morning-card')).toContainText('the breathing you did with your paws');
  await expect(page.locator('.morning-card')).not.toContainText('how you breathed');

  const nights = await saved(page);
  expect(nights['1']!.stars).toBeGreaterThanOrEqual(1);
  expect(nights['1']!.skyline).toHaveLength(64);

  const file = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save postcard' }).click();
  const download = await file;
  expect(download.suggestedFilename()).toBe('copycat-inn-night-1.png');
  const png = await readFile(await download.path());
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect(png.length).toBeGreaterThan(20_000);
  await expect(page.getByText('Saved with your downloads.')).toBeVisible();

  await page.getByRole('button', { name: 'On to night 2' }).click();
  await expect(page.locator('.night-name')).toHaveText('Night 2');
  expect(errors).toEqual([]);
});

test('night 2 with Tofu\'s jokes', async ({ page }) => {
  await openAt(page, 2);
  await page.getByRole('button', { name: 'Play in Paw Mode' }).click();
  const asked = await playNight(page, ['moon', 'pantry', 'quilt', 'hearth']);
  expect([...asked]).toEqual(expect.arrayContaining(['tofu/still', 'bramble/breath']));
  await lightsOut(page);
  // Dawn covers the camera jump, unless the player asked for less motion.
  const dawn = (): Promise<string> => page.locator('.dim').evaluate((el) => getComputedStyle(el).animationName);
  expect(await dawn()).toBe('none');
  await page.evaluate(() => document.documentElement.removeAttribute('data-still'));
  expect(await dawn()).toBe('dawn');
  await expect(page.locator('.dim')).toHaveCSS('opacity', '0');
  expect(Object.keys(await saved(page))).toEqual(['1', '2']);
});

test('night 3 with all five guests, then the guestbook', async ({ page }) => {
  await openAt(page, 3);
  await page.getByRole('button', { name: 'Play in Paw Mode' }).click();
  const asked = await playNight(page, ['pantry', 'moon', 'quilt', 'hearth', 'attic'], 75_000);
  expect([...asked].filter((a) => a.startsWith('mochi/')).length).toBeGreaterThan(1);
  await lightsOut(page);
  await page.getByRole('button', { name: 'Read the guestbook' }).click();
  await expect(page.locator('.skyline:not(.empty)')).toHaveCount(3);

  await page.getByRole('button', { name: 'Close the book' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Erase guestbook' }).click();
  await page.getByRole('button', { name: 'Erase it all' }).click();
  expect(await saved(page)).toBeUndefined();
});

test('pause, resume and leave with the keyboard alone', async ({ page }) => {
  await openAt(page, 1, 1);
  await page.getByRole('button', { name: 'Play in Paw Mode' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.knock')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.rack')).toBeVisible();
  await page.keyboard.press('2');
  await expect(page.locator('.rack')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to the inn' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Leave for the front door' }).press('Enter');
  await expect(page.locator('.title')).toBeVisible();
});

test('the on-screen paws work with a pointer', async ({ page }) => {
  await openAt(page, 1, 1);
  await page.getByRole('button', { name: 'Play in Paw Mode' }).click();
  const smile = page.locator('[data-pad=smile]');
  await smile.hover();
  await page.mouse.down();
  await expect(smile).toHaveClass(/lit/);
  await page.mouse.up();
  await expect(smile).not.toHaveClass(/lit/);
});

test('Space still breathes after a button was clicked, and still presses a button reached by Tab', async ({ page }) => {
  await openAt(page, 1, 4);
  await page.getByRole('button', { name: 'Play in Paw Mode' }).click();
  await page.locator('.knock').click();
  await page.locator('.key[data-room=moon]').click();
  await expect(page.locator('.note')).toBeVisible();
  await page.locator('.bed[data-guest=pip]').click();
  const breath = page.locator('[data-pad=breath]');
  await page.keyboard.down('Space');
  await expect(breath).toHaveClass(/lit/);
  await page.keyboard.up('Space');
  await page.getByRole('button', { name: 'Pause' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('a damaged save does not stop the inn from opening', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('copycat-inn', '{"version":1,"nights":'));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play in Paw Mode' })).toBeVisible({ timeout: 30_000 });
});

for (const [width, height] of [[1024, 640], [2560, 1440], [390, 800]] as const) {
  test(`nothing important leaves the window at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openAt(page, 1, 4);
    const inside = async (selector: string): Promise<void> => {
      // Entrance animations start slightly outside the resting place.
      await page.locator(selector).first().evaluate((el) => Promise.allSettled(el.getAnimations().map((a) => a.finished)));
      const box = (await page.locator(selector).first().boundingBox())!;
      expect(box.x, selector).toBeGreaterThanOrEqual(0);
      expect(box.y, selector).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, selector).toBeLessThanOrEqual(width);
      expect(box.y + box.height, selector).toBeLessThanOrEqual(height);
    };
    await inside('.title-col');
    await page.getByRole('button', { name: 'Snow Day' }).click();
    await inside('.study-card');
    const card = (await page.locator('.study-card').boundingBox())!;
    // The snow keeps the right 60% of a wide window, and the upper half of a narrow one.
    if (width > 700) expect(card.x + card.width).toBeLessThanOrEqual(width * 0.4);
    else expect(card.y).toBeGreaterThan(height * 0.5);
    await page.getByRole('button', { name: 'Front door' }).click();
    await page.getByRole('button', { name: 'Play in Paw Mode' }).click();
    await page.locator('.knock').click();
    for (const s of ['.cluster', '.corner', '.badge', '.rack']) await inside(s);
    await page.locator('.key[data-room=moon]').click();
    await expect(page.locator('.note')).toBeVisible();
    for (const s of ['.note', '.pads']) await inside(s);
  });
}
