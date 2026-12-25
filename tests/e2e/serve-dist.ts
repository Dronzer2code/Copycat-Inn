/** Serves another build than dist/ with the real server code, and without the key: no test needs it. */
import { join } from 'node:path';
import { createApp } from '../../server/app.ts';
import { loadSmartSpectra } from '../../server/sdk.ts';

const root = join(import.meta.dirname, '../..');
const app = createApp({
  key: null, distDir: join(root, process.env['E2E_DIST'] ?? 'dist'), checkDir: join(root, 'qa'), load: loadSmartSpectra, sdkVersion: 'e2e',
});
await app.listen(Number(process.env['PORT']));
