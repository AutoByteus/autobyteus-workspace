/**
 * A bound run's lifecycle as its observer sees it. `WORKING` / `WAITING` (autobyteus-732): the run is (or is no longer)
 * doing work: an agent whose status is `running`, a team with a leaf member `running`. Sent on change, and `WORKING`
 * right after `ATTACHED` when the run is already working.
 *
 * `MEMBERS` (autobyteus-87): a Team run's members now, as it follows its definition. Sent before `ATTACHED`, and after
 * every membership change.
 */
export type ObservedRunLifecyclePhase = "ATTACHED" | "WORKING" | "WAITING" | "TERMINATED" | "FAILED";

type ObservedRun = {
  /** Which kind of run this is: a standalone agent run or a team run. */
  runtimeSubject: "AGENT_RUN" | "TEAM_RUN";
  runId: string;
  occurredAt: string;
};

export type ObservedRunLifecycleEvent = ObservedRun & (
  | { phase: ObservedRunLifecyclePhase; errorMessage?: string | null }
  | {
    phase: "MEMBERS";
    members: readonly Readonly<{ memberAddress: string; agentRunId: string }>[];
    /** Runs of members the definition removed. */
    formerMemberRunIds: readonly string[];
  }
);
