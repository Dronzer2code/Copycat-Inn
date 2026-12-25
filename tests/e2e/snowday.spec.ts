import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openAt } from './player.ts';

/** 5 minutes of focus take 15 seconds, a minute of break takes 3. */
const FAST = 20;
const what = (page: Page) => page.locator('.study-card h2');
const time = async (page: Page): Promise<string> => (await page.locator('.study-card .time').innerText()).replace(/\s/g, '');

async function open(page: Page, speed = FAST): Promise<void> {
  await openAt(page, 1, speed);
  await page.getByRole('button', { name: 'Snow Day' }).click();
  await expect(what(page)).toHaveText('Snow Day');
}

async function set(page: Page, focus: number, pause: number, rounds: number): Promise<void> {
  for (const [name, goal] of [['Focus', focus], ['Short break', pause], ['Rounds', rounds]] as const) {
    const row = page.getByRole('group', { name });
    for (;;) {
      const now = parseInt(await row.locator('output').innerText(), 10);
      if (now === goal) break;
      await row.getByRole('button', { name: now > goal ? 'Less' : 'More' }).click();
      await expect(row.locator('output')).not.toHaveText(new RegExp(`^${now}( |$)`));
    }
  }
}

test('a whole session: focus, pause, break, focus, summary', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await open(page);
  await set(page, 5, 1, 2);
  await expect(page.locator('.study-card')).toContainText('11 min in all');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(what(page)).toHaveText('Focus 1 of 2');
  await expect(page).toHaveTitle(/^[0-4]:\d\d Focus$/);
  // No signals of any kind, and nothing to click in the snow.
  await expect(page.getByTestId('paw-label')).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Camera is on' })).toHaveCount(0);
  await page.mouse.move(900, 450);
  await page.mouse.click(900, 450);
  expect(await page.locator('#world').evaluate((el) => el.style.cursor)).toBe('');

  // The Start button was clicked with a pointer, so Space belongs to the timer.
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
  await expect(page).toHaveTitle(/Paused$/);
  const stopped = await time(page);
  await page.waitForTimeout(700);
  expect(await time(page)).toBe(stopped);
  await page.keyboard.press('Space');

  await expect(what(page)).toHaveText('Break', { timeout: 20_000 });
  await expect(page).toHaveTitle(/Break$/);
  await expect(what(page)).toHaveText('Focus 2 of 2');
  await expect(page.locator('.study-card')).toContainText('2 rounds, 10 minutes. The snowman thanks you.', { timeout: 20_000 });
  await expect(page.locator('.study-card')).toContainText('2 focus rounds today');
  await expect(page.locator('.toast')).toHaveCount(0);

  await page.getByRole('button', { name: 'Again' }).click();
  await expect(page.getByRole('group', { name: 'Focus' }).locator('output')).toHaveText('5 min');
  await page.getByRole('button', { name: 'Front door' }).click();
  await expect(page.locator('.title')).toBeVisible();
  await expect(page).toHaveTitle('Copycat Inn');
  expect(errors).toEqual([]);
});

test('the controls fade away, and a first click only brings them back', async ({ page }) => {
  await open(page, 1);
  await page.getByRole('button', { name: 'Start' }).click();
  const skip = (await page.getByRole('button', { name: 'Skip' }).boundingBox())!;
  await expect(page.locator('.mini')).toHaveCSS('opacity', '0');
  await expect(page.locator('.study-card')).toHaveCSS('opacity', '0', { timeout: 9000 });
  await expect(page.locator('.mini')).toHaveCSS('opacity', '1');
  await page.locator('.snowday').evaluate((el, at) => {
    // A tap has no pointer move before it.
    const target = document.elementFromPoint(at.x, at.y)!;
    if (el.querySelector('.study-card')!.contains(target)) throw new Error('A faded control can still be pressed');
    target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: at.x, clientY: at.y }));
  }, { x: skip.x + skip.width / 2, y: skip.y + skip.height / 2 });
  await expect(page.locator('.study-card')).toHaveCSS('opacity', '1');
  await expect(what(page)).toHaveText('Focus 1 of 4');

  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Stop in the middle?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Keep going' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'End', exact: true }).click();
  await page.getByRole('button', { name: 'End the session' }).click();
  await expect(what(page)).toHaveText('Snow Day');
});

test('the volume and M follow the sound settings', async ({ page }) => {
  await open(page, 1);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('button', { name: 'Turn the sound on' })).toBeVisible();
  await page.keyboard.press('m');
  await expect(page.getByRole('button', { name: 'Mute' })).toBeVisible();
  const slider = page.getByRole('slider', { name: 'Music volume' });
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('55');
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
  const settings = await page.evaluate(() => (JSON.parse(localStorage.getItem('copycat-inn')!) as { settings: unknown }).settings);
  expect(settings).toMatchObject({ muted: false, volume: 0.55 });
});

test('goes on in a hidden tab without animation frames', async ({ page }) => {
  await page.addInitScript(() => {
    // Like a real hidden tab: frames wait until it is shown again.
    const real = window.requestAnimationFrame.bind(window);
    const waiting: FrameRequestCallback[] = [];
    let hidden = false;
    window.requestAnimationFrame = (fn) => (hidden ? waiting.push(fn) : real(fn));
    Object.defineProperty(document, 'hidden', { get: () => hidden });
    (window as unknown as { hide: (v: boolean) => void }).hide = (v) => {
      hidden = v;
      document.dispatchEvent(new Event('visibilitychange'));
      if (!v) for (const fn of waiting.splice(0)) real(fn);
    };
  });
  const hide = (v: boolean): Promise<void> => page.evaluate((x) => (window as unknown as { hide: (v: boolean) => void }).hide(x), v);
  await open(page);
  await set(page, 5, 5, 2);
  await page.getByRole('button', { name: 'Start' }).click();
  await hide(true);
  await expect(page).toHaveTitle(/Break$/, { timeout: 20_000 });
  await hide(false);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(what(page)).toHaveText('Break');
  // A break ends without a question.
  await page.keyboard.press('Escape');
  await expect(page.locator('.study-card')).toContainText('1 round, 5 minutes. The snowman thanks you.');
});

test('a reload offers to carry on, and a sleeping computer is welcomed back', async ({ page }) => {
  await page.addInitScript(() => {
    const real = Date.now.bind(Date);
    const w = window as unknown as { sleptMs: number };
    w.sleptMs = 0;
    Date.now = () => real() + w.sleptMs;
  });
  await open(page, 1);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(what(page)).toHaveText('Focus 1 of 4');
  await page.reload();
  await expect(what(page)).toHaveText('Back in the snow?', { timeout: 30_000 });
  await expect(page.locator('.study-card')).toContainText(/The clock kept going\. 24:\d\d left of focus 1 of 4\./);
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(what(page)).toHaveText('Focus 1 of 4');
  await expect(page).toHaveTitle(/^24:\d\d Focus$/);

  await page.evaluate(() => { (window as unknown as { sleptMs: number }).sleptMs = 3 * 3600_000; });
  await expect(what(page)).toHaveText('Break');
  await expect(page.locator('.study-card')).toContainText('Welcome back.');
  await expect(page).toHaveTitle('5:00 Paused');
  await page.locator('.study-card').getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveTitle(/^4:\d\d Break$/);
});
