// Usage in a period of UTC days (autobyteus-687, data contract C-6).
import type { RuntimeModelUsage, UsageMoney, UsageTotals } from '~/types/usageFigures';

export type TokenUsageAnalyticsRangePreset = 'THIS_MONTH' | 'LAST_MONTH' | 'LAST_3_MONTHS' | 'LAST_12_MONTHS' | 'CUSTOM';
export type TokenUsageAnalyticsMetric = 'TOKENS' | 'SPEND';
export type TokenUsageAnalyticsGrouping = 'RUNTIME_MODEL' | 'RUNTIME' | 'PROVIDER' | 'ORGANIZATION' | 'MODEL';

export interface TokenUsageAnalyticsRow extends RuntimeModelUsage { provider: string; modelKey: string }
export interface TokenUsageAnalyticsBucket extends UsageMoney { bucketStart: string; bucketEndExclusive: string; tokens: number }
export interface TokenUsageAnalyticsOption { key: string; displayName: string }
export interface TokenUsageAnalyticsResult {
  appliedRange: { startTime: string; endTimeExclusive: string };
  coverage: { status: 'FULL' | 'PARTIAL' | 'UNAVAILABLE'; coverageStart: string };
  appliedFilters: { runtimeKind: string | null; providerKey: string | null; modelKey: string | null };
  figures: UsageTotals & { runtimeModels: TokenUsageAnalyticsRow[] };
  /** Set when the period starts before it was recorded how usage was paid: since when it is. */
  countsFrom: string | null;
  trendBuckets: TokenUsageAnalyticsBucket[];
  filterOptions: { runtimeKinds: string[]; providers: TokenUsageAnalyticsOption[]; models: TokenUsageAnalyticsOption[] };
}

export interface TokenUsageAnalyticsSelection {
  rangePreset: TokenUsageAnalyticsRangePreset;
  startDate: string;
  endDate: string;
  runtimeKind: string | null;
  providerKey: string | null;
  modelKey: string | null;
}
