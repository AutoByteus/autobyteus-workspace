import type { ApplicationAgentBindingRecord } from "../../application-orchestration/domain/models.js";

/**
 * A bound run's lifecycle as its observer sees it. `WORKING` / `WAITING` (autobyteus-732): the run is (or is no longer)
 * doing work: an agent whose status is `running`, a team with a leaf member `running`. Sent on change, and `WORKING`
 * right after `ATTACHED` when the run is already working.
 */
export type ObservedRunLifecyclePhase = "ATTACHED" | "WORKING" | "WAITING" | "TERMINATED" | "FAILED";

export type ObservedRunLifecycleEvent = {
  runtimeSubject: ApplicationAgentBindingRecord["runtime"]["subject"];
  runId: string;
  phase: ObservedRunLifecyclePhase;
  occurredAt: string;
  errorMessage?: string | null;
};
