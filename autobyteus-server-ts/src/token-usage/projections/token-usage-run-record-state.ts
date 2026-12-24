import {
  isUncountedCallsTurn,
  modelCallsOf,
  type TokenUsageApiCostStatus,
  type TokenUsageUpdatedPayload,
} from "../../agent-execution/domain/agent-run-token-usage.js";
import { summarizeCacheState } from "../domain/token-usage-component-basis.js";
import {
  distinctValueOrNull,
  mergeDistinctValueWith,
  unknownDistinctValue,
} from "../domain/token-usage-distinct-value-summary.js";
import {
  TOKEN_USAGE_COST_FIELDS,
  TOKEN_USAGE_TOKEN_FIELDS,
  type TokenUsageCostTotals,
  type TokenUsageTokenTotals,
} from "../domain/token-usage-accounting-summary.js";
import {
  RUNTIME_MODEL_TOKEN_FIELDS,
  runtimeModelKey,
  type RuntimeModelIdentity,
  type RuntimeModelTokenTotals,
  type TokenUsageRuntimeModelRow,
} from "../domain/runtime-model.js";
import type { TokenUsageIdentitySummary, TokenUsageRunRecord } from "../domain/token-usage-run-record.js";
import {
  compareAdmissionMarkers,
  type AdmissionMarker,
} from "../domain/token-usage-snapshot-checkpoint.js";
import {
  emptyTokenUsagePricingSummary,
  mergeTokenUsagePricingSummaries,
  pricingSummaryFromPayload,
} from "./token-usage-pricing-summary.js";

