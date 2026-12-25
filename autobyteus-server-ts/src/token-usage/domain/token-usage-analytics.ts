import type { RuntimeModelUsage } from "./runtime-model.js";
import type { NamedRuntimeModelFigures, NamedUsageFigures, UsageMoneyFigures, UsageTokenFigures } from "./usage-figures.js";

export const TOKEN_USAGE_ANALYTICS_COVERAGE_ID = 1;
export type TokenUsageAnalyticsRangePreset = "THIS_MONTH" | "LAST_MONTH" | "LAST_3_MONTHS" | "LAST_12_MONTHS" | "CUSTOM";
export type TokenUsageAnalyticsGranularity = "DAY" | "WEEK" | "MONTH";
export type TokenUsageAnalyticsCoverageStatus = "FULL" | "PARTIAL" | "UNAVAILABLE";

export interface TokenUsageAnalyticsInput {
  rangePreset: TokenUsageAnalyticsRangePreset;
  startTime: Date;
  endTimeExclusive: Date;
  runtimeKind: string | null;
  providerKey: string | null;
  modelKey: string | null;
}

export interface TokenUsageAnalyticsRange {
  startTime: Date;
  endTimeExclusive: Date;
}

export interface TokenUsageAnalyticsRangePlan {
  preset: TokenUsageAnalyticsRangePreset;
  selected: TokenUsageAnalyticsRange;
  granularity: TokenUsageAnalyticsGranularity;
}

/** One UTC day's usage of one runtime model at one price. */
export interface TokenUsageAnalyticsDailyFacet extends RuntimeModelUsage {
  bucketStart: Date;
  facetKey: string;
  providerKey: string;
  modelKey: string;
}

/** What one call adds to its daily facet. A facet stores no count of tokens without a price: it follows from its price. */
export interface TokenUsageAnalyticsFacetIncrement extends Omit<TokenUsageAnalyticsDailyFacet, "unpricedTokens"> {
  latestObservedAt: Date;
}

export interface TokenUsageAnalyticsSnapshot {
  coverageStart: Date;
  /** Since when this node records how usage is paid; null when it did from its first call. */
  billingRecordedFrom: Date | null;
  selectedFacets: TokenUsageAnalyticsDailyFacet[];
  filterFacets: TokenUsageAnalyticsDailyFacet[];
}

export interface TokenUsageAnalyticsCoverage {
  status: TokenUsageAnalyticsCoverageStatus;
  coverageStart: Date;
}

export interface TokenUsageAnalyticsBucket {
  bucketStart: Date;
  bucketEndExclusive: Date;
  figures: UsageTokenFigures & UsageMoneyFigures;
}

export interface TokenUsageAnalyticsRow extends NamedRuntimeModelFigures {
  provider_display_name: string;
  model_key: string;
}

export interface TokenUsageAnalyticsFilterOptions {
  runtimeKinds: string[];
  providers: Array<{ key: string; displayName: string }>;
  models: Array<{ key: string; displayName: string }>;
}

export interface TokenUsageAnalyticsResult {
  appliedRange: TokenUsageAnalyticsRange & { preset: TokenUsageAnalyticsRangePreset; granularity: TokenUsageAnalyticsGranularity };
  appliedFilters: { runtimeKind: string | null; providerKey: string | null; modelKey: string | null };
  coverage: TokenUsageAnalyticsCoverage;
  /** `billing_recorded_from`, when the period starts before it: no earlier usage has a known billing (C-6). */
  countsFrom: Date | null;
  figures: Omit<NamedUsageFigures, "runtime_models"> & { runtime_models: TokenUsageAnalyticsRow[] };
  trendBuckets: TokenUsageAnalyticsBucket[];
  filterOptions: TokenUsageAnalyticsFilterOptions;
}
