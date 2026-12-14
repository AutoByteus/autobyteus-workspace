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
