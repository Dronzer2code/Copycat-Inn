import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { CameraFailure } from '../../src/shared/contracts.ts';
import type { StubBackend } from './stub-backend.ts';
import { startStub } from './stub-backend.ts';
import { openAt, playNight, SPEED } from './player.ts';

let stub: StubBackend;
test.beforeEach(async ({ baseURL }) => { stub = await startStub(baseURL!); });
test.afterEach(() => stub.close());

async function toConsent(page: Page): Promise<void> {
  await page.goto(stub.url);
  await page.getByRole('button', { name: 'Play with my camera' }).click({ timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Before the camera wakes up' })).toBeVisible();
}
const agree = (page: Page): Promise<void> => page.getByRole('button', { name: 'Turn on my camera' }).click();
const badge = (page: Page) => page.getByRole('group', { name: 'Camera is on' });

async function throughSetup(page: Page): Promise<void> {
  await toConsent(page);
  await agree(page);
  await expect(page.getByRole('heading', { name: 'Now smile at Pip' })).toBeVisible({ timeout: 15_000 });
  stub.player.smile = true;
  await expect(page.locator('.night')).toBeVisible({ timeout: 20_000 });
  stub.player.smile = false;
}

test('nothing touches the camera before the player agrees', async ({ page }) => {
  await page.addInitScript(() => {
    const media = navigator.mediaDevices;
    const real = media.getUserMedia.bind(media);
    media.getUserMedia = (c) => { document.documentElement.dataset['asked'] = 'yes'; return real(c); };
  });
  await toConsent(page);
  for (const words of ['on this same computer', 'never saved', 'telemetry is off', 'about once a minute', 'AI summary service', 'Never video', 'Erase guestbook', 'not a medical device']) {
    await expect(page.locator('.consent')).toContainText(words);
  }
  await expect(page.locator('html')).not.toHaveAttribute('data-asked');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.locator('.title')).toBeVisible();
  expect(stub.sessions).toBe(0);
});

test('setup, a smile, the night, and Stop', async ({ page }) => {
  await throughSetup(page);
  expect(stub.frames).toBeGreaterThan(20);
  await expect(badge(page)).toBeVisible();

  await page.locator('.knock').click();
  await page.locator('.key[data-room=moon]').click();
  await expect(page.locator('.note')).toHaveAttribute('data-need', 'smile');
  stub.player.smile = true;
  await expect(page.locator('.note')).toHaveAttribute('data-need', 'breath', { timeout: 10_000 });
  stub.player.smile = false;

  stub.player.present = false;
  await expect(page.locator('.lost')).toBeVisible();
  stub.player.present = true;
  await expect(page.locator('.lost')).toBeHidden();

  await page.getByRole('button', { name: 'Stop camera' }).click();
  await expect(page.getByRole('heading', { name: 'The camera is off' })).toBeVisible();
  await expect(badge(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Carry on in Paw Mode' }).click();
  await expect(page.getByTestId('paw-label')).toBeVisible();
  await expect(page.locator('.bed[data-guest=pip]')).toHaveAttribute('data-phase', /awake|drowsy/);
});

test('Stop also works above the pause card', async ({ page }) => {
  await throughSetup(page);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Stop camera' }).click();
  await expect(page.getByRole('heading', { name: 'The camera is off' })).toBeVisible();
});

for (const [reason, title] of [
  ['auth', 'Presage did not accept the key'], ['unsupported', 'Camera play cannot run on this computer'], ['credits', 'The key has run out of credits'], ['low-fps', 'This computer is very busy'],
] as const) {
  test(`backend failure: ${reason}`, async ({ page }) => {
    // The shared contract has no code for an unsupported computer yet.
    stub.refuse = reason as CameraFailure;
    await toConsent(page);
    await agree(page);
    await expect(page.getByRole('heading', { name: title })).toBeVisible({ timeout: 15_000 });
    await expect(badge(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Play in Paw Mode' }).click();
    await expect(page.locator('.night')).toBeVisible();
  });
}

test('a lost connection keeps the night, and Retry brings the camera back', async ({ page }) => {
  await throughSetup(page);
  stub.drop();
  await expect(page.getByRole('heading', { name: 'The inn lost its line' })).toBeVisible();
  await page.getByRole('button', { name: 'Try the camera again' }).click();
  await expect(page.getByRole('heading', { name: 'Now smile at Pip' })).toBeVisible({ timeout: 15_000 });
  stub.player.smile = true;
  await expect(page.locator('.night')).toBeVisible({ timeout: 20_000 });
});

test('the pause card asks for consent, and Back returns to the paused night', async ({ page }) => {
  await openAt(page, 1, 1, stub.url);
  await page.getByRole('button', { name: 'Play in Paw Mode' }).click();
  await page.locator('.knock').click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Use my camera' }).click();
  await expect(page.getByRole('heading', { name: 'Before the camera wakes up' })).toBeVisible();
  await expect(page.getByTestId('paw-label')).toBeVisible();
  await page.getByRole('button', { name: 'Back to the night' }).click();
  await expect(page.getByRole('heading', { name: 'Taking a breather' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to the inn' }).click();
  await expect(page.locator('.rack')).toBeVisible();
  expect(stub.sessions).toBe(0);
});

test('Lights Out reaches morning even when the camera never finds the player', async ({ page }) => {
  await openAt(page, 1, SPEED, stub.url);
  await page.getByRole('button', { name: 'Play in Paw Mode' }).click();
  await playNight(page, ['quilt', 'moon', 'hearth']);
  await page.keyboard.press('Escape');
  stub.player.present = false;
  await page.getByRole('button', { name: 'Use my camera' }).click();
  await agree(page);
  await expect(page.getByRole('heading', { name: 'Let the inn see you' })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Start anyway' }).click({ timeout: 25_000 });
  await expect(page.locator('.lights')).toContainText('cannot see you just now');
  await expect(page.locator('.morning-card')).toBeVisible({ timeout: 25_000 });
  // The camera never read a breath, so it gets no credit for the hills.
  await expect(page.locator('.morning-card')).toContainText('the breathing you did with your paws');
});

test('a breath that cannot be read is asked for, not made up', async ({ page }) => {
  stub.player.chest = false;
  await toConsent(page);
  await agree(page);
  await expect(page.getByRole('heading', { name: 'Now smile at Pip' })).toBeVisible({ timeout: 15_000 });
  stub.player.smile = true;
  await page.getByRole('button', { name: 'Skip this step' }).click({ timeout: 25_000 });
  await page.locator('.knock').click({ timeout: 15_000 });
  await page.locator('.key[data-room=moon]').click();
  await expect(page.locator('.note')).toHaveAttribute('data-need', 'smile');
  await expect(page.locator('.lost')).toBeHidden();
  await expect(page.locator('.note')).toHaveAttribute('data-need', 'breath', { timeout: 15_000 });
  await expect(page.locator('.lost')).toBeVisible();
  await expect(page.locator('.lost')).toContainText(/shoulders/i);
  stub.player.chest = true;
  await expect(page.locator('.lost')).toBeHidden({ timeout: 25_000 });
});

test('a hidden tab stops the camera, says so, and one press resumes', async ({ page }) => {
  await throughSetup(page);
  const hide = (hidden: boolean): Promise<void> => page.evaluate((v) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => v });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await hide(true);
  await expect(page.getByText('You were away for a while')).toBeVisible({ timeout: 14_000 });
  await expect(badge(page)).toHaveCount(0);
  await hide(false);
  const back = page.getByRole('button', { name: 'Turn the camera back on' });
  await expect(back).toBeFocused();
  await back.click();
  await expect(badge(page)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Before the camera wakes up' })).toHaveCount(0);
  await expect.poll(() => stub.sessions).toBe(2);
});

test('a crash in the game turns the camera off', async ({ page }) => {
  await throughSetup(page);
  await page.evaluate(() => {
    const broken = (): never => { throw new Error('test crash'); };
    WebGL2RenderingContext.prototype.drawElements = broken;
    WebGL2RenderingContext.prototype.drawArrays = broken;
    WebGL2RenderingContext.prototype.drawElementsInstanced = broken;
  });
  await expect(page.getByText('Something tripped in the hallway')).toBeVisible();
  await expect(badge(page)).toHaveCount(0);
  const seen = stub.frames;
  await page.waitForTimeout(700);
  expect(stub.frames - seen).toBeLessThan(5);
});

test('a browser that cannot share frames is told so before consent', async ({ page }) => {
  await page.addInitScript(() => { delete (globalThis as { MediaStreamTrackProcessor?: unknown }).MediaStreamTrackProcessor; });
  await page.goto(stub.url);
  const play = page.getByRole('button', { name: 'Play with my camera' });
  await expect(play).toContainText('needs Chrome or Edge', { timeout: 30_000 });
  await play.click();
  await expect(page.getByRole('heading', { name: 'Camera play needs Chrome or Edge' })).toBeVisible();
  await expect(page.locator('.consent')).toHaveCount(0);
  await page.getByRole('dialog').getByRole('button', { name: 'Play in Paw Mode' }).click();
  await expect(page.locator('.night')).toBeVisible();
});

test('a camera that opens but stays dark is explained', async ({ page }) => {
  // A canvas nobody draws on never produces a frame.
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => {
      const canvas = document.createElement('canvas');
      canvas.getContext('2d');
      return Promise.resolve(canvas.captureStream(0));
    };
  });
  await toConsent(page);
  await agree(page);
  await expect(page.getByRole('heading', { name: 'The camera stopped before sending a picture' })).toBeVisible({ timeout: 20_000 });
});

test('a missing key is explained before and after asking', async ({ page }) => {
  stub.hasKey = false;
  await toConsent(page);
  await expect(page.getByText('No Presage API key was found')).toBeVisible();
  await agree(page);
  await expect(page.getByRole('heading', { name: 'The key is missing' })).toBeVisible();
});

for (const [name, title] of [
  ['NotAllowedError', 'The camera is not allowed'], ['NotFoundError', 'No camera found'], ['NotReadableError', 'The camera is busy'],
] as const) {
  test(`browser says ${name}`, async ({ page }) => {
    await page.addInitScript((n) => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('test', n));
    }, name);
    await toConsent(page);
    await agree(page);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try the camera again' })).toBeFocused();
    await page.getByRole('button', { name: 'Leave for the front door' }).click();
    await expect(page.locator('.title')).toBeVisible();
  });
}
