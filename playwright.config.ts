import { defineConfig } from '@playwright/test';
import { FAKE_CAMERA } from './tests/e2e/fake-camera.ts';

const PORT = 4199;
/** Tests another build than dist/, for example while a game is open from there: `vite build --outDir qa/dist`, then E2E_DIST=qa/dist. */
const OTHER_DIST = process.env['E2E_DIST'];

/** Runs the real server over the built page: `vite build` first, then `npx playwright test`. */
export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/fake-camera.ts',
  outputDir: 'test-results',
  timeout: 90_000,
  expect: { timeout: 8_000 },
  // One browser at a time: the game is heavy on memory, and the camera backend allows one session.
  workers: 1,
  fullyParallel: false,
  reporter: 'list',
  webServer: {
    command: OTHER_DIST ? 'node tests/e2e/serve-dist.ts' : 'node server/main.ts',
    url: `http://127.0.0.1:${PORT}/api/health`,
    env: { PORT: String(PORT), ...(OTHER_DIST ? { E2E_DIST: OTHER_DIST } : {}) },
    reuseExistingServer: false,
    timeout: 20_000,
  },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: 'msedge',
    viewport: { width: 1280, height: 720 },
    screenshot: 'only-on-failure',
    launchOptions: {
      // A small generated video replaces the webcam. No test may ever open the real one.
      args: [
        '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${FAKE_CAMERA}`,
        '--use-fake-ui-for-media-stream', '--mute-audio',
      ],
    },
  },
});
