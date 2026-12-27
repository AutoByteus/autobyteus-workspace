/**
 * A bound run's lifecycle as its observer sees it, built only by `ObservedRunLifecycle`.
 *
 * `ATTACHED`: at the start of the report, and again when a run that failed works again (before that `WORKING`).
 * `WORKING` / `WAITING` (autobyteus-732): the run is (or is no longer) doing work: an agent whose status is `running`, a
 * team with a leaf member `running`. Sent on change, and `WORKING` right after `ATTACHED` when the run is already working.
 * `FAILED`: a failure, once each; the report goes on after it. `TERMINATED`: the last one.
 * `AGENT_AT_REST` (autobyteus-98): one agent of the run stopped working, background tasks included; once on that change,
 * after a `FAILED` of the same status.
 *
 * `MEMBERS` (autobyteus-87): a Team run's members now, as it follows its definition. Sent before the first `ATTACHED`,
 * and after every membership change.
 */
export type ObservedRunLifecyclePhase = "ATTACHED" | "WORKING" | "WAITING" | "TERMINATED" | "FAILED" | "AGENT_AT_REST";

type ObservedRun = {
  /** Which kind of run this is: a standalone agent run or a team run. */
  runtimeSubject: "AGENT_RUN" | "TEAM_RUN";
  runId: string;
  occurredAt: string;
};

export type ObservedTeamMember = Readonly<{ memberAddress: string; agentRunId: string }>;

export type ObservedRunLifecycleEvent = ObservedRun & (
  | { phase: ObservedRunLifecyclePhase; errorMessage?: string | null }
  | {
    phase: "MEMBERS";
    members: readonly ObservedTeamMember[];
    /** Members the definition removed, with the address each had. */
    formerMembers: readonly ObservedTeamMember[];
  }
);
