export type CodexThreadStartupGateStatus = "pending" | "ready" | "failed";

export type CodexThreadStartupGate = {
  status: CodexThreadStartupGateStatus;
  waitForReady: Promise<void>;
  resolveReady: () => void;
  rejectReady: (error: Error) => void;
};

export const createCodexThreadStartupGate = (): CodexThreadStartupGate => {
  const control = {
    resolve: () => {},
    reject: (_error: Error) => {},
  };
  const state = {
    status: "pending" as CodexThreadStartupGateStatus,
    waitForReady: Promise.resolve(),
    resolveReady: () => control.resolve(),
    rejectReady: (error: Error) => control.reject(error),
  };
  state.waitForReady = new Promise<void>((resolve, reject) => {
    control.resolve = () => {
      if (state.status !== "pending") {
        return;
      }
      state.status = "ready";
      resolve();
    };
    control.reject = (error: Error) => {
      if (state.status !== "pending") {
        return;
      }
      state.status = "failed";
      reject(error);
    };
  });
  void state.waitForReady.catch(() => {});
  return state;
};

const STARTUP_READY_TIMEOUT_MS = 60_000;

/** Waits until the gate is ready, for at most a minute; a gate that failed or stays pending rejects. */
export const awaitCodexThreadStartupReady = async (gate: CodexThreadStartupGate, runId: string): Promise<void> => {
  if (gate.status === "ready") {
    return;
  }

  let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
  try {
    await Promise.race([
      gate.waitForReady,
      new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => {
          reject(
            new Error(
              `Codex thread '${runId}' did not reach startup-ready state within ${String(STARTUP_READY_TIMEOUT_MS)}ms.`,
            ),
          );
        }, STARTUP_READY_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
    }
  }
};
