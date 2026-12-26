import type { AgentDefinitionService } from "../agent-definition/services/agent-definition-service.js";
import { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import type { ApplicationRunLookupStore } from "../application-orchestration/stores/application-run-lookup-store.js";
import {
  setProcessExtensionAgentKits, setProcessExtensionToolGateway,
} from "../extensions/agent-kits/extension-agent-kits-process-binding.js";
import { ExtensionAgentKits } from "../extensions/agent-kits/extension-agent-kits.js";
import { ExtensionToolGateway } from "../extensions/agent-kits/extension-tool-gateway.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";

/**
 * Extensions' tools and skills in the studio (design DS-004), in two steps. First, before anything that resolves a run's
 * tools or skills is built: the node's Agent Kits, set for the process, so the notice sources can subscribe. Then, where
 * the extensions are composed and before any run can start: the kits are loaded and the gateway of their tool calls is
 * set. The agent's name is read from the live run's definition, which every run has (a team member has no row in the
 * run history catalog).
 */
export const composeExtensionAgentKits = () => {
  const kits = new ExtensionAgentKits();
  setProcessExtensionAgentKits(kits);
  return Object.freeze({
    kits,
    async load(input: Readonly<{
      extensions: Pick<ExtensionManager, "installedIds" | "agentKitOf" | "onAgentKitMayHaveChanged" | "calls">;
      /** Which application's binding owns a run (the Studio's one lookup). */
      runLookup: Pick<ApplicationRunLookupStore, "getLookupByRunId">;
      agentDefinitions: Pick<AgentDefinitionService, "getAgentDefinitionById">;
    }>): Promise<void> {
      await kits.load(input.extensions);
      setProcessExtensionToolGateway(new ExtensionToolGateway({
        kits,
        calls: input.extensions.calls,
        isApplicationRun: (runId) => input.runLookup.getLookupByRunId(runId) !== null,
        agentNameOf: async (runId) => {
          const definitionId = AgentRunManager.getInstance().getActiveRun(runId)?.config.agentDefinitionId;
          if (!definitionId) return null;
          return (await input.agentDefinitions.getAgentDefinitionById(definitionId).catch(() => null))?.name ?? null;
        },
      }));
    },
    release(): void {
      kits.release();
      setProcessExtensionToolGateway(null);
      setProcessExtensionAgentKits(null);
    },
  });
};
