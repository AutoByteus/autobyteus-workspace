import type { DelegationIndex } from "../agent-collaboration/delegation/delegation-index.js";
import { rootExecutionIdentityKey, type RootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import { runIdentityOf } from "../agent-collaboration/execution/task/task-execution-resource-port.js";
import type { RunningAgents } from "../agent-collaboration/running/running-agents.js";
import { isConversationOnAnotherAccount } from "../agent-execution/backends/shared/conversation-account.js";
import { USAGE_LIMIT_ERROR_KIND } from "../agent-execution/domain/agent-run-error-kind.js";
import type { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import { openTurnFailureOf } from "../agent-execution/turn-failures/turn-failure-records.js";
import type { RunFailureFacts, RunRootRef } from "../model-routing/services/switch-proposals.js";
import type { ProcessAccount } from "../runtime-management/runtime-accounts/runtime-account-types.js";
import type { RuntimeKind } from "../runtime-management/runtime-kind-enum.js";
import type { AccountChangeTarget } from "./account-change-notice.js";

/**
 * The stopped runs whose last turn failed at the usage limit of an account that is not in use (autobyteus-959 REQ-005):
 * those of each loaded root and of each open delegated run on this node, which may be unloaded. A run is one when it is not
 * live, its conversation is of this runtime and of another account than the one in use, and its open failure is that
 * runtime's usage limit. The small account file is read first, the traces only when it matches. An application's run is
 * left out, by its stored owner: a stopped run no longer shows one. A root that cannot be read is logged and left out.
 * Reads only; whether a failure may still be continued is `TurnFailureClaims`'.
 */
export class LimitStoppedRuns {
  constructor(private readonly dependencies: Readonly<{
    running: Pick<RunningAgents, "liveRoots">;
    delegations: Pick<DelegationIndex, "openLocalRuns">;
    liveRuns: Pick<AgentRunManager, "getActiveRun">;
    /** The agents of a root and each one's memory folder. */
    agentFoldersOf: (root: RunRootRef) => Promise<ReadonlyMap<string, string>>;
    /** The stored facts of a run, whether it is live or not (as for Continue). */
    failureFactsOf: RunFailureFacts["of"];
    accountInUse: (kind: RuntimeKind) => ProcessAccount;
  }>) {}

  /** `besides`: the runs the caller continues already. */
  async find(kind: RuntimeKind, besides: ReadonlySet<string>): Promise<readonly AccountChangeTarget[]> {
    const account = this.dependencies.accountInUse(kind);
    const found: AccountChangeTarget[] = [];
    for (const root of this.roots()) {
      try {
        found.push(...await this.findIn(root, kind, account, besides));
      } catch (error) {
        console.warn(`Account change: the usage-limit runs of ${root.rootSubjectKind} '${root.rootRunId}' could not be read: ${String(error)}`);
      }
    }
    return found;
  }

  /** An Org container is not looked into: its units are roots of their own. */
  private roots(): readonly RootExecutionIdentity[] {
    const roots = [...this.dependencies.running.liveRoots(), ...this.dependencies.delegations.openLocalRuns().map(runIdentityOf)];
    return [...new Map(roots.filter((root) => root.rootSubjectKind !== "agent_org").map((root) => [rootExecutionIdentityKey(root), root])).values()];
  }

  private async findIn(root: RootExecutionIdentity, kind: RuntimeKind, account: ProcessAccount, besides: ReadonlySet<string>): Promise<AccountChangeTarget[]> {
    const ref: RunRootRef = { kind: root.rootSubjectKind, runId: root.rootRunId };
    const found: AccountChangeTarget[] = [];
    for (const [agentRunId, folder] of await this.dependencies.agentFoldersOf(ref)) {
      if (besides.has(agentRunId) || this.dependencies.liveRuns.getActiveRun(agentRunId)) continue;
      if (!isConversationOnAnotherAccount(kind, folder, account)) continue;
      const failure = openTurnFailureOf(folder);
      if (failure?.errorKind !== USAGE_LIMIT_ERROR_KIND || failure.runtimeKind !== kind) continue;
      const facts = await this.dependencies.failureFactsOf(ref, agentRunId);
      if (!facts || facts.applicationOwned) continue;
      found.push(Object.freeze({
        root, agentRunId, place: root.rootSubjectKind === "agent" ? "host" : "member", interruptedTurn: true,
        failure: Object.freeze({ turnId: failure.turnId, memoryDir: facts.memoryDir }),
      }));
    }
    return found;
  }
}
