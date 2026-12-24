import { describe, expect, it } from "vitest";
import type { TokenUsageAnalyticsDailyFacet } from "../../../../src/token-usage/domain/token-usage-analytics.js";
import { projectTokenUsageAnalyticsContribution } from "../../../../src/token-usage/projections/token-usage-analytics-contribution.js";
import { buildUsageFigures } from "../../../../src/token-usage/projections/usage-figures.js";
import {
  buildTokenUsageAnalyticsBuckets,
  tokenUsageAnalyticsCoverageFor,
} from "../../../../src/token-usage/services/token-usage-analytics-aggregation-policy.js";
import { buildCurrentTokenUsagePayload } from "../../../helpers/token-usage-run-record-fixtures.js";

const facet = (overrides: Record<string, unknown> = {}): TokenUsageAnalyticsDailyFacet =>
  projectTokenUsageAnalyticsContribution({
    ...buildCurrentTokenUsagePayload({
      inputTokens: 10,
      outputTokens: 2,
      totalCost: 0.12,
      inputCost: 0.1,
      outputCost: 0.02,
      apiCostStatus: "estimated",
      currency: "USD",
    }),
    ...overrides,
  });

describe("token usage analytics aggregation policy", () => {
  it("classifies exact coverage boundary instants without treating unavailable history as zero", () => {
    const coverageStart = new Date("2026-08-10T12:00:00.000Z");
    expect(tokenUsageAnalyticsCoverageFor({
      startTime: new Date("2026-07-01T00:00:00.000Z"),
      endTimeExclusive: new Date("2026-08-01T00:00:00.000Z"),
    }, coverageStart).status).toBe("UNAVAILABLE");
    expect(tokenUsageAnalyticsCoverageFor({
      startTime: new Date("2026-08-01T00:00:00.000Z"),
      endTimeExclusive: new Date("2026-09-01T00:00:00.000Z"),
    }, coverageStart).status).toBe("PARTIAL");
    expect(tokenUsageAnalyticsCoverageFor({
      startTime: coverageStart,
      endTimeExclusive: new Date("2026-09-01T00:00:00.000Z"),
    }, coverageStart).status).toBe("FULL");
  });

  it.each([["DAY", 59], ["WEEK", 9], ["MONTH", 2]] as const)("cuts the period into %s buckets without a gap, whose figures add up to the period's", (granularity, count) => {
    const facets = ["2026-01-01", "2026-01-08", "2026-02-01"].map((day) => facet({ observed_at: `${day}T12:00:00.000Z`, billing: "per_token" }));
    const range = { startTime: new Date("2026-01-01T00:00:00.000Z"), endTimeExclusive: new Date("2026-03-01T00:00:00.000Z") };
    const buckets = buildTokenUsageAnalyticsBuckets(facets, range, granularity);
    expect(buckets).toHaveLength(count);
    expect(buckets[0]!.bucketStart).toEqual(range.startTime);
    expect(buckets.at(-1)!.bucketEndExclusive).toEqual(range.endTimeExclusive);
    expect(buckets.slice(1).every((bucket, index) => bucket.bucketStart.getTime() === buckets[index]!.bucketEndExclusive.getTime())).toBe(true);
    const whole = buildUsageFigures(facets);
    expect(buckets.reduce((sum, { figures }) => sum + figures.gross_input_tokens, 0)).toBe(whole.gross_input_tokens);
    expect(buckets.reduce((sum, { figures }) => sum + (figures.billed_cost ?? 0), 0)).toBeCloseTo(whole.billed_cost!, 12);
  });

  it("a day without usage has no cost, and a day without a price says how many tokens have none", () => {
    const range = { startTime: new Date("2026-01-01T00:00:00.000Z"), endTimeExclusive: new Date("2026-01-03T00:00:00.000Z") };
    const unpriced = facet({ observed_at: "2026-01-02T12:00:00.000Z", billing: "per_token", api_cost_status: "price_missing", pricing_status: "missing",
      currency: null, estimated_api_input_cost: null, estimated_api_standard_input_cost: null, estimated_api_output_cost: null, estimated_api_total_cost: null });
    const [empty, missing] = buildTokenUsageAnalyticsBuckets([unpriced], range, "DAY");
    expect(empty!.figures).toMatchObject({ gross_input_tokens: 0, billed_cost: null, unpriced_tokens: 0 });
    expect(missing!.figures).toMatchObject({ gross_input_tokens: 10, billed_cost: null, unpriced_tokens: 12 });
  });
});
