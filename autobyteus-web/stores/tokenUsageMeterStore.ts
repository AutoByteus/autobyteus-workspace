import { defineStore } from 'pinia';
import { reactive } from 'vue';
import { getApolloClient } from '~/utils/apolloClient';
import {
  GET_AGENT_RUN_TOKEN_USAGE_SUMMARY,
  GET_AGENT_ORG_MEMBER_TOKEN_USAGE_SUMMARY,
  GET_STANDALONE_RUN_TOKEN_USAGE_SUMMARY,
  GET_TEAM_MEMBER_TOKEN_USAGE_SUMMARY,
  GET_TEAM_RUN_TOKEN_USAGE_SUMMARY,
} from '~/graphql/queries/token_usage_meter_queries';
import { mapTokenUsageRunSummaryDto } from '~/services/agentStreaming/tokenUsageRunSummaryMapper';
import type {
  TeamTokenUsageDetails,
  TokenUsageApiCostStatus,
  TokenUsageCacheState,
  TokenUsageRunSummary,
  TokenUsageUpdatedPayload,
} from '~/types/tokenUsageMeter';
import {
  forceMixedUnitPrices,
  mergeUnitPrices,
  unitPricesOrEmpty,
} from '~/stores/tokenUsageUnitPriceSummary';
import { emptyTeamAggregate } from '~/stores/tokenUsageTeamAggregate';
import { createTokenUsageThroughput } from '~/stores/tokenUsageThroughput';

export interface TeamTokenUsageMemberIdentity {
  teamRunId: string;
  agentRunId: string;
}
export interface AgentOrgTokenUsageMemberIdentity {
  orgRunId: string;
  memberAddress: string;
  agentRunId: string;
}

type TeamTokenUsageAggregateState = 'live_partial' | 'refresh_required' | 'record_backed';

type TeamTokenUsageAggregateEntry = {
  summary: TokenUsageRunSummary | null;
  state: TeamTokenUsageAggregateState;
  liveGeneration: number;
};

const normalizedId = (value: string | null | undefined): string => value?.trim() || '';
const memberCacheKey = (identity: TeamTokenUsageMemberIdentity): string =>
  `${identity.teamRunId}\u0000${identity.agentRunId}`;
const rate = (numerator: number, denominator: number): number | null => denominator > 0 ? numerator / denominator : null;
const addCost = (current: number | null, delta: number | null): number | null =>
  current === null && delta === null ? null : (current ?? 0) + (delta ?? 0);

const normalizedStatus = (status: string): TokenUsageApiCostStatus => (
  status === 'estimated' || status === 'price_missing' || status === 'partial_price_missing' || status === 'mixed' || status === 'local_no_api_bill'
) ? status : 'price_missing';

const mergeStatus = (
  current: TokenUsageApiCostStatus,
  next: string,
  priorReportCount: number,
): TokenUsageApiCostStatus => {
  const normalized = normalizedStatus(next);
  if (priorReportCount === 0) return normalized;
  return current === normalized ? current : 'mixed';
};

const mergeCurrency = (
  current: string | null,
  next: string | null,
): { currency: string | null; mixed: boolean } => {
  if (!next || next === current) return { currency: current, mixed: false };
  if (!current) return { currency: next, mixed: false };
  return { currency: null, mixed: true };
};

const mergeCacheState = (current: TokenUsageCacheState, next: string): TokenUsageCacheState => {
  if (current === 'positive' || next === 'positive') return 'positive';
  if (current === 'zero_reported' || next === 'zero_reported') return 'zero_reported';
  if (current === 'unsupported_or_local' && next === 'unsupported_or_local') return 'unsupported_or_local';
  if (current === 'not_reported' || next === 'not_reported') return 'not_reported';
  return 'unknown';
};

const mergeUniqueStrings = (current: string[], next: string[]): string[] => Array.from(new Set([...current, ...next].filter(Boolean))).sort();

