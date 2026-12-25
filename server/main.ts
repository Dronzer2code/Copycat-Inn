import { fork, spawn } from 'node:child_process';
import { join } from 'node:path';
import { createApp, HOST } from './app.ts';
import { readKey } from './key.ts';
import { loadSmartSpectra, sdkVersion } from './sdk.ts';
import { onShutdown } from './shutdown.ts';
import { supervise } from './supervise.ts';

const root = join(import.meta.dirname, '..');
const port = Number(process.env['PORT'] ?? 4173);
const url = `http://${HOST}:${port}/`;

function openBrowser(): void {
  const [command, args]: [string, string[]] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  spawn(command, args, { stdio: 'ignore', detached: true, windowsHide: true })
    .on('error', () => console.log(`Open ${url} in Chrome or Edge.`))
    .unref();
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT must be a number from 1 to 65535.');
  process.exit(1);
}

// The native SDK can abort its whole process. It runs in a child, so the inn comes back by itself.
if (process.env['INN_CHILD'] === '1') {
  await serve();
} else {
  supervise(() => fork(import.meta.filename, [], { env: { ...process.env, INN_CHILD: '1' } }), {
    onReady: () => {
      console.log(`Copycat Inn is open at ${url}`);
      if (!readKey(root)) console.log('No Presage key found, so only Paw Mode will work. Put PRESAGE_API_KEY=... in .env to use the camera.');
      console.log('Press Ctrl+C to stop.');
      if (process.argv.includes('--open')) openBrowser();
    },
  });
}

async function serve(): Promise<void> {
  const app = createApp({
    key: readKey(root), distDir: join(root, 'dist'), checkDir: join(root, 'qa'), load: loadSmartSpectra, sdkVersion: sdkVersion(),
  });
  try {
    await app.listen(port);
  } catch (error) {
    const busy = (error as NodeJS.ErrnoException).code === 'EADDRINUSE';
    console.error(busy ? `Port ${port} is in use. Close the other copy, or set PORT to another number.` : `Could not start: ${String(error)}`);
    process.exit(1);
  }
  onShutdown(() => app.close());
  process.send?.('ready');
  setInterval(() => process.send?.('alive'), 1000).unref();
}
