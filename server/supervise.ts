/** Keeps one server process alive. A crash after it was ready brings a new one; a clean exit or a failed start ends it all. */
import type { ChildProcess } from 'node:child_process';

export interface SuperviseOptions {
  /** Called once, when the first server is listening. */
  onReady?: () => void;
  /** Gives up after this many crashes within `windowMs`. */
  maxCrashes?: number;
  windowMs?: number;
  log?: (line: string) => void;
  exit?: (code: number) => void;
}

export function supervise(start: () => ChildProcess, options: SuperviseOptions = {}): { stop(): void } {
  const { maxCrashes = 5, windowMs = 60_000, log = (line) => console.log(line), exit = (code) => process.exit(code) } = options;
  let child: ChildProcess;
  let stopping = false;
  let opened = false;
  let crashes: number[] = [];

  const run = (): void => {
    let ready = false;
    child = start();
    child.on('message', (message) => {
      if (message !== 'ready') return;
      ready = true;
      if (!opened) options.onReady?.();
      opened = true;
    });
    child.on('exit', (code) => {
      if (stopping || code === 0 || !ready) return exit(stopping ? 0 : code ?? 1);
      const now = Date.now();
      crashes = [...crashes.filter((at) => now - at < windowMs), now];
      if (crashes.length > maxCrashes) {
        log('The camera part keeps crashing. Start the inn again, or play in Paw Mode.');
        return exit(1);
      }
      log('The camera part crashed. The inn is open again: press Retry in the game.');
      run();
    });
  };
  const stop = (): void => {
    if (stopping) return;
    stopping = true;
    if (child.connected) child.send('shutdown');
  };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'] as const) process.on(signal, stop);
  process.on('message', (message) => { if (message === 'shutdown') stop(); });
  run();
  return { stop };
}
