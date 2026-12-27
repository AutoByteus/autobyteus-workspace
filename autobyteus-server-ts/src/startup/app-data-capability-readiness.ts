import type { AppDataCapabilityReadiness } from "../app-data-migrations/domain/app-data-migration-types.js";
import { configureCustomLlmProviderAvailability } from "../llm-management/llm-providers/stores/custom-llm-provider-availability.js";
import { configureTokenUsageCapability } from "../token-usage/providers/token-usage-capability.js";
import { configureNodeIdentityCapability } from "../remote-access/services/node-identity-service.js";
import { configureMemorySyncCapability } from "../memory-sync/shared/memory-sync-capability.js";
import { configureApplicationStorageCapability } from "../application-storage/application-storage-capability.js";
import { configureApplicationMemoryCapability } from "../agent-memory/application-memory-capability.js";

/**
 * The one owner that applies app-data capability readiness to the features a pending migration holds back. Both startup
 * hosts mark every capability pending before the migration runner runs, then apply its answer; a manual migration
 * retry applies the fresh answer.
 */
export const markCapabilitiesPending = (): void => {
  configureTokenUsageCapability({ kind: "HISTORY_MIGRATION_PENDING" });
  configureCustomLlmProviderAvailability(false);
  configureNodeIdentityCapability(false);
  configureMemorySyncCapability(false);
  configureApplicationStorageCapability(false);
  configureApplicationMemoryCapability(false);
};

export const applyCapabilityReadiness = (readiness: AppDataCapabilityReadiness): void => {
  configureTokenUsageCapability(
    readiness.token_usage_history ? { kind: "READY" } : { kind: "HISTORY_MIGRATION_PENDING" },
  );
  configureCustomLlmProviderAvailability(readiness.custom_llm_providers);
  configureNodeIdentityCapability(readiness.node_identity);
  configureMemorySyncCapability(readiness.memory_sync);
  configureApplicationStorageCapability(readiness.application_storage);
  configureApplicationMemoryCapability(readiness.application_memory);
};
