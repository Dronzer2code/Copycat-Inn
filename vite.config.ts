import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'es2023',
    // Real files instead of data: URLs keep the page inside the strict Content-Security-Policy.
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
    // check.html is the owner's signal check, served at /?check=signals.
    rolldownOptions: { input: ['index.html', 'check.html'] },
  },
  // Vitest reads this too. Playwright owns tests/e2e.
  test: { environment: 'node', include: ['tests/**/*.test.ts'], exclude: ['tests/e2e/**', 'node_modules/**'] },
} as Parameters<typeof defineConfig>[0]);
