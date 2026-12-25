import type { AgentDefinitionService } from "../agent-definition/services/agent-definition-service.js";
import { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import type { ApplicationRunLookupStore } from "../application-orchestration/stores/application-run-lookup-store.js";
import { DesktopControl } from "../desktop-control/desktop-control.js";
import { bindProcessDesktopControl } from "../desktop-control/desktop-control-process-binding.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";

/**
 * Desktop Control (autobyteus-60): the desktop tools reach the node's extension with the role `desktop-control` through
 * it. The agent's name is read from the live run's definition, which every run has (a team member has no row in the run
 * history catalog).
 */
export const composeDesktopControl = (input: Readonly<{
  extensions: Pick<ExtensionManager, "enabledProvider" | "callAction">;
  /** Which application's binding owns a run (the Studio's one lookup). */
  runLookup: Pick<ApplicationRunLookupStore, "getLookupByRunId">;
  agentDefinitions: Pick<AgentDefinitionService, "getAgentDefinitionById">;
}>): Readonly<{ release: () => void }> => {
  bindProcessDesktopControl(new DesktopControl({
    extensions: input.extensions,
    isApplicationRun: (runId) => input.runLookup.getLookupByRunId(runId) !== null,
    agentNameOf: async (runId) => {
      const definitionId = AgentRunManager.getInstance().getActiveRun(runId)?.config.agentDefinitionId;
      if (!definitionId) return null;
      return (await input.agentDefinitions.getAgentDefinitionById(definitionId).catch(() => null))?.name ?? null;
    },
  }));
  return Object.freeze({ release: () => bindProcessDesktopControl(null) });
};
