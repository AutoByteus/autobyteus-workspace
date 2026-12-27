import type { RootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import { isConversationOnAnotherAccount } from "../agent-execution/backends/shared/conversation-account.js";
import { USAGE_LIMIT_ERROR_KIND } from "../agent-execution/domain/agent-run-error-kind.js";
import type { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import { openTurnFailureOf } from "../agent-execution/turn-failures/turn-failure-records.js";
import { isTurnFailureStopped } from "../agent-execution/turn-failures/turn-failure-stops.js";
import type { RunFailureFacts, RunRootRef } from "../model-routing/services/switch-proposals.js";
import type { ProcessAccount } from "../runtime-management/runtime-accounts/runtime-account-types.js";
import type { RuntimeKind } from "../runtime-management/runtime-kind-enum.js";
import type { AccountChangeTarget } from "./account-change-notice.js";
import type { RootHistory } from "./root-history.js";

/**
 * The stopped runs whose last turn failed at the usage limit of an account that is not in use (autobyteus-959 REQ-005):
 * those of each Agent and Team run the history has as present and of each unit of a present Org, loaded or not, so it
 * answers the same after a restart. A run is one when it is not live, its conversation is of this runtime and of another
 * account than the one in use, its open failure is that runtime's usage limit, and nobody stopped it while that failure
 * was open. For the run whose agent asked for the change (autobyteus-979) any open failure of this runtime counts: not
 * every runtime says at once that a failure was its usage limit, and a stopped run is no longer told. The small account
 * file is read first, the traces only when it matches. An application's run is left out, by its stored owner: a stopped
 * run no longer shows one. A root that cannot be read is logged and left out. Reads only; whether a failure may still be
 * continued is `TurnFailureClaims`'.
 */
export class LimitStoppedRuns {
  constructor(private readonly dependencies: Readonly<{
    history: Pick<RootHistory, "present">;
    liveRuns: Pick<AgentRunManager, "getActiveRun">;
    /** The agents of a root and each one's memory folder. */
    agentFoldersOf: (root: RunRootRef) => Promise<ReadonlyMap<string, string>>;
    /** The stored facts of a run, whether it is live or not (as for Continue). */
    failureFactsOf: RunFailureFacts["of"];
    accountInUse: (kind: RuntimeKind) => ProcessAccount;
  }>) {}

  /**
   * `besides`: the runs the caller continues already. `askedBy`: the run whose agent asked for the change, named once it
   * was stopped.
   */
  async find(kind: RuntimeKind, besides: ReadonlySet<string>, askedBy?: string): Promise<readonly AccountChangeTarget[]> {
    const account = this.dependencies.accountInUse(kind);
    const found: AccountChangeTarget[] = [];
    for (const root of await this.dependencies.history.present()) {
      try {
        found.push(...await this.findIn(root, kind, account, besides, askedBy));
      } catch (error) {
        console.warn(`Account change: the usage-limit runs of ${root.rootSubjectKind} '${root.rootRunId}' could not be read: ${String(error)}`);
      }
    }
    return found;
  }

  private async findIn(
    root: RootExecutionIdentity, kind: RuntimeKind, account: ProcessAccount, besides: ReadonlySet<string>, askedBy?: string,
  ): Promise<AccountChangeTarget[]> {
    const ref: RunRootRef = { kind: root.rootSubjectKind, runId: root.rootRunId };
    const found: AccountChangeTarget[] = [];
    for (const [agentRunId, folder] of await this.dependencies.agentFoldersOf(ref)) {
      if (besides.has(agentRunId) || this.dependencies.liveRuns.getActiveRun(agentRunId)) continue;
      if (!isConversationOnAnotherAccount(kind, folder, account)) continue;
      const failure = openTurnFailureOf(folder);
      if (!failure || failure.runtimeKind !== kind) continue;
      if (failure.errorKind !== USAGE_LIMIT_ERROR_KIND && agentRunId !== askedBy) continue;
      if (isTurnFailureStopped(folder, failure.turnId)) continue;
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
