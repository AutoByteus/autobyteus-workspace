import type { ClosedTaskEntryFence } from "../agent-collaboration/execution/task/closed-task-fence.js";
import type { RootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";

/** A root's stored state, from its history catalog: why a run of that root must not be started again, or `present`. */
export type RootHistoryState = "present" | "terminated" | "archived" | "gone";

/**
 * Whether the platform may still start a run of a root by itself (autobyteus-448 REQ-005): not when its Task is closed,
 * nor when its history says the root was stopped on purpose, archived or deleted. A refusal is the reason, in the words
 * the log uses.
 */
export class RootWakeRule {
  constructor(private readonly dependencies: Readonly<{
    rootHistory: (root: RootExecutionIdentity) => Promise<RootHistoryState>;
    /** DS-15 (SR-070): a run whose Task is closed takes no input; it is not restored. */
    closedTasks: Pick<ClosedTaskEntryFence, "refusal">;
  }>) {}

  /** `null`: the root's runs may be woken. `historyRoot`: whose history answers for the root (a unit of an Org: the Org). */
  async refusal(root: RootExecutionIdentity, historyRoot: RootExecutionIdentity = root): Promise<string | null> {
    const fenced = await this.dependencies.closedTasks.refusal(root);
    if (fenced) return fenced.code === "TASK_AGENT_RESOURCE_CLOSED" ? "its Task is closed" : "its Task record cannot be read";
    return this.historyRefusal(historyRoot);
  }

  /** The history alone, for the check after a restore: a closed Task refuses the post itself. */
  async historyRefusal(root: RootExecutionIdentity): Promise<string | null> {
    const state = await this.dependencies.rootHistory(root);
    return state === "present" ? null : `its root is ${state === "gone" ? "no longer in history" : state}`;
  }
}
