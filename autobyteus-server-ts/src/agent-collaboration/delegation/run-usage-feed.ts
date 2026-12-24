import { AgentRunEventType } from "../../agent-execution/domain/agent-run-event.js";
import type { AgentRunActivity } from "../execution/agent-run-activity.js";
import { createAgentRootExecutionIdentity, rootExecutionIdentityKey, type RootExecutionIdentity } from "../execution/domain/root-execution-identity.js";
import type { ActiveCollaborationRootDirectory } from "../execution/services/active-collaboration-root-directory.js";
import type { DelegationIndex } from "./delegation-index.js";

/**
 * Tells the runs whose usage a call changed (autobyteus-687 C-5a): the run of the agent that made it, each run above
 * it, and the Org they belong to, also where nobody ever delegated. The event follows the saved usage, so a reader told
 * here finds it. It has no figures.
 */
export class RunUsageFeed {
  constructor(private readonly dependencies: Readonly<{
    activity: Pick<AgentRunActivity, "subscribe">;
    activeRoots: Pick<ActiveCollaborationRootDirectory, "rootOwning">;
    tree: Pick<DelegationIndex, "chainOf">;
    /** A unit run's Org; `null` for any other run. */
    containerOf(run: RootExecutionIdentity): RootExecutionIdentity | null;
    usageChanged(run: RootExecutionIdentity): void;
  }>) {
    dependencies.activity.subscribe((agentRunId, _occurredAt, eventType) => {
      if (eventType === AgentRunEventType.TOKEN_USAGE_UPDATED) this.usageSaved(agentRunId);
    });
  }

  private usageSaved(agentRunId: string): void {
    const { activeRoots, tree, containerOf, usageChanged } = this.dependencies;
    // An application's agent has no root here: it is its own run.
    const run = activeRoots.rootOwning(agentRunId) ?? createAgentRootExecutionIdentity(agentRunId);
    const told = new Map<string, RootExecutionIdentity>();
    for (const holder of tree.chainOf(run).flatMap((above) => [above, containerOf(above) ?? above])) {
      told.set(rootExecutionIdentityKey(holder), holder);
    }
    for (const holder of told.values()) usageChanged(holder);
  }
}
