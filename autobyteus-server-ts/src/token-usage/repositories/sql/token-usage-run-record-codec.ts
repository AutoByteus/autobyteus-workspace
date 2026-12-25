import {
  Prisma,
  type TokenUsageRunRecord as PrismaTokenUsageRunRecord,
} from "@prisma/client";
import type { TokenUsageRunRecord } from "../../domain/token-usage-run-record.js";
import {
  decodeRecentIdempotencyDigests,
  decodeSnapshotSeriesState,
  encodeRecentIdempotencyDigests,
  encodeSnapshotSeriesState,
} from "./token-usage-compact-state-codec.js";
import {
  decodeTokenUsageIdentitySummary,
  normalizeTokenUsageQualityFlags,
} from "./token-usage-run-summary-codec.js";

export { normalizeTokenUsageQualityFlags } from "./token-usage-run-summary-codec.js";

/** Without the usage columns: they keep what they held before usage moved to its own rows (data contract, C-2). */
export const toPrismaTokenUsageRunRecordData = (
  record: TokenUsageRunRecord,
): Omit<Prisma.TokenUsageRunRecordUncheckedCreateInput, "pricingSummaryJson"> => ({
  runId: record.runId,
  revision: record.revision,
  persistedAt: record.persistedAt,
  rootTeamRunId: record.rootTeamRunId,
  rootAttributionStatus: record.rootAttributionStatus,
  agentDefinitionId: record.agentDefinitionId,
  workspaceId: record.workspaceId,
  taskId: record.taskId,
  teamName: record.teamName,
  agentName: record.agentName,
  runSummary: record.runSummary,
  runCreatedAt: record.runCreatedAt,
  memberDisplayName: record.memberDisplayName,
  firstObservedAt: record.firstObservedAt,
  latestObservedAt: record.latestObservedAt,
  latestObservationGeneration: record.latestObservation.generation,
  latestObservationOrdinal: record.latestObservation.ordinal,
  qualityFlagsJson: JSON.stringify(normalizeTokenUsageQualityFlags(record.qualityFlags)),
  latestRuntimeKind: record.latestRuntimeKind,
  latestModelProvider: record.latestModelProvider,
  latestProviderName: record.latestProviderName,
  latestModelIdentifier: record.latestModelIdentifier,
  latestModelValue: record.latestModelValue,
  identitySummaryJson: JSON.stringify(record.identitySummary),
  latestPromptTokens: record.latestPromptTokens,
  effectiveContextWindowTokens: record.effectiveContextWindowTokens,
  contextWindowUsagePercent: record.contextWindowUsagePercent,
  contextCompactionThresholdTokens: record.contextCompactionThresholdTokens,
  snapshotSeriesStateJson: encodeSnapshotSeriesState(record.snapshotSeriesState),
  claudeSdkUsageStateJson: record.claudeSdkUsageStateJson,
  recentIdempotencyDigestsJson: encodeRecentIdempotencyDigests(record.recentIdempotencyDigests),
});

export const fromPrismaTokenUsageRunRecord = (
  record: PrismaTokenUsageRunRecord,
): TokenUsageRunRecord => {
  const qualityParsed = JSON.parse(record.qualityFlagsJson) as unknown;
  return {
    runId: record.runId,
    revision: record.revision,
    persistedAt: record.persistedAt,
    rootTeamRunId: record.rootTeamRunId,
    rootAttributionStatus: record.rootAttributionStatus === "single" || record.rootAttributionStatus === "mixed"
      ? record.rootAttributionStatus
      : "unknown",
    agentDefinitionId: record.agentDefinitionId,
    workspaceId: record.workspaceId,
    taskId: record.taskId,
    teamName: record.teamName,
    agentName: record.agentName,
    runSummary: record.runSummary,
    runCreatedAt: record.runCreatedAt,
    memberDisplayName: record.memberDisplayName,
    firstObservedAt: record.firstObservedAt,
    latestObservedAt: record.latestObservedAt,
    latestObservation: {
      observedAt: record.latestObservedAt.toISOString(),
      generation: record.latestObservationGeneration === 0 ? 0 : 1,
      ordinal: record.latestObservationOrdinal,
    },
    qualityFlags: normalizeTokenUsageQualityFlags(Array.isArray(qualityParsed)
      ? qualityParsed.filter((item): item is string => typeof item === "string")
      : []),
    latestRuntimeKind: record.latestRuntimeKind,
    latestModelProvider: record.latestModelProvider,
    latestProviderName: record.latestProviderName,
    latestModelIdentifier: record.latestModelIdentifier,
    latestModelValue: record.latestModelValue,
    identitySummary: decodeTokenUsageIdentitySummary(record.identitySummaryJson),
    latestPromptTokens: record.latestPromptTokens,
    effectiveContextWindowTokens: record.effectiveContextWindowTokens,
    contextWindowUsagePercent: record.contextWindowUsagePercent,
    contextCompactionThresholdTokens: record.contextCompactionThresholdTokens,
    snapshotSeriesState: decodeSnapshotSeriesState(record.snapshotSeriesStateJson),
    claudeSdkUsageStateJson: record.claudeSdkUsageStateJson,
    recentIdempotencyDigests: decodeRecentIdempotencyDigests(record.recentIdempotencyDigestsJson),
  };
};
