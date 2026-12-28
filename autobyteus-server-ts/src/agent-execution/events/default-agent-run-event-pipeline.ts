import { getProcessProviderRelayAccess } from "../../credential-proxy/provider-relays/provider-relay-process-access.js";
import { getSecretVaultRuntime } from "../../secret-management/secret-vault-runtime.js";
import { AgentRunEventPipeline } from "./agent-run-event-pipeline.js";
import { FileChangeEventProcessor } from "./processors/file-change/file-change-event-processor.js";
import { LifecycleStatusEventTransformer } from "./processors/lifecycle-status/lifecycle-status-event-transformer.js";
import { AgentSegmentLifecycleEventTransformer } from "./processors/segment-lifecycle/agent-segment-lifecycle-event-transformer.js";
import { AgentRunInputRowEventTransformer } from "./processors/input-rows/agent-run-input-row-event-transformer.js";
import { TokenUsageEventEnrichmentTransformer } from "./processors/token-usage/token-usage-event-enrichment-transformer.js";
import { UsageBillingResolver } from "./processors/token-usage/usage-billing-resolver.js";
import { TokenUsageRunPersistenceTransformer } from "./processors/token-usage/token-usage-run-persistence-transformer.js";

let cachedDefaultAgentRunEventPipeline: AgentRunEventPipeline | null = null;
let cachedTokenUsageEnrichmentTransformer: TokenUsageEventEnrichmentTransformer | null = null;
let cachedTokenUsagePersistenceTransformer: TokenUsageRunPersistenceTransformer | null = null;
let tokenUsageLifecycleState: "accepting" | "quiescent" = "accepting";

export const getDefaultAgentRunEventPipeline = (): AgentRunEventPipeline => {
  if (!cachedDefaultAgentRunEventPipeline) {
    cachedTokenUsageEnrichmentTransformer = tokenUsageLifecycleState === "accepting"
      ? new TokenUsageEventEnrichmentTransformer(new UsageBillingResolver({
          runKeys: () => getSecretVaultRuntime().runKeys,
          keyringOf: (consumer) => getSecretVaultRuntime().requireService().keyringOf(consumer),
          providerRelays: getProcessProviderRelayAccess,
        }))
      : null;
    cachedTokenUsagePersistenceTransformer = tokenUsageLifecycleState === "accepting"
      ? new TokenUsageRunPersistenceTransformer()
      : null;
    cachedDefaultAgentRunEventPipeline = new AgentRunEventPipeline([
      new FileChangeEventProcessor(),
    ], [
      new AgentSegmentLifecycleEventTransformer(),
      // autobyteus-688 C-3: an input's row right after its turn's start, before the turn's output.
      new AgentRunInputRowEventTransformer(),
      ...(cachedTokenUsageEnrichmentTransformer
        ? [cachedTokenUsageEnrichmentTransformer]
        : []),
      ...(cachedTokenUsagePersistenceTransformer
        ? [cachedTokenUsagePersistenceTransformer]
        : []),
    ], [
      new LifecycleStatusEventTransformer((runId) => getSecretVaultRuntime().runKeys.problemOf(runId)),
    ]);
  }
  return cachedDefaultAgentRunEventPipeline;
};

export const stopDefaultAgentRunEventPipeline = async (): Promise<void> => {
  tokenUsageLifecycleState = "quiescent";
  cachedTokenUsageEnrichmentTransformer?.quiesce();
  cachedTokenUsagePersistenceTransformer?.quiesce();
};

export const resetDefaultAgentRunEventPipeline = async (): Promise<void> => {
  await stopDefaultAgentRunEventPipeline();
  cachedDefaultAgentRunEventPipeline = null;
  cachedTokenUsageEnrichmentTransformer = null;
  cachedTokenUsagePersistenceTransformer = null;
  tokenUsageLifecycleState = "accepting";
};

export const resetDefaultAgentRunEventPipelineForTests =
  resetDefaultAgentRunEventPipeline;
