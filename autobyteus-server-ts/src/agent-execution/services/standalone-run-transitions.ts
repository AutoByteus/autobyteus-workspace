import { PreviousRuntimeReleasePendingError } from "../errors.js";
import type { AgentRunManager } from "./agent-run-manager.js";

/** Upper bound a send waits for a previous runtime to finish stopping (QR-001); AGY's own stop deadline is 5 s. */
const PREVIOUS_RUNTIME_RELEASE_WAIT_MS = 30_000;

/** One activation, account move or runtime switch at a time per standalone run. */
export class StandaloneRunTransitions {
  private readonly transitionLanes = new Map<string, Promise<void>>();

  /**
   * Waits a bounded time for the exact release of a runtime that went offline (for example after an
   * Antigravity interrupt). On timeout the release keeps running; a later activation joins it.
   */
  async awaitPreviousRuntimeRelease(runId: string, manager: AgentRunManager): Promise<void> {
    const release = manager.releaseRetiredRun(runId);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new PreviousRuntimeReleasePendingError(
        new Error(`Previous runtime release did not finish within ${PREVIOUS_RUNTIME_RELEASE_WAIT_MS} ms.`),
      )), PREVIOUS_RUNTIME_RELEASE_WAIT_MS);
    });
    try {
      await Promise.race([release, timeout]);
    } catch (error) {
      // The release outlives a timed-out wait; its later failure is reported by the next attempt.
      void release.catch(() => undefined);
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  async run<T>(runId: string, operation: () => Promise<T>): Promise<T> {
    const previous = this.transitionLanes.get(runId) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => { release = resolve; });
    const tail = previous.then(() => current);
    this.transitionLanes.set(runId, tail);
    await previous;
    try {
      return await operation();
    } finally {
      release();
      if (this.transitionLanes.get(runId) === tail) this.transitionLanes.delete(runId);
    }
  }
}