const applyPersistedEventToPartialTeamAggregate = (
  summary: TokenUsageRunSummary,
  details: TeamTokenUsageDetails,
): TokenUsageRunSummary => {
  const grossInputDelta = details.meter_delta_input_tokens ?? 0;
  const outputDelta = details.meter_delta_output_tokens ?? 0;
  const totalDelta = details.meter_delta_total_tokens ?? grossInputDelta + outputDelta;
  const standardDelta = details.standard_input_tokens ?? 0;
  const cacheReadDelta = details.cache_read_input_tokens ?? 0;
  const cacheCreationDelta = details.cache_creation_input_tokens ?? 0;
  const cacheCreation5mDelta = details.cache_creation_5m_input_tokens ?? 0;
  const cacheCreation1hDelta = details.cache_creation_1h_input_tokens ?? 0;
  const reasoningDelta = details.reasoning_output_tokens ?? 0;
  const currencyMerge = summary.apiCostStatus === 'mixed' && summary.currency === null && summary.usageReportCount > 0
    ? { currency: null, mixed: true }
    : mergeCurrency(summary.currency, details.currency);
  const grossInputTokens = summary.grossInputTokens + grossInputDelta;
  const standardInputTokens = summary.standardInputTokens + standardDelta;
  const cacheReadInputTokens = summary.cacheReadInputTokens + cacheReadDelta;
  const cacheCreationInputTokens = summary.cacheCreationInputTokens + cacheCreationDelta;
  const cacheCreation5mInputTokens = summary.cacheCreation5mInputTokens + cacheCreation5mDelta;
  const cacheCreation1hInputTokens = summary.cacheCreation1hInputTokens + cacheCreation1hDelta;
  const outputTokens = summary.outputTokens + outputDelta;
  const reasoningOutputTokens = summary.reasoningOutputTokens + reasoningDelta;
  const mergedUnitPrices = mergeUnitPrices(summary.unitPrices, details);

  return {
    ...summary,
    grossInputTokens,
    standardInputTokens,
    cacheMissInputTokens: summary.cacheMissInputTokens + (details.cache_miss_input_tokens ?? standardDelta),
    cacheReadInputTokens,
    cacheCreationInputTokens,
    cacheCreation5mInputTokens,
    cacheCreation1hInputTokens,
    outputTokens,
    reasoningOutputTokens,
    billableOutputTokens: summary.billableOutputTokens + (details.billable_output_tokens ?? outputDelta),
    totalTokens: summary.totalTokens + totalDelta,
    cacheReadInputTokenRate: rate(cacheReadInputTokens, grossInputTokens),
    standardInputTokenRate: rate(standardInputTokens, grossInputTokens),
    cacheCreationInputTokenRate: rate(cacheCreationInputTokens, grossInputTokens),
    cacheState: mergeCacheState(summary.cacheState, details.cache_state),
    estimatedApiInputCost: currencyMerge.mixed ? null : addCost(summary.estimatedApiInputCost, details.estimated_api_input_cost),
    estimatedApiStandardInputCost: currencyMerge.mixed ? null : addCost(summary.estimatedApiStandardInputCost, details.estimated_api_standard_input_cost),
    estimatedApiCacheReadInputCost: currencyMerge.mixed ? null : addCost(summary.estimatedApiCacheReadInputCost, details.estimated_api_cache_read_input_cost),
    estimatedApiCacheCreationInputCost: currencyMerge.mixed ? null : addCost(summary.estimatedApiCacheCreationInputCost, details.estimated_api_cache_creation_input_cost),
    estimatedApiCacheCreation5mInputCost: currencyMerge.mixed ? null : addCost(summary.estimatedApiCacheCreation5mInputCost, details.estimated_api_cache_creation_5m_input_cost),
    estimatedApiCacheCreation1hInputCost: currencyMerge.mixed ? null : addCost(summary.estimatedApiCacheCreation1hInputCost, details.estimated_api_cache_creation_1h_input_cost),
    estimatedApiOutputCost: currencyMerge.mixed ? null : addCost(summary.estimatedApiOutputCost, details.estimated_api_output_cost),
    estimatedApiReasoningOutputCost: currencyMerge.mixed ? null : addCost(summary.estimatedApiReasoningOutputCost, details.estimated_api_reasoning_output_cost),
    estimatedApiTotalCost: currencyMerge.mixed ? null : addCost(summary.estimatedApiTotalCost, details.estimated_api_total_cost),
    currency: currencyMerge.currency,
    apiCostStatus: currencyMerge.mixed
      ? 'mixed'
      : mergeStatus(summary.apiCostStatus, details.api_cost_status, summary.usageReportCount),
    missingPriceDimensions: mergeUniqueStrings(summary.missingPriceDimensions, details.missing_price_dimensions),
    pricingPolicyKey: details.pricing_policy_key ?? summary.pricingPolicyKey,
    selectedPricingTierId: details.selected_pricing_tier_id ?? summary.selectedPricingTierId,
    unitPrices: currencyMerge.mixed
      ? forceMixedUnitPrices({
          standardInputTokens,
          cacheReadInputTokens,
          cacheCreationInputTokens,
          cacheCreation5mInputTokens,
          cacheCreation1hInputTokens,
          outputTokens,
          reasoningOutputTokens,
        })
      : mergedUnitPrices,
    // Reading-only and reconciliation events are not model calls (D-9).
    usageReportCount: summary.usageReportCount + (details.reports_model_call ? 1 : 0),
    latestSelectedRawModelId: details.run_summary_after_event?.latest_selected_raw_model_id
      ?? summary.latestSelectedRawModelId,
    hasCacheWriteRateAssumption: Boolean(summary.hasCacheWriteRateAssumption
      || details.quality_flags?.includes('claude_sdk_cache_write_1h_assumed')),
    updatedAt: details.observed_at,
  };
};

