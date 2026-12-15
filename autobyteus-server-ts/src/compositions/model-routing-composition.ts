import path from "node:path";
import { getAgentRunService } from "../agent-execution/services/agent-run-service.js";
import type { RunModelSelectionValidator } from "../llm-management/services/run-model-selection-service.js";
import { findAvailableAgentRuntimesService } from "../available-agent-runtimes/available-agent-runtimes-service.js";
import { configureRoutingDecisionRecorder } from "../model-routing/domain/routing-decision-recorder-binding.js";
import { ModelRoutingSettings } from "../model-routing/model-routing-settings.js";
import { ModelRouter } from "../model-routing/services/model-router.js";
import { ModelRouterAgent } from "../model-routing/services/model-router-agent.js";
import { configureModelRouting } from "../model-routing/services/model-routing-binding.js";
import { ModelRoutingSessions } from "../model-routing/services/model-routing-sessions.js";
import { RoutingStatistics } from "../model-routing/services/routing-statistics.js";
import { RoutingDecisionLog } from "../model-routing/stores/routing-decision-log.js";
import { getServerSettingsService } from "../services/server-settings-service.js";
import { PROCESS_RUNTIME_EXHAUSTION } from "../launch-preferences/launch-fallback-ports.js";
import { modelSettingsView } from "../llm-management/services/model-config-schema-validation.js";
import type { ModelCatalogService } from "../llm-management/services/model-catalog-service.js";
import { SwitchRecordLog } from "../model-routing/stores/switch-record-log.js";
import { nodeLaunchHistory } from "./node-launch-history.js";

/**
 * The node's Model Routing (autobyteus-32) for the studio server: the decision log under `<appData>/model-routing/`,
 * statistics, sessions, the Model Router agent and the router, bound for the decision tool, GraphQL, collaboration
 * admission (`PROCESS_MODEL_ROUTING`) and dispatch's decision recording until `close()`. The agent run service and the
 * runtime report are the process's, read when used; a router launch, and every launch the router proposes, is checked
 * with the process's model check. It also owns the switch records and the agents' launch history the router's requests
 * read; the usage-limit switching (`startSwitching`) receives the same instances.
 */
export const composeModelRouting = (input: Readonly<{
  appDataDir: string; memoryDir: string;
  modelSelectionValidator: Pick<RunModelSelectionValidator, "validate">;
  modelCatalog: Pick<ModelCatalogService, "listLlmModels">;
}>) => {
  const stateDir = path.join(input.appDataDir, "model-routing");
  const log = new RoutingDecisionLog({ dir: stateDir });
  const statistics = new RoutingStatistics(log);
  const sessions = new ModelRoutingSessions({ validator: input.modelSelectionValidator });
  const switchRecords = new SwitchRecordLog({ dir: stateDir });
  const launchHistory = nodeLaunchHistory(input.memoryDir);
  const agent = new ModelRouterAgent({
    onStopped: () => router.cancelRequests("the Model Router agent stopped"),
    stateDir,
    agentRuns: {
      createAgentRun: (runInput) => getAgentRunService().createAgentRun(runInput),
      getAgentRun: (runId) => getAgentRunService().getAgentRun(runId),
      resolveCommandReadyAgentRun: (runId) => getAgentRunService().resolveCommandReadyAgentRun(runId),
    },
  });
  const router = new ModelRouter({
    agent, sessions, exhaustion: PROCESS_RUNTIME_EXHAUSTION,
    modelSettings: async (runtimeKind, workspaceRootPath) => new Map((await input.modelCatalog.listLlmModels(runtimeKind, workspaceRootPath))
      .map((model) => [model.model_identifier, modelSettingsView(model)] as const)),
    readNodeRuntimes: () => {
      const service = findAvailableAgentRuntimesService();
      if (!service) throw new Error("the runtime report is not composed on this server");
      return service.readWithSignIn();
    },
  });
  const routing = configureModelRouting({ router, agent, sessions, log, statistics, settings: new ModelRoutingSettings({
    cancelRequests: reason => router.cancelRequests(reason),
    writer: getServerSettingsService(), validator: input.modelSelectionValidator, workspaceRootPath: () => agent.workspacePath(),
  }) });
  const recorder = configureRoutingDecisionRecorder(log);
  return Object.freeze({ switchRecords, launchHistory, close: () => { recorder.close(); routing.close(); } });
};
