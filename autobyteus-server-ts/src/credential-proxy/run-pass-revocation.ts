import type { RunKeys } from "../secret-management/run-keys.js";
import type { RunPassRegistry } from "./run-pass-registry.js";

/** The one way a run's credentials end: at run release and when a run's activation fails. */
export interface RunPassRevocation {
  /**
   * Ends the run's pass with all its grants, integrations and provider relay, so its next call is refused, and drops
   * the keys the run kept (`RunKeys`). Idempotent.
   */
  revokeForRun(runId: string): void;
}

export class RegistryRunPassRevocation implements RunPassRevocation {
  constructor(
    private readonly passes: Pick<RunPassRegistry, "revoke">,
    private readonly runKeys: Pick<RunKeys, "release">,
  ) {}

  revokeForRun(runId: string): void {
    this.passes.revoke(runId);
    this.runKeys.release(runId);
  }
}
