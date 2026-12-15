/**
 * Where an application's model picker reads what can run on this node, and the model it suggests (autobyteus-844), for each
 * host.
 */
import { findAvailableAgentRuntimesService, AvailableAgentRuntimesService } from "../available-agent-runtimes/available-agent-runtimes-service.js";
import { getProcessProviderRelayAccess } from "../credential-proxy/provider-relays/provider-relay-process-access.js";
import { getLlmProviderService } from "../llm-management/llm-providers/services/llm-provider-service.js";
import { createProviderUsageReaders } from "../llm-management/provider-usage/provider-usage-readers.js";
import { getModelCatalogService } from "../llm-management/services/model-catalog-service.js";
import type { ConversationSwitchSources } from "../model-routing/services/conversation-switch-options.js";
import { requirePersonSwitchRecorder, requireSwitchProposals } from "../model-routing/services/switch-proposals-binding.js";
import { FallbackChooser } from "../model-routing/services/fallback-chooser.js";
import { AgentRuntimeSignInReader } from "../runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import { createAgentRuntimeStrategies } from "../runtime-management/agent-runtimes/strategies/create-agent-runtime-strategies.js";
import type { CodexAppServerClientManager } from "../runtime-management/codex/client/codex-app-server-client-manager.js";
import { nodeLaunchHistory } from "./node-launch-history.js";

const requireStudioRuntimeReport = (): AvailableAgentRuntimesService => {
  const report = findAvailableAgentRuntimesService();
  if (!report) throw new Error("the runtime report is not composed on this server");
  return report;
};

/** Studio: the process's runtime report and the pick of its failed-turn card. Both are bound later: each read finds them. */
export const studioConversationSwitchSources = (): ConversationSwitchSources => ({
  runtimes: {
    readWithSettings: async () => requireStudioRuntimeReport().readWithSettings(),
    readRuntime: async (runtimeKind) => requireStudioRuntimeReport().readRuntime(runtimeKind),
  },
  proposals: {
    async proposalFor({ root, agentRunId, turnId }) {
      return (await requireSwitchProposals().settledProposalFor(root, agentRunId, turnId)).proposal;
    },
  },
  switchRecorder: { record: async (input) => requirePersonSwitchRecorder().record(input) },
});

/**
 * The standalone host composes no runtime report and no usage-limit switch: its picker reads its own report, and suggests
 * from this node's launch history, without a Model Router or switch records. Nothing is bound for the process.
 */
export const standaloneConversationSwitchSources = (input: Readonly<{
  codexClientManager: CodexAppServerClientManager;
  memoryDir: string;
}>): ConversationSwitchSources => {
  const strategies = createAgentRuntimeStrategies({ codexClientManager: input.codexClientManager });
  const report = new AvailableAgentRuntimesService({
    strategies,
    signInReader: new AgentRuntimeSignInReader(strategies, getProcessProviderRelayAccess),
    modelCatalog: getModelCatalogService(),
    providerCredentials: getLlmProviderService(),
    providerUsageReaders: createProviderUsageReaders(),
  });
  const chooser = new FallbackChooser({
    readNodeRuntimes: () => report.readWithSignIn(),
    exhaustion: { isExhausted: () => null },
    history: nodeLaunchHistory(input.memoryDir),
    router: { requestRuntimeChoices: async () => ({ kind: "failed", reason: "this host has no Model Router" }) },
  });
  return {
    runtimes: { readWithSettings: () => report.readWithSettings(), readRuntime: (runtimeKind) => report.readRuntime(runtimeKind) },
    proposals: {
      async proposalFor({ agentDefinitionId, failed }) {
        const pick = await chooser.fallbackLaunch(agentDefinitionId, true, failed);
        return pick ? { ...pick.launch, llmConfig: null } : null;
      },
    },
    switchRecorder: { record: async () => {} },
  };
};
