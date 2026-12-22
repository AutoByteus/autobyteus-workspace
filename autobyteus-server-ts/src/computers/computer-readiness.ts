import type { ComputerDocker } from "./computer-docker.js";
import { ComputerRefusal } from "./computer-refusal.js";

/** Chromium's debugging endpoint inside a computer (not published: the agent drives the browser from inside). */
export const CDP_VERSION_URL = "http://127.0.0.1:9222/json/version";
/** How long a new computer's Chromium may take to answer (a plain computer is ready in seconds, QR-001 asks ≤ 30 s). */
export const BROWSER_READY_DEADLINE_MS = 60_000;
const RETRY_PAUSE_MS = 500;

/**
 * Waits until Chromium's debugging port answers inside a computer (REQ-004): `curl` to its version endpoint over
 * `docker exec`, until the answer names a `webSocketDebuggerUrl`. A miss by the deadline is `COMPUTER_START_FAILED`.
 * `signal` ends the wait at once with its reason (a kept computer's start that was ended, autobyteus-808 C-B).
 */
export class ComputerReadiness {
  constructor(private readonly deps: Readonly<{
    docker: Pick<ComputerDocker, "exec">;
    now?: () => number;
    sleep?: (ms: number) => Promise<void>;
  }>) {}

  async waitForBrowser(computerId: string, deadlineMs: number = BROWSER_READY_DEADLINE_MS, signal?: AbortSignal): Promise<void> {
    const now = this.deps.now ?? Date.now;
    const sleep = this.deps.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
    const deadlineAt = now() + deadlineMs;
    for (;;) {
      signal?.throwIfAborted();
      const answer = await this.deps.docker.exec(computerId, ["curl", "-s", "-m", "2", CDP_VERSION_URL], { timeoutMs: 10_000 });
      if (answer.exitCode === 0 && answer.stdout.includes("webSocketDebuggerUrl")) return;
      if (now() >= deadlineAt) {
        throw new ComputerRefusal("COMPUTER_START_FAILED",
          `Chromium did not start in the computer within ${Math.round(deadlineMs / 1000)} seconds.`);
      }
      await sleep(RETRY_PAUSE_MS);
    }
  }
}
