import type {
  TokenUsageAnalyticsBucket,
  TokenUsageAnalyticsCoverage,
  TokenUsageAnalyticsDailyFacet,
  TokenUsageAnalyticsRange,
  TokenUsageAnalyticsRangePlan,
} from "../domain/token-usage-analytics.js";
import { buildUsageFigures } from "../projections/usage-figures.js";

const DAY_MS = 86_400_000;
const addDays = (date: Date, days: number): Date => new Date(date.getTime() + days * DAY_MS);

export const tokenUsageAnalyticsCoverageFor = (range: TokenUsageAnalyticsRange, coverageStart: Date): TokenUsageAnalyticsCoverage => ({
  status: range.endTimeExclusive <= coverageStart ? "UNAVAILABLE" : range.startTime < coverageStart ? "PARTIAL" : "FULL",
  coverageStart,
});

const bucketRanges = (range: TokenUsageAnalyticsRange, granularity: TokenUsageAnalyticsRangePlan["granularity"]): TokenUsageAnalyticsRange[] => {
  const ranges: TokenUsageAnalyticsRange[] = [];
  let cursor = range.startTime;
  while (cursor < range.endTimeExclusive) {
    let next = granularity === "DAY"
      ? addDays(cursor, 1)
      : granularity === "WEEK"
        ? addDays(cursor, 7)
        : new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
    if (next > range.endTimeExclusive) next = range.endTimeExclusive;
    ranges.push({ startTime: cursor, endTimeExclusive: next });
    cursor = next;
  }
  return ranges;
};

export const buildTokenUsageAnalyticsBuckets = (
  facets: readonly TokenUsageAnalyticsDailyFacet[],
  range: TokenUsageAnalyticsRange,
  granularity: TokenUsageAnalyticsRangePlan["granularity"],
): TokenUsageAnalyticsBucket[] => bucketRanges(range, granularity).map(({ startTime, endTimeExclusive }) => {
  const { runtime_models: _rows, ...figures } = buildUsageFigures(facets
    .filter(({ bucketStart }) => bucketStart >= startTime && bucketStart < endTimeExclusive));
  return { bucketStart: startTime, bucketEndExclusive: endTimeExclusive, figures };
});
