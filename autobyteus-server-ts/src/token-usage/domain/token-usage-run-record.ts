import type { TokenUsageUpdatedPayload } from "../../agent-execution/domain/agent-run-token-usage.js";
import type { DistinctValueSummary } from "./token-usage-distinct-value-summary.js";
import type {
  AdmissionMarker,
  RecentTokenUsageIdentityDigest,
  SnapshotSeriesCheckpoint,
} from "./token-usage-snapshot-checkpoint.js";

export interface TokenUsageIdentitySummary {
  runtimeKinds: DistinctValueSummary<string>;
  modelProviders: DistinctValueSummary<string>;
  providerNames: DistinctValueSummary<string>;
  modelIdentifiers: DistinctValueSummary<string>;
  modelValues: DistinctValueSummary<string>;
  rootTeamRunIds: DistinctValueSummary<string>;
}

/** A run's identity, latest reading and reconciliation state. Its usage and cost are in its runtime-model rows. */
export interface TokenUsageRunRecord {
  runId: string;
  revision: bigint;
  persistedAt: Date;
  rootTeamRunId: string | null;
  rootAttributionStatus: "unknown" | "single" | "mixed";
  agentDefinitionId: string | null;
  workspaceId: string | null;
  taskId: string | null;
  teamName: string | null;
  agentName: string | null;
  runSummary: string | null;
  runCreatedAt: Date | null;
  memberDisplayName: string | null;
  firstObservedAt: Date;
  latestObservedAt: Date;
  latestObservation: AdmissionMarker;
  qualityFlags: string[];
  latestRuntimeKind: string | null;
  latestModelProvider: string | null;
  latestProviderName: string | null;
  latestModelIdentifier: string | null;
  latestModelValue: string | null;
  identitySummary: TokenUsageIdentitySummary;
  latestPromptTokens: bigint | null;
  effectiveContextWindowTokens: bigint | null;
  contextWindowUsagePercent: number | null;
  contextCompactionThresholdTokens: bigint | null;
  snapshotSeriesState: SnapshotSeriesCheckpoint[];
  claudeSdkUsageStateJson: string | null;
  recentIdempotencyDigests: RecentTokenUsageIdentityDigest[];
}

export type TokenUsageFoldObservation = Readonly<{
  payload: TokenUsageUpdatedPayload;
}>;
