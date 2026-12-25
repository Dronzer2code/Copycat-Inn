/** Runs `close` once on any stop signal, then exits even if a native thread refuses to finish. */
export function onShutdown(close: () => Promise<void>, limitMs = 8_000): void {
  let closing = false;
  const stop = (): void => {
    if (closing) return;
    closing = true;
    setTimeout(() => process.exit(1), limitMs).unref();
    close().then(() => process.exit(0), () => process.exit(1));
  };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'] as const) process.on(signal, stop);
  // scripts and tests can stop a child cleanly on Windows, where kill() sends no signal.
  process.on('message', (message) => { if (message === 'shutdown') stop(); });
  // The supervisor is gone, for example closed by force. Never leave a camera session behind.
  process.on('disconnect', stop);
}
