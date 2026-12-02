export class ProcessShutdownTimeoutError extends Error {
  constructor(label: string, timeoutMs: number) {
    super(`${label} did not close within ${timeoutMs}ms.`);
    this.name = 'ProcessShutdownTimeoutError';
  }
}

export const closeWithinTimeout = async (
  close: () => Promise<void>,
  label: string,
  timeoutMs = 15_000,
): Promise<void> => {
  let timeout: NodeJS.Timeout | null = null;
  try {
    await Promise.race([
      close(),
      new Promise<never>((_resolve, reject) => {
        timeout = setTimeout(
          () => reject(new ProcessShutdownTimeoutError(label, timeoutMs)),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
};

const ignoreOutputErrors = (): void => {
  for (const stream of [process.stdout, process.stderr]) {
    stream.on('error', () => undefined);
  }
};

// Waits for Ctrl-C (SIGINT), SIGTERM or terminal close (SIGHUP), then runs `close`.
// `timeoutMs` is the budget of the whole shutdown. A command that closes something with its own
// budget (the engine controller's force-kill) passes a larger one, so that budget fires first.
//
// A closed terminal sends SIGHUP, can send it more than once, and makes every write to the
// terminal fail. So the SIGHUP listener stays until the process exits (a repeated SIGHUP never
// reaches the default action, which kills), and once the shutdown starts, write errors on
// stdout and stderr are ignored: a failed log line must not end the process before the engine's
// close and force-kill have finished.
export const waitForDevelopmentShutdown = (
  close: () => Promise<void>,
  timeoutMs = 15_000,
): Promise<void> => new Promise((resolve, reject) => {
  let closing = false;
  const shutdown = (): void => {
    if (closing) return;
    closing = true;
    ignoreOutputErrors();
    process.off('SIGINT', shutdown);
    process.off('SIGTERM', shutdown);
    void closeWithinTimeout(close, 'Application process', timeoutMs).then(resolve, (error) => {
      if (error instanceof ProcessShutdownTimeoutError) {
        console.error(error.message);
        process.exit(1);
      }
      reject(error);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  process.on('SIGHUP', shutdown);
});
