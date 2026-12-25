/**
 * Keeps one server process alive. The native SDK can abort the process, and it can also block it for good inside a call
 * (both seen live on 2026-12-25). Either brings a new process; a clean exit or a failed start ends it all.
 */
import type { ChildProcess } from 'node:child_process';

export interface SuperviseOptions {
  /** Called once, when the first server is listening. */
  onReady?: () => void;
  /** Gives up after this many crashes within `windowMs`. */
  maxCrashes?: number;
  windowMs?: number;
  /** A ready process that sends no message for this long is frozen. Starting the SDK blocks it for 2 to 3 s. */
  silenceMs?: number;
  log?: (line: string) => void;
  exit?: (code: number) => void;
}

export function supervise(start: () => ChildProcess, options: SuperviseOptions = {}): { stop(): void } {
  const { maxCrashes = 5, windowMs = 60_000, silenceMs = 8_000, log = (line) => console.log(line), exit = (code) => process.exit(code) } = options;
  let child: ChildProcess;
  let stopping = false;
  let opened = false;
  let crashes: number[] = [];

  const run = (): void => {
    let ready = false;
    const own = start();
    child = own;
    let heard = Date.now();
    let checked = heard;
    const every = Math.min(1000, silenceMs / 4);
    const watch = setInterval(() => {
      const now = Date.now();
      // After sleep both processes wake together, so silence only counts while this one was running.
      if (now - checked > every + silenceMs / 2) heard = now;
      checked = now;
      if (ready && now - heard > silenceMs) own.kill('SIGKILL');
    }, every);
    own.on('message', (message) => {
      heard = Date.now();
      if (message !== 'ready') return;
      ready = true;
      if (!opened) options.onReady?.();
      opened = true;
    });
    own.on('exit', (code) => {
      clearInterval(watch);
      if (stopping || code === 0 || !ready) return exit(stopping ? 0 : code ?? 1);
      const now = Date.now();
      crashes = [...crashes.filter((at) => now - at < windowMs), now];
      if (crashes.length > maxCrashes) {
        log('The camera part keeps failing. Start the inn again, or play in Paw Mode.');
        return exit(1);
      }
      log('The camera part stopped working and was restarted. Press Retry in the game.');
      run();
    });
  };
  const stop = (): void => {
    if (stopping) return;
    stopping = true;
    if (child.connected) child.send('shutdown');
    // A frozen process cannot answer.
    setTimeout(() => child.kill('SIGKILL'), 10_000).unref();
  };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'] as const) process.on(signal, stop);
  process.on('message', (message) => { if (message === 'shutdown') stop(); });
  run();
  return { stop };
}
