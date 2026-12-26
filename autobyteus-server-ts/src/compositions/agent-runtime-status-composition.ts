import { getRuntimeAccounts } from "../runtime-management/runtime-accounts/runtime-accounts.js";
import { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import { getProcessProviderRelayAccess } from "../credential-proxy/provider-relays/provider-relay-process-access.js";
import type { CodexAppServerClientManager } from "../runtime-management/codex/client/codex-app-server-client-manager.js";
import { AgentRuntimeSignInReader } from "../runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import {
  AgentRuntimeStatusService, configureAgentRuntimeStatusService,
} from "../runtime-management/agent-runtimes/agent-runtime-status-service.js";
import type { AgentRuntimeStatusServiceDependencies } from "../runtime-management/agent-runtimes/runtime-status-row.js";
import type { AgentRuntimeKind } from "../runtime-management/agent-runtimes/agent-runtime-types.js";
import { UserInstalls } from "../runtime-management/agent-runtimes/user-installs.js";
import type { AgentRuntimeNodeInstalls } from "../runtime-management/agent-runtime-installs/agent-runtime-node-installs.js";
import { createAgentRuntimeStrategies } from "../runtime-management/agent-runtimes/strategies/create-agent-runtime-strategies.js";
import {
  AvailableAgentRuntimesService, configureAvailableAgentRuntimesService,
} from "../available-agent-runtimes/available-agent-runtimes-service.js";
import { getModelCatalogService } from "../llm-management/services/model-catalog-service.js";
import { getLlmProviderService } from "../llm-management/llm-providers/services/llm-provider-service.js";
import { createProviderUsageReaders } from "../llm-management/provider-usage/provider-usage-readers.js";

export type AgentRuntimeStatusHandle = Readonly<{ service: AgentRuntimeStatusService; close(): Promise<void> }>;

/**
 * Every live agent of the process `AgentRunManager` running on `runtimeKind`: standalone, team and Org members, a
 * person's and an application's (autobyteus-80: the applications' runs live in the same manager).
 */
const countProcessAgentRuns = (runtimeKind: AgentRuntimeKind): number => {
  const manager = AgentRunManager.getInstance();
  let count = 0;
  for (const runId of manager.listActiveRuns()) {
    if (manager.getActiveRun(runId)?.runtimeKind === runtimeKind) count += 1;
  }
  return count;
};

/**
 * Settings → Agent Runtimes for the studio server: the status service with its sign-in reader
 * (the same Codex client manager as agent runs), the process's running-agent count (SR-011) and its
 * installer: the node installs prepared at start (an image node), else the user's own installs. A copy
 * the node switched at start re-checks its row (DS-008). Also "what can run on this node now" (autobyteus-303) from the same
 * strategies and sign-in reader, for `list_available_agent_runtimes` and Settings → Model Routing. Both are bound
 * for their callers until `close()`.
 */
export const composeAgentRuntimeStatus = (input: Readonly<{
  codexClientManager: CodexAppServerClientManager;
  nodeInstalls: AgentRuntimeNodeInstalls | null;
  restartOutdatedRuns: AgentRuntimeStatusServiceDependencies["restartOutdatedRuns"];
}>): AgentRuntimeStatusHandle => {
  const strategies = createAgentRuntimeStrategies({ codexClientManager: input.codexClientManager });
  const signInReader = new AgentRuntimeSignInReader(strategies, getProcessProviderRelayAccess);
  const installer = input.nodeInstalls ?? new UserInstalls();
  const service = new AgentRuntimeStatusService({
    strategies,
    signInReader,
    accounts: getRuntimeAccounts(), restartOutdatedRuns: input.restartOutdatedRuns,
    countRunningAgents: countProcessAgentRuns,
    installer,
  });
  installer.setCopiesChangedListener((runtimeKind) => {
    void service.recheckChangedCopy(runtimeKind).catch((error) => console.warn("AGENT_RUNTIME_RECHECK_FAILED", error));
  });
  const binding = configureAgentRuntimeStatusService(service);
  const availableBinding = configureAvailableAgentRuntimesService(new AvailableAgentRuntimesService({
    strategies,
    signInReader,
    modelCatalog: getModelCatalogService(),
    providerCredentials: getLlmProviderService(),
    providerUsageReaders: createProviderUsageReaders(),
  }));
  return Object.freeze({
    service,
    close: async () => {
      installer.setCopiesChangedListener(null);
      availableBinding.close();
      await binding.close();
    },
  });
};
