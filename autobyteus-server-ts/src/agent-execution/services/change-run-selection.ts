import { delegatedRunStatusOf } from "../../agent-collaboration/running/running-agent-entry.js";
import { runModelConfigEditability } from "../../run-history/domain/run-model-config.js";
import type { AgentRunHistoryCatalogService } from "../../run-history/services/agent-run-history-catalog-service.js";
import type { AgentRunManager } from "./agent-run-manager.js";
import type { AgentSelectionChange, AgentSelectionChangeResult, StandaloneStoppedRunSelectionUpdater } from "./standalone-stopped-run-selection-updater.js";

/** Inside the lifecycle service's transition only. The updater still owns every check and the write. */
export const changeRunSelection = async (
  id: string, input: AgentSelectionChange, updater: StandaloneStoppedRunSelectionUpdater,
  manager: Pick<AgentRunManager, "getActiveRun" | "tryPrepareAgentRunTerminationIfQuiescent">,
  catalog: Pick<AgentRunHistoryCatalogService, "recordRunTerminated">,
  terminate: () => Promise<{ outcome: string }>,
): Promise<AgentSelectionChangeResult> => {
  const result = await updater.checkChange(id, input);
  if (result) return { ...result, interrupted: false };
  let interrupted = false;
  const refusal = (outcome: "RUN_ACTIVE" | "STOP_FAILED" | "INTERNAL_ERROR", message: string): AgentSelectionChangeResult => {
    const isActive = !!manager.getActiveRun(id);
    return { outcome, success: false, isActive, interrupted, message, canonical: null, fieldErrors: [],
      editability: runModelConfigEditability({ isActive, archived: false }) };
  };
  const agent = manager.getActiveRun(id);
  if (agent) {
    try {
      if (input.mayStop === "idle") {
        const quiet = await manager.tryPrepareAgentRunTerminationIfQuiescent(agent);
        if (!quiet) return refusal("RUN_ACTIVE", "The agent is running. Nothing was stopped or saved.");
        const stopped = await quiet.commit().finish();
        if (!stopped.accepted) return refusal("STOP_FAILED", stopped.message ?? "The agent did not stop.");
        await catalog.recordRunTerminated({ runId: id });
      } else {
        const snapshot = agent.getStatusSnapshot();
        const running = delegatedRunStatusOf({ status: snapshot.status, backgroundTasksRunning: snapshot.background_tasks_running }) === "running";
        const stopped = await terminate();
        if (stopped.outcome === "rejected") return refusal("STOP_FAILED", "The agent did not stop.");
        interrupted = running && stopped.outcome === "terminated";
      }
    } catch (error) {
      return refusal("STOP_FAILED", "Could not finish stopping the agent: " + String(error));
    }
  }
  try {
    return { ...await updater.update(id, input, input.launchSource), interrupted };
  } catch (error) {
    return refusal("INTERNAL_ERROR", "Could not save the selection: " + String(error));
  }
};
