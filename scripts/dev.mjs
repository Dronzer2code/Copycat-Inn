// Development: the backend on 4173 and Vite with hot reload on 5173, in one process with one Ctrl+C.
import { join } from 'node:path';
import { createServer } from 'vite';
import { createApp, HOST } from '../server/app.ts';
import { readKey } from '../server/key.ts';
import { loadSmartSpectra, sdkVersion } from '../server/sdk.ts';
import { onShutdown } from '../server/shutdown.ts';

const root = join(import.meta.dirname, '..');
const apiPort = Number(process.env.PORT ?? 4173);
const webPort = 5173;

const app = createApp({
  key: readKey(root),
  distDir: join(root, 'dist'),
  checkDir: join(root, 'qa'),
  load: loadSmartSpectra,
  sdkVersion: sdkVersion(),
  devOrigins: [`http://${HOST}:${webPort}`, `http://localhost:${webPort}`],
});
await app.listen(apiPort);

const target = `http://${HOST}:${apiPort}`;
const vite = await createServer({
  root,
  // The backend does the same for the built game.
  plugins: [{
    name: 'signal-check',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (/^\/\?(.*&)?check=signals(&|$)/.test(req.url ?? '')) req.url = '/check.html';
        next();
      });
    },
  }],
  server: {
    host: HOST,
    port: webPort,
    strictPort: true,
    proxy: {
      '/api': { target, changeOrigin: true },
      '/signals': { target: target.replace('http', 'ws'), ws: true, changeOrigin: true },
    },
  },
});
await vite.listen();
onShutdown(async () => {
  await app.close();
  await vite.close();
});
console.log(`Backend ${target}`);
vite.printUrls();
