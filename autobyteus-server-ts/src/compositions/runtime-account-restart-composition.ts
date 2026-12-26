import type { OrgContainerPort } from "../agent-collaboration/domain/org-container-port.js";
import { createAgentOrgRootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import { getActiveCollaborationRootDirectory } from "../agent-collaboration/execution/services/active-collaboration-root-directory.js";
import type { RunningAgents } from "../agent-collaboration/running/running-agents.js";
import { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import type { TurnFailureClaims } from "../agent-execution/turn-failures/turn-failure-claims.js";
import { AgentMemoryLocationService } from "../agent-memory/services/agent-memory-location-service.js";
import { LimitStoppedRuns } from "../restart-resume/limit-stopped-runs.js";
import type { RootHistory } from "../restart-resume/root-history.js";
import { RuntimeAccountRestart } from "../restart-resume/runtime-account-restart.js";
import type { RunWaker } from "../restart-resume/run-waker.js";
import type { RuntimeAccounts } from "../runtime-management/runtime-accounts/runtime-accounts.js";
import { createRunFailureFacts } from "./run-failure-facts.js";

/**
 * The process's account restart (autobyteus-959): it stops the runs a change of account made outdated, and continues
 * those that were working or had stopped at the usage limit. `accounts` tells it when a reading made runs outdated; the
 * account actions and the status service call it themselves.
 */
export const composeRuntimeAccountRestart = (input: Readonly<{
  accounts: RuntimeAccounts;
  memoryDir: string;
  /** Stops a run through its owner; `false` when it could not be stopped. */
  stop: (agentRunId: string) => Promise<boolean>;
  running: Pick<RunningAgents, "isOutsideCollaboration">;
  /** The runs the history has, among which the usage-limit runs are looked for. */
  history: Pick<RootHistory, "present">;
  /** The Org containers: a unit is woken through its Org. */
  containers: Pick<OrgContainerPort, "containedInOf">;
  waker: Pick<RunWaker, "wake">;
  claims: Pick<TurnFailureClaims, "claim" | "markContinued" | "release">;
}>): RuntimeAccountRestart => {
  const liveRuns = AgentRunManager.getInstance();
  const facts = createRunFailureFacts(input.memoryDir, (agentRunId) => {
    const run = liveRuns.getActiveRun(agentRunId);
    return run ? Boolean(run.config.applicationExecutionContext) : null;
  });
  const locations = new AgentMemoryLocationService({ memoryDir: input.memoryDir });
  const restart = new RuntimeAccountRestart({
    liveRuns: () => liveRuns.listActiveRuns().flatMap((agentRunId) => liveRuns.getActiveRun(agentRunId) ?? []),
    stop: input.stop,
    roots: getActiveCollaborationRootDirectory(),
    running: input.running,
    orgHolding: async (root) => {
      const containedIn = await input.containers.containedInOf(root);
      return containedIn ? createAgentOrgRootExecutionIdentity(containedIn.orgRunId) : null;
    },
    limitStopped: new LimitStoppedRuns({
      history: input.history, liveRuns,
      agentFoldersOf: (root) => locations.listRootAgentMemoryDirs(root),
      failureFactsOf: facts.of,
      accountInUse: (kind) => input.accounts.environmentOf(kind),
    }),
    waker: input.waker,
    claims: input.claims,
  });
  input.accounts.onOutdated((kind) => {
    void restart.restartOutdatedRuns(kind).catch((error) => console.warn("RUNTIME_ACCOUNT_STOP_FAILED", { kind, reason: String(error) }));
  });
  return restart;
};
