import type { ApplicationExecutionRunRows } from "../../application-platform/execution/application-execution-scope-contracts.js";
import type {
  ApplicationRunBindingActivityRecord,
  ApplicationRunBindingStore,
} from "../stores/application-run-binding-store.js";
import type { ApplicationRunObserverService } from "./application-run-observer-service.js";

export type ApplicationAgentActivityStatus = "WORKING" | "DONE" | "STOPPED" | "FAILED";

/** One row of an app's Agent activity (record E, autobyteus-732): one per binding; a team binding is one row. */
export type ApplicationAgentActivityRow = Readonly<{
  runId: string;
  runKind: "AGENT" | "AGENT_TEAM";
  name: string;
  request: string;
  status: ApplicationAgentActivityStatus;
  lastActivityAt: string;
}>;

/**
 * Agent activity of one application (DS-006): its bindings, newest first, each with one status by one rule:
 * binding FAILED → FAILED; TERMINATED / ORPHANED → STOPPED when it ended while working (record D), else DONE;
 * ATTACHED / TERMINATING → WORKING while the observer says its run works, else DONE.
 */
export class ApplicationAgentActivityService {
  constructor(private readonly dependencies: Readonly<{
    bindingStore: Pick<ApplicationRunBindingStore, "listBindingActivity">;
    observer: Pick<ApplicationRunObserverService, "isWorking">;
    runRows: ApplicationExecutionRunRows;
  }>) {}

  async listActivity(applicationId: string): Promise<ApplicationAgentActivityRow[]> {
    const records = await this.dependencies.bindingStore.listBindingActivity(applicationId);
    const rows = await Promise.all(records.map((record) => this.toRow(record)));
    return rows.sort((left, right) => right.lastActivityAt.localeCompare(left.lastActivityAt));
  }

  private async toRow({ binding, endedWhileWorking }: ApplicationRunBindingActivityRecord): Promise<ApplicationAgentActivityRow> {
    const isAgent = binding.runtime.subject === "AGENT_RUN";
    const runId = binding.runtime.subject === "AGENT_RUN" ? binding.runtime.agentRunId : binding.runtime.teamRunId;
    const history = isAgent
      ? await this.dependencies.runRows.agentRun(runId)
      : await this.dependencies.runRows.teamRun(runId);
    return Object.freeze({
      runId,
      runKind: isAgent ? "AGENT" : "AGENT_TEAM",
      // A run whose history row is gone keeps its row, named by the app's resource.
      name: history?.name ?? (binding.executionResourceRef.source === "bundle"
        ? binding.executionResourceRef.localId : binding.executionResourceRef.definitionId),
      request: history?.request ?? "",
      status: this.statusOf(binding.status, binding.bindingId, endedWhileWorking),
      lastActivityAt: history?.lastActivityAt ?? binding.updatedAt,
    });
  }

  private statusOf(
    status: ApplicationRunBindingActivityRecord["binding"]["status"],
    bindingId: string,
    endedWhileWorking: boolean,
  ): ApplicationAgentActivityStatus {
    if (status === "FAILED") return "FAILED";
    if (status === "TERMINATED" || status === "ORPHANED") return endedWhileWorking ? "STOPPED" : "DONE";
    return this.dependencies.observer.isWorking(bindingId) ? "WORKING" : "DONE";
  }
}
