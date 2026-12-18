import path from "node:path";
import { getAgentRunService } from "../agent-execution/services/agent-run-service.js";
import type { RunModelSelectionValidator } from "../llm-management/services/run-model-selection-service.js";
import { findAvailableAgentRuntimesService } from "../available-agent-runtimes/available-agent-runtimes-service.js";
import { ModelRoutingSettings } from "../model-routing/model-routing-settings.js";
import { ModelRouter } from "../model-routing/services/model-router.js";
import { ModelRouterAgent } from "../model-routing/services/model-router-agent.js";
import { configureModelRouting } from "../model-routing/services/model-routing-binding.js";
import { ModelRoutingSessions } from "../model-routing/services/model-routing-sessions.js";
import { getServerSettingsService } from "../services/server-settings-service.js";
import { nodeLaunchHistory } from "./node-launch-history.js";

import { RouterRequestLog } from "../model-routing/stores/router-request-log.js";

/** One process binding and a single request log for both delegation and usage-limit requests. */
export const composeModelRouting = (input: Readonly<{
  appDataDir: string; memoryDir: string;
  modelSelectionValidator: Pick<RunModelSelectionValidator, "validate">;
}>) => {
  const stateDir = path.join(input.appDataDir, "model-routing");
  const requests = new RouterRequestLog({ dir: stateDir });
  void requests.removeExpired().catch(error => console.warn("Model Routing: request retention failed", error));
  const sessions = new ModelRoutingSessions({ validator: input.modelSelectionValidator });
  const launchHistory = nodeLaunchHistory(input.memoryDir);
  const agent = new ModelRouterAgent({
    onStopped: () => router.agentStopped(),
    stateDir,
    agentRuns: {
      terminateAgentRunAsOwner: (...args) => getAgentRunService().terminateAgentRunAsOwner(...args),
      switchRuntimeInPlaceAsOwner: input => getAgentRunService().switchRuntimeInPlaceAsOwner(input),
      createAgentRun: (runInput) => getAgentRunService().createAgentRun(runInput),
      getRunMetadata: runId => getAgentRunService().getRunMetadata(runId),
      getAgentRun: (runId) => getAgentRunService().getAgentRun(runId),
      resolveCommandReadyAgentRun: (runId) => getAgentRunService().resolveCommandReadyAgentRun(runId),
    },
  });
  const router = new ModelRouter({
    agent, sessions, requests,
    readNodeRuntimes: () => {
      const service = findAvailableAgentRuntimesService();
      if (!service) throw new Error("the runtime report is not composed on this server");
      return service.readWithSignIn();
    },
  });
  const routing = configureModelRouting({ router, agent, sessions, requests, settings: new ModelRoutingSettings({
    cancelRequests: (code, reason) => router.cancelRequests(code, reason),
    routerLaunchChanged: launch => agent.switchStoredRun(launch),
    writer: getServerSettingsService(), validator: input.modelSelectionValidator, ensureWorkspace: () => agent.ensureWorkspace(),
  }) });
  return Object.freeze({ launchHistory, close: routing.close });
};