const normalizeRecordBackedSummary = (summary: TokenUsageRunSummary): TokenUsageRunSummary => {
  if (!summary.runId?.trim()) throw new Error('Record-backed token summary requires a run ID.');
  if (!Number.isSafeInteger(summary.usageReportCount) || summary.usageReportCount < 0) {
    throw new Error('Record-backed token summary requires a non-negative safe-integer usage report count.');
  }
  if (!Number.isSafeInteger(summary.revision) || summary.revision < 0) {
    throw new Error('Record-backed token summary requires a non-negative safe-integer revision.');
  }
  return { ...summary, unitPrices: unitPricesOrEmpty(summary.unitPrices) };
};

export const useTokenUsageMeterStore = defineStore('tokenUsageMeter', () => {
  const runSummaries = reactive<Record<string, TokenUsageRunSummary>>({});
  const teamMemberSummaries = reactive<Record<string, TokenUsageRunSummary>>({});
  const teamAggregateEntries = reactive<Record<string, TeamTokenUsageAggregateEntry>>({});
  // The same usage event on a member and its Team stream feeds two different projections.
  const seenRunUsage = new Set<string>();
  const seenTeamUsage = new Set<string>();
  // A failed or still-running first read is in use, even without a summary yet.
  const requestedRuns = new Set<string>();
  const requestedMembers = new Set<string>();
  const requestedTeams = new Set<string>();
  const requestedStandalone = new Set<string>();
  const repeatStandalone = new Set<string>();
  const teamAggregateRequests = new Map<string, Promise<TokenUsageRunSummary | null>>();
  /** Standalone run roll-ups (host plus delegated copies), apart from the host's exact live summary. */
  const standaloneRunSummaries = reactive<Record<string, TokenUsageRunSummary>>({});
  const standaloneRunRequests = new Map<string, Promise<TokenUsageRunSummary | null>>();

  const throughput = createTokenUsageThroughput();

  function getRunSummary(runId: string | null | undefined): TokenUsageRunSummary | null {
    const id = normalizedId(runId);
    return id ? runSummaries[id] ?? null : null;
  }

  function getTeamMemberSummary(identity: TeamTokenUsageMemberIdentity): TokenUsageRunSummary | null {
    const teamRunId = normalizedId(identity.teamRunId);
    const agentRunId = normalizedId(identity.agentRunId);
    return teamRunId && agentRunId
      ? teamMemberSummaries[memberCacheKey({ teamRunId, agentRunId })] ?? null
      : null;
  }

  function getTeamSummary(teamRunId: string | null | undefined): TokenUsageRunSummary | null {
    const id = normalizedId(teamRunId);
    return id ? teamAggregateEntries[id]?.summary ?? null : null;
  }

  function isRunSummaryInUse(runId: string): boolean {
    return requestedRuns.has(runId) || Boolean(getRunSummary(runId));
  }

  function isStandaloneRunSummaryInUse(runId: string): boolean {
    return requestedStandalone.has(runId) || Boolean(getStandaloneRunSummary(runId));
  }

  function isTeamMemberSummaryInUse(identity: TeamTokenUsageMemberIdentity): boolean {
    return requestedMembers.has(memberCacheKey(identity)) || Boolean(getTeamMemberSummary(identity));
  }

  function getTeamRunSummaryHydrationGeneration(teamRunId: string | null | undefined): number {
    const id = normalizedId(teamRunId);
    return id ? teamAggregateEntries[id]?.liveGeneration ?? 0 : 0;
  }

  function requireTeamRunSummaryRefresh(teamRunId: string): void {
    const current = teamAggregateEntries[teamRunId];
    if (!current && !requestedTeams.has(teamRunId)) return;
    teamAggregateEntries[teamRunId] = {
      summary: current?.summary ?? null,
      state: 'refresh_required',
      liveGeneration: (current?.liveGeneration ?? 0) + 1,
    };
  }

  function needsTeamRunSummaryHydration(teamRunId: string | null | undefined): boolean {
    const id = normalizedId(teamRunId);
    return Boolean(id && teamAggregateEntries[id]?.state !== 'record_backed');
  }

  function upsertRecordBackedAgentRunSummary(input: {
    runId: string;
    summary: TokenUsageRunSummary;
  }): boolean {
    const runId = normalizedId(input.runId);
    const summary = normalizeRecordBackedSummary(input.summary);
    if (!runId || summary.runId !== runId) {
      throw new Error('Standalone token summary returned a different AgentRun ID.');
    }
    const current = runSummaries[runId];
    // Revision, not the model-call count, orders summaries: a reading-only save keeps the count (D-9).
    if (current && summary.revision <= current.revision) return false;
    runSummaries[runId] = summary;
    return true;
  }

  function upsertRecordBackedTeamMemberSummary(input: TeamTokenUsageMemberIdentity & {
    summary: TokenUsageRunSummary;
  }): boolean {
    const teamRunId = normalizedId(input.teamRunId);
    const agentRunId = normalizedId(input.agentRunId);
    const summary = normalizeRecordBackedSummary(input.summary);
    if (!teamRunId || !agentRunId || summary.runId !== agentRunId || summary.rootTeamRunId !== teamRunId) {
      throw new Error('Team member token summary returned a different run identity.');
    }
    const key = memberCacheKey({ teamRunId, agentRunId });
    const current = teamMemberSummaries[key];
    if (current && summary.revision <= current.revision) return false;
    teamMemberSummaries[key] = summary;
    return true;
  }

  function applyTokenUsageUpdated(payload: TokenUsageUpdatedPayload): boolean {
    const runId = normalizedId(payload.run_id);
    if (!runId) return false;
    const seenKey = payload.usage_event_id || payload.idempotency_key;
    if (seenRunUsage.has(seenKey)) return false;
    seenRunUsage.add(seenKey);
    if (!seenTeamUsage.has(seenKey)) throughput.record(runId, payload);
    if (!payload.run_summary_after_event) return false;
    const summary = mapTokenUsageRunSummaryDto(payload.run_summary_after_event, { runId });
    return upsertRecordBackedAgentRunSummary({ runId, summary });
  }

  function applyTeamTokenUsage(
    rootTeamRunId: string,
    agentRunId: string,
    details: TeamTokenUsageDetails,
  ): boolean {
    const teamRunId = normalizedId(rootTeamRunId);
    const runId = normalizedId(agentRunId);
    if (!teamRunId || !runId || details.agent_run_id !== runId) return false;
    const seenKey = details.usage_event_id || details.idempotency_key;
    if (seenTeamUsage.has(seenKey)) return false;
    seenTeamUsage.add(seenKey);
    if (!seenRunUsage.has(seenKey)) throughput.record(runId, details);
    if (!details.run_summary_after_event) return false;
    const summary = mapTokenUsageRunSummaryDto(details.run_summary_after_event, {
      runId,
      rootTeamRunId: teamRunId,
    });
    const updated = upsertRecordBackedTeamMemberSummary({ teamRunId, agentRunId: runId, summary });
    if (!details.reports_model_call && details.meter_delta_total_tokens === 0) return updated;

    const current = teamAggregateEntries[teamRunId];
    const liveGeneration = (current?.liveGeneration ?? 0) + 1;
    if (!current || current.state === 'live_partial') {
      teamAggregateEntries[teamRunId] = {
        summary: applyPersistedEventToPartialTeamAggregate(
          current?.summary ?? emptyTeamAggregate(teamRunId),
          details,
        ),
        state: 'live_partial',
        liveGeneration,
      };
    } else {
      requireTeamRunSummaryRefresh(teamRunId);
    }
    return true;
  }

  async function fetchAgentRunSummary(runIdValue: string): Promise<TokenUsageRunSummary | null> {
    const runId = normalizedId(runIdValue);
    if (!runId) return null;
    requestedRuns.add(runId);
    const client = getApolloClient();
    const { data } = await client.query({
      query: GET_AGENT_RUN_TOKEN_USAGE_SUMMARY,
      variables: { runId },
      fetchPolicy: 'network-only',
      context: { queryDeduplication: false },
    });
    const summary = data?.getAgentRunTokenUsageSummary as TokenUsageRunSummary | undefined;
    if (!summary) return null;
    upsertRecordBackedAgentRunSummary({ runId, summary });
    return getRunSummary(runId);
  }

  function getStandaloneRunSummary(runId: string | null | undefined): TokenUsageRunSummary | null {
    const id = normalizedId(runId);
    return id ? standaloneRunSummaries[id] ?? null : null;
  }

  /** A standalone run's roll-up; a refetch never moves it back to an older revision. */
  function upsertRecordBackedStandaloneRunSummary(input: {
    runId: string;
    summary: TokenUsageRunSummary;
  }): boolean {
    const runId = normalizedId(input.runId);
    const summary = normalizeRecordBackedSummary(input.summary);
    if (!runId || summary.runId !== runId) {
      throw new Error('Standalone run token summary returned a different AgentRun ID.');
    }
    const current = standaloneRunSummaries[runId];
    if (current && summary.revision < current.revision) return false;
    standaloneRunSummaries[runId] = summary;
    return true;
  }

  /** Coalesce asks during one read into one follow-up, including when the old connection fails. */
  function fetchStandaloneRunSummary(runIdValue: string): Promise<TokenUsageRunSummary | null> {
    const runId = normalizedId(runIdValue);
    if (!runId) return Promise.resolve(null);
    requestedStandalone.add(runId);
    const existing = standaloneRunRequests.get(runId);
    if (existing) {
      repeatStandalone.add(runId);
      return existing;
    }
    const request = (async () => {
      try {
        do {
          repeatStandalone.delete(runId);
          try {
            const { data } = await getApolloClient().query({
              query: GET_STANDALONE_RUN_TOKEN_USAGE_SUMMARY,
              variables: { runId },
              fetchPolicy: 'network-only',
            });
            const summary = data?.getStandaloneRunTokenUsageSummary as TokenUsageRunSummary | undefined;
            if (summary) upsertRecordBackedStandaloneRunSummary({ runId, summary });
          } catch (error) {
            if (!repeatStandalone.has(runId)) throw error;
          }
        } while (repeatStandalone.has(runId));
        return getStandaloneRunSummary(runId);
      } finally {
        standaloneRunRequests.delete(runId);
      }
    })();
    standaloneRunRequests.set(runId, request);
    return request;
  }

  async function refreshTeamRunSummaryUntilStable(teamRunId: string): Promise<TokenUsageRunSummary | null> {
    while (true) {
      const generation = getTeamRunSummaryHydrationGeneration(teamRunId);
      let response: TokenUsageRunSummary | undefined;
      try {
        const { data } = await getApolloClient().query({
          query: GET_TEAM_RUN_TOKEN_USAGE_SUMMARY,
          variables: { teamRunId },
          fetchPolicy: 'network-only',
        });
        response = data?.getTeamRunTokenUsageSummary;
      } catch (error) {
        if (generation !== getTeamRunSummaryHydrationGeneration(teamRunId)) continue;
        throw error;
      }
      const liveGeneration = getTeamRunSummaryHydrationGeneration(teamRunId);
      const stable = generation === liveGeneration;
      if (!response) {
        if (stable) return null;
        continue;
      }
      const summary = normalizeRecordBackedSummary(response);
      if (summary.runId !== teamRunId || (summary.rootTeamRunId !== null && summary.rootTeamRunId !== teamRunId)) {
        throw new Error('Team token summary returned a different TeamRun identity.');
      }
      teamAggregateEntries[teamRunId] = {
        summary,
        state: stable ? 'record_backed' : 'refresh_required',
        liveGeneration,
      };
      if (stable) return summary;
    }
  }

  function fetchTeamRunSummary(teamRunIdValue: string): Promise<TokenUsageRunSummary | null> {
    const teamRunId = normalizedId(teamRunIdValue);
    if (!teamRunId) return Promise.resolve(null);
    requestedTeams.add(teamRunId);
    const existing = teamAggregateRequests.get(teamRunId);
    if (existing) return existing;
    const request = (async () => {
      try {
        return await refreshTeamRunSummaryUntilStable(teamRunId);
      } finally {
        teamAggregateRequests.delete(teamRunId);
      }
    })();
    teamAggregateRequests.set(teamRunId, request);
    return request;
  }

  async function fetchTeamMemberSummary(input: TeamTokenUsageMemberIdentity): Promise<TokenUsageRunSummary | null> {
    const teamRunId = normalizedId(input.teamRunId);
    const agentRunId = normalizedId(input.agentRunId);
    if (!teamRunId || !agentRunId) return null;
    requestedMembers.add(memberCacheKey({ teamRunId, agentRunId }));
    const client = getApolloClient();
    const { data } = await client.query({
      query: GET_TEAM_MEMBER_TOKEN_USAGE_SUMMARY,
      variables: { teamRunId, agentRunId },
      fetchPolicy: 'network-only',
      context: { queryDeduplication: false },
    });
    const summary = data?.getTeamMemberTokenUsageSummary as TokenUsageRunSummary | undefined;
    if (!summary) return null;
    upsertRecordBackedTeamMemberSummary({ teamRunId, agentRunId, summary });
    return getTeamMemberSummary({ teamRunId, agentRunId });
  }

  async function fetchAgentOrgMemberSummary(
    input: AgentOrgTokenUsageMemberIdentity,
  ): Promise<TokenUsageRunSummary | null> {
    const orgRunId = normalizedId(input.orgRunId);
    const memberAddress = normalizedId(input.memberAddress);
    const agentRunId = normalizedId(input.agentRunId);
    if (!orgRunId || !memberAddress || !agentRunId) return null;
    requestedRuns.add(agentRunId);
    const client = getApolloClient();
    const { data } = await client.query({
      query: GET_AGENT_ORG_MEMBER_TOKEN_USAGE_SUMMARY,
      variables: { orgRunId, memberAddress, agentRunId },
      fetchPolicy: 'network-only',
      context: { queryDeduplication: false },
    });
    const summary = data?.getAgentOrgMemberTokenUsageSummary as TokenUsageRunSummary | undefined;
    if (!summary || summary.runId !== agentRunId || summary.rootTeamRunId !== null) {
      throw new Error('AgentOrg member token summary returned a different root/member identity.');
    }
    upsertRecordBackedAgentRunSummary({ runId: agentRunId, summary });
    return getRunSummary(agentRunId);
  }

  return {
    getRunTps: throughput.getRunTps,
    getRunSummary,
    getStandaloneRunSummary,
    getTeamMemberSummary,
    getTeamSummary,
    getTeamRunSummaryHydrationGeneration,
    isRunSummaryInUse,
    isStandaloneRunSummaryInUse,
    isTeamMemberSummaryInUse,
    requireTeamRunSummaryRefresh,
    needsTeamRunSummaryHydration,
    upsertRecordBackedAgentRunSummary,
    upsertRecordBackedStandaloneRunSummary,
    upsertRecordBackedTeamMemberSummary,
    applyTokenUsageUpdated,
    applyTeamTokenUsage,
    fetchAgentRunSummary,
    fetchStandaloneRunSummary,
    fetchTeamRunSummary,
    fetchTeamMemberSummary,
    fetchAgentOrgMemberSummary,
  };
});