const nullableDate = (value: string | null): Date | null => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};
const nullableBigInt = (value: number | null, field: string): bigint | null => {
  if (value === null) return null;
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Token usage field '${field}' is outside JavaScript SafeInt.`);
  }
  return BigInt(value);
};
const nonNegativeBigInt = (value: number | null, field: string): bigint => nullableBigInt(value, field) ?? 0n;
const addCost = (left: number | null, right: number | null): number | null => {
  if (left === null && right === null) return null;
  const result = (left ?? 0) + (right ?? 0);
  if (!Number.isFinite(result)) throw new Error("Token usage cumulative cost is not finite.");
  return result;
};
const firstNonblank = (current: string | null, next: string | null): string | null =>
  current ?? (next?.trim() || null);
const summarizeAdmittedCacheState = (
  record: Pick<TokenUsageRunRecord, "cacheState" | "usageReportCount" | "tokenTotals">,
  next: TokenUsageUpdatedPayload["cache_state"],
): TokenUsageUpdatedPayload["cache_state"] =>
  record.usageReportCount === 0n && record.tokenTotals.accounting_total_tokens === 0n
    ? next
    : summarizeCacheState([record.cacheState, next]);

export const emptyTokenUsageTokenTotals = (): TokenUsageTokenTotals => Object.fromEntries(
  TOKEN_USAGE_TOKEN_FIELDS.map((field) => [field, 0n]),
) as TokenUsageTokenTotals;

export const emptyTokenUsageCostTotals = (): TokenUsageCostTotals => Object.fromEntries(
  TOKEN_USAGE_COST_FIELDS.map((field) => [field, null]),
) as TokenUsageCostTotals;

export const emptyTokenUsageIdentitySummary = (): TokenUsageIdentitySummary => ({
  runtimeKinds: unknownDistinctValue(),
  modelProviders: unknownDistinctValue(),
  providerNames: unknownDistinctValue(),
  modelIdentifiers: unknownDistinctValue(),
  modelValues: unknownDistinctValue(),
  rootTeamRunIds: unknownDistinctValue(),
});

export const createEmptyRunRecord = (
  payload: TokenUsageUpdatedPayload,
  marker: AdmissionMarker,
): TokenUsageRunRecord => {
  const observedAt = new Date(marker.observedAt);
  if (Number.isNaN(observedAt.getTime())) throw new Error("Token usage observation time is invalid.");
  return {
    runId: payload.run_id,
    revision: 0n,
    persistedAt: new Date(),
    rootTeamRunId: null,
    rootAttributionStatus: "unknown",
    agentDefinitionId: payload.agent_definition_id,
    workspaceId: payload.workspace_id,
    taskId: payload.task_id,
    teamName: payload.team_name,
    agentName: payload.agent_name,
    runSummary: payload.run_summary,
    runCreatedAt: nullableDate(payload.run_created_at),
    memberDisplayName: payload.member_display_name,
    firstObservedAt: observedAt,
    latestObservedAt: observedAt,
    latestObservation: marker,
    usageReportCount: 0n,
    tokenTotals: emptyTokenUsageTokenTotals(),
    costTotals: emptyTokenUsageCostTotals(),
    cacheState: "unknown",
    currency: null,
    apiCostStatus: "price_missing",
    pricingSummary: emptyTokenUsagePricingSummary(),
    qualityFlags: [],
    latestRuntimeKind: null,
    latestModelProvider: null,
    latestProviderName: null,
    latestModelIdentifier: null,
    latestModelValue: null,
    identitySummary: emptyTokenUsageIdentitySummary(),
    latestPromptTokens: null,
    effectiveContextWindowTokens: null,
    contextWindowUsagePercent: null,
    contextCompactionThresholdTokens: null,
    snapshotSeriesState: [],
    claudeSdkUsageStateJson: null,
    recentIdempotencyDigests: [],
  };
};

/** True when the observation adds tokens or stands for a model call; only then are the row, the day and the facet touched. */
export const tokenUsageObservationContributes = (payload: TokenUsageUpdatedPayload): boolean =>
  modelCallsOf(payload) > 0 || TOKEN_USAGE_TOKEN_FIELDS.some((field) => (payload[field] ?? 0) > 0);

/**
 * Only contributions add tokens; only reported calls increment the call count. A latest
 * uncounted turn also sets the runtime and model and clears the previous context reading.
 * Every save advances `revision`, the live freshness key.
 */
export const applyTokenUsageContribution = (input: {
  record: TokenUsageRunRecord;
  payload: TokenUsageUpdatedPayload;
  marker: AdmissionMarker;
}): TokenUsageRunRecord => {
  const { record, payload, marker } = input;
  const isLatest = compareAdmissionMarkers(marker, record.latestObservation) >= 0;
  const contributes = tokenUsageObservationContributes(payload);
  const uncountedTurn = isUncountedCallsTurn(payload);
  const latestCall = isLatest && (payload.reports_model_call || uncountedTurn);
  const latestReading = isLatest && (payload.latest_prompt_tokens !== null || uncountedTurn);
  const identitySummary: TokenUsageIdentitySummary = {
    runtimeKinds: mergeDistinctValueWith(record.identitySummary.runtimeKinds, payload.runtime_kind),
    modelProviders: mergeDistinctValueWith(record.identitySummary.modelProviders, payload.model_provider),
    providerNames: mergeDistinctValueWith(record.identitySummary.providerNames, payload.provider_name),
    modelIdentifiers: mergeDistinctValueWith(record.identitySummary.modelIdentifiers, payload.model_identifier),
    modelValues: mergeDistinctValueWith(record.identitySummary.modelValues, payload.model_value),
    rootTeamRunIds: mergeDistinctValueWith(record.identitySummary.rootTeamRunIds, payload.root_team_run_id),
  };
  const pricingSummary = contributes
    ? mergeTokenUsagePricingSummaries(record.pricingSummary, pricingSummaryFromPayload(payload))
    : record.pricingSummary;
  const rootSummary = identitySummary.rootTeamRunIds;
  const nextDate = new Date(marker.observedAt);
  return {
    ...record,
    revision: record.revision + 1n,
    persistedAt: new Date(),
    rootTeamRunId: distinctValueOrNull(rootSummary),
    rootAttributionStatus: rootSummary.status,
    agentDefinitionId: firstNonblank(record.agentDefinitionId, payload.agent_definition_id),
    workspaceId: firstNonblank(record.workspaceId, payload.workspace_id),
    taskId: firstNonblank(record.taskId, payload.task_id),
    teamName: firstNonblank(record.teamName, payload.team_name),
    agentName: firstNonblank(record.agentName, payload.agent_name),
    runSummary: firstNonblank(record.runSummary, payload.run_summary),
    runCreatedAt: record.runCreatedAt ?? nullableDate(payload.run_created_at),
    memberDisplayName: firstNonblank(record.memberDisplayName, payload.member_display_name),
    firstObservedAt: nextDate < record.firstObservedAt ? nextDate : record.firstObservedAt,
    latestObservedAt: isLatest ? nextDate : record.latestObservedAt,
    latestObservation: isLatest ? marker : record.latestObservation,
    usageReportCount: record.usageReportCount + BigInt(modelCallsOf(payload)),
    tokenTotals: Object.fromEntries(TOKEN_USAGE_TOKEN_FIELDS.map((field) => [
      field,
      record.tokenTotals[field] + (contributes ? nonNegativeBigInt(payload[field], field) : 0n),
    ])) as TokenUsageTokenTotals,
    costTotals: Object.fromEntries(TOKEN_USAGE_COST_FIELDS.map((field) => [
      field,
      contributes ? addCost(record.costTotals[field], payload[field]) : record.costTotals[field],
    ])) as TokenUsageCostTotals,
    cacheState: contributes
      ? summarizeAdmittedCacheState(record, payload.cache_state)
      : record.cacheState,
    currency: distinctValueOrNull(pricingSummary.currencies),
    apiCostStatus: (pricingSummary.apiCostStatuses.status === "single"
      ? pricingSummary.apiCostStatuses.value
      : pricingSummary.apiCostStatuses.status === "mixed" ? "mixed" : "price_missing") as TokenUsageApiCostStatus,
    pricingSummary,
    qualityFlags: [...new Set([...record.qualityFlags, ...payload.quality_flags])],
    latestRuntimeKind: latestCall ? payload.runtime_kind : record.latestRuntimeKind,
    latestModelProvider: latestCall ? payload.model_provider : record.latestModelProvider,
    latestProviderName: latestCall ? payload.provider_name : record.latestProviderName,
    latestModelIdentifier: latestCall ? payload.model_identifier : record.latestModelIdentifier,
    latestModelValue: latestCall ? payload.model_value : record.latestModelValue,
    identitySummary,
    latestPromptTokens: latestReading
      ? nullableBigInt(payload.latest_prompt_tokens, "latest_prompt_tokens")
      : record.latestPromptTokens,
    effectiveContextWindowTokens: latestReading
      ? nullableBigInt(payload.effective_context_window_tokens, "effective_context_window_tokens")
      : record.effectiveContextWindowTokens,
    contextWindowUsagePercent: latestReading ? payload.context_window_usage_percent : record.contextWindowUsagePercent,
    contextCompactionThresholdTokens: latestReading
      ? nullableBigInt(payload.context_compaction_threshold_tokens, "context_compaction_threshold_tokens")
      : record.contextCompactionThresholdTokens,
  };
};

const nonblank = (value: string | null): string | null => value?.trim() || null;

/** Who served and paid the call: the identity of its row and of its daily row. */
export const runtimeModelIdentityOf = (payload: TokenUsageUpdatedPayload): RuntimeModelIdentity => ({
  runtimeKind: nonblank(payload.runtime_kind),
  modelProvider: nonblank(payload.model_provider),
  providerName: nonblank(payload.provider_name),
  modelIdentifier: nonblank(payload.model_identifier),
  modelValue: nonblank(payload.model_value),
  billing: payload.billing,
  keyId: nonblank(payload.key_id),
});

/** The contribution added to its runtime model's row: the run's own one, or a new row at the first use. */
export const addToRuntimeModelRow = (input: {
  runId: string;
  rows: readonly TokenUsageRuntimeModelRow[];
  payload: TokenUsageUpdatedPayload;
}): TokenUsageRuntimeModelRow => {
  const { payload } = input;
  const identity = runtimeModelIdentityOf(payload);
  const key = runtimeModelKey(identity);
  const current = input.rows.find((row) => row.runtimeModelKey === key);
  const observedAt = new Date(payload.observed_at);
  const added = pricingSummaryFromPayload(payload);
  return {
    runId: input.runId,
    runtimeModelKey: key,
    identity,
    firstObservedAt: current && current.firstObservedAt <= observedAt ? current.firstObservedAt : observedAt,
    modelCallCount: (current?.modelCallCount ?? 0n) + BigInt(modelCallsOf(payload)),
    tokenTotals: Object.fromEntries(RUNTIME_MODEL_TOKEN_FIELDS.map((field) => [
      field, (current?.tokenTotals[field] ?? 0n) + nonNegativeBigInt(payload[field], field),
    ])) as RuntimeModelTokenTotals,
    costTotals: Object.fromEntries(TOKEN_USAGE_COST_FIELDS.map((field) => [
      field, addCost(current?.costTotals[field] ?? null, payload[field]),
    ])) as TokenUsageCostTotals,
    cacheState: current ? summarizeCacheState([current.cacheState, payload.cache_state]) : payload.cache_state,
    pricingSummary: current ? mergeTokenUsagePricingSummaries(current.pricingSummary, added) : added,
  };
};
