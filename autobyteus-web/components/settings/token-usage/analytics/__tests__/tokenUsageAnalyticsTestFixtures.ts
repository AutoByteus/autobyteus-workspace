import { toRuntimeModelUsage } from '~/services/agentStreaming/tokenUsageRunSummaryMapper';
import { usageRowAnswer } from '~/test-support/usageFigures';
import type { TokenUsageAnalyticsBucket, TokenUsageAnalyticsResult, TokenUsageAnalyticsRow } from '~/types/tokenUsageAnalytics';

/** A row of the period, from its answer. */
export const analyticsRow = (answer: ReturnType<typeof usageRowAnswer> = usageRowAnswer(), provider = 'Anthropic', modelKey = answer.modelDisplayName ?? ''): TokenUsageAnalyticsRow =>
  ({ ...toRuntimeModelUsage(answer), provider, modelKey });

export const bucket = (start: string, end: string, overrides: Partial<TokenUsageAnalyticsBucket> = {}): TokenUsageAnalyticsBucket => ({
  bucketStart: `${start}T00:00:00.000Z`, bucketEndExclusive: `${end}T00:00:00.000Z`,
  tokens: 10, billedCost: 0.1, unbilledApiPriceCost: null, otherCost: null, unpricedTokens: 0, ...overrides,
});

type Figures = TokenUsageAnalyticsResult['figures'];
export const analyticsResult = ({ figures, ...overrides }: Partial<Omit<TokenUsageAnalyticsResult, 'figures'>> & { figures?: Partial<Figures> } = {}): TokenUsageAnalyticsResult => ({
  appliedRange: { startTime: '2026-08-01T00:00:00.000Z', endTimeExclusive: '2026-08-23T00:00:00.000Z' },
  coverage: { status: 'FULL', coverageStart: '2025-01-01T00:00:00.000Z' },
  appliedFilters: { runtimeKind: null, providerKey: null, modelKey: null },
  countsFrom: null,
  figures: {
    inputTokens: 400_000, outputTokens: 7_000, cacheReadRate: 0.625, cacheState: 'positive', billedCost: 0.51, unbilledApiPriceCost: null,
    otherCost: null, unpricedTokens: 0, runtimeModels: [analyticsRow()], ...figures,
  },
  trendBuckets: [],
  filterOptions: { runtimeKinds: [], providers: [], models: [] },
  ...overrides,
});
