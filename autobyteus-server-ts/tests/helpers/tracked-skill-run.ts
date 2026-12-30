import { vi } from "vitest";
import { RunSkillTracker } from "../../src/skill-update-notices/services/run-skill-tracker.js";

/**
 * Publishes a run and resolves once its skill tracking is done (its skills and seen versions are known). Production never
 * waits for it on publication, so the wait is the tracker's own promise, read through a spy that passes every call on.
 */
export const runTracked = async (publish: () => void): Promise<void> => {
  const trackRun = vi.spyOn(RunSkillTracker.prototype, "trackRun");
  try {
    publish();
    await trackRun.mock.results.at(-1)!.value;
  } finally {
    trackRun.mockRestore();
  }
};
