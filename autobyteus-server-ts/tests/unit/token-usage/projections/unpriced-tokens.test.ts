import { describe, expect, it } from "vitest";
import { createTokenUsageUpdatedPayload } from "../../../../src/agent-execution/domain/agent-run-token-usage.js";
import { emptyTrustedDimensions, type ResolvedTokenPricingPolicy } from "../../../../src/token-usage/pricing/token-pricing-policy.js";
import { buildUsageFigures } from "../../../../src/token-usage/projections/usage-figures.js";
import { foldInto, summaryOfRuns, type FoldedUsageRun } from "../../../helpers/folded-token-usage-run.js";
import { dailyFacetsOf } from "../../../helpers/token-usage-daily-facets.js";

type PricePart = keyof ReturnType<typeof emptyTrustedDimensions>;
const PRICE_FIELDS = {
  input: "input_price_per_million", output: "output_price_per_million", cached_input_read: "cached_input_read_price_per_million",
  cached_input_write: "cached_input_write_price_per_million", cached_input_write_5m: "cached_input_write_5m_price_per_million",
  cached_input_write_1h: "cached_input_write_1h_price_per_million",
} as const satisfies Record<PricePart, string>;
const PARTS = Object.keys(PRICE_FIELDS) as PricePart[];

/** A price list at $1 per million that lacks these prices, or the whole model. */
const priceList = (lacks: readonly PricePart[] | "model" = []): ResolvedTokenPricingPolicy => {
  const has = (part: PricePart) => lacks !== "model" && !lacks.includes(part);
  return {
    pricing_policy_key: lacks === "model" ? null : `made-up:${[...lacks].join()}`, price_config_id: null, model_provider: "GEMINI", model_identifier: "made-up",
    model_value: null, canonical_name: null, currency: lacks === "model" ? null : "USD", input_price_tiers: [], pricing_status: lacks === "model" ? "missing" : "trusted",
    missing_reason: lacks === "model" ? "model_not_found" : null, source: null, effective_from: null, effective_to: null, version: null,
    pricing_schedule_id: null, pricing_schedule_period_id: null, pricing_schedule_effective_from: null, pricing_schedule_window_timezone: null,
    pricing_schedule_peak_days: null, pricing_schedule_peak_days_timezone: null,
    ...Object.fromEntries(PARTS.map((part) => [PRICE_FIELDS[part], has(part) ? 1 : null])) as Record<(typeof PRICE_FIELDS)[PricePart], number | null>,
    trusted_dimensions: Object.fromEntries(PARTS.map((part) => [part, has(part)])) as Record<PricePart, boolean>,
  };
};

let sequence = 0;
/** 90,000 in: 50,000 plain, 20,000 cache reads, 20,000 cache writes (5 min 7,000, 1 h 8,000, not told 5,000). 1,000 out, 400 of it thinking. */
const call = (overrides: Record<string, unknown> = {}) => createTokenUsageUpdatedPayload({ runId: "run", payload: {
  usage_event_id: `call-${++sequence}`, idempotency_key: `call-${sequence}`, observed_at: "2026-12-01T10:00:00.000Z",
  runtime_kind: "antigravity_cli", ingestion_kind: "made_up_call", usage_scope: "per_call", reports_model_call: true, billing: "unknown",
  model_provider: "GEMINI", model_identifier: "made-up", input_token_semantic: "gross_includes_cache", cache_state: "positive",
  reported_input_tokens: 90_000, reported_output_tokens: 1_000, reported_total_tokens: 91_000, cache_read_input_tokens: 20_000,
  cache_creation_input_tokens: 20_000, cache_creation_5m_input_tokens: 7_000, cache_creation_1h_input_tokens: 8_000, reasoning_output_tokens: 400, ...overrides,
} });
/** A call of 259,000 tokens, as in the finding API-F-002. */
const CALL_259K = { cache_state: "not_reported", reported_input_tokens: 250_000, reported_output_tokens: 9_000, reported_total_tokens: 259_000, cache_read_input_tokens: null,
  cache_creation_input_tokens: null, cache_creation_5m_input_tokens: null, cache_creation_1h_input_tokens: null, reasoning_output_tokens: null };

/** The run after these calls, and the calls as they were stored. */
const runOf = (...calls: (readonly [ReturnType<typeof call>, ResolvedTokenPricingPolicy])[]) => {
  let run: FoldedUsageRun | null = null;
  const stored = calls.map(([payload, prices]) => (run = foldInto(run, payload, prices)).authoritativePayload);
  return { run: run!, stored, figures: buildUsageFigures(run!.rows) };
};
const countsOf = (lacks: readonly PricePart[] | "model", overrides: Record<string, unknown> = {}) => {
  const { figures, stored } = runOf([call(overrides), priceList(lacks)]);
  const daily = buildUsageFigures(dailyFacetsOf(...stored));
  expect(daily.unpriced_tokens).toBe(figures.unpriced_tokens);
  expect(figures.runtime_models.map((row) => row.unpriced_tokens)).toEqual([figures.unpriced_tokens]);
  return figures.unpriced_tokens;
};

describe("which tokens of a call have no price (data contract, § 3)", () => {
  it.each([
    ["nothing", [], 0], ["the model", "model", 91_000],
    ["the input price", ["input"], 50_000], ["the price of cache reads", ["cached_input_read"], 20_000],
    ["the price of cache writes of an untold lifetime", ["cached_input_write"], 5_000], ["the 5 min price", ["cached_input_write_5m"], 7_000],
    ["the 1 h price", ["cached_input_write_1h"], 8_000], ["the output price, thinking counted once", ["output"], 1_000],
    ["two prices", ["cached_input_read", "output"], 21_000], ["every price of the listed model", PARTS, 91_000],
  ] as const)("a price list without %s", (_name, lacks, count) => {
    expect(countsOf(lacks)).toBe(count);
  });

  it("a local model has no bill and nothing without a price", () => {
    const { figures } = runOf([call(), { ...priceList("model"), pricing_status: "local_no_api_bill" }]);
    expect(figures.unpriced_tokens).toBe(0);
  });

  it("input that the runtime did not split has no price beyond the parts it told, and is never below 0", () => {
    const standardUnknown = { input_token_semantic: "unknown", standard_input_tokens: null };
    const { run, stored } = runOf([call(standardUnknown), priceList()]);
    expect(stored[0]).toMatchObject({ standard_input_tokens: null, missing_price_dimensions: ["standard_input_tokens"] });
    expect(run.rows[0]!.unpricedTokens).toBe(50_000n);
    // Cache reads that stand on top of the input.
    expect(runOf([call({ ...standardUnknown, cache_read_input_tokens: 300_000 }), priceList()]).run.rows[0]!.unpricedTokens).toBe(0n);
  });

  it("a prompt size that was not told leaves the price step open, not the price", () => {
    const { pricing_status: _status, ...tier } = { ...priceList(), tier_id: "one", max_input_tokens: null };
    const { figures, stored } = runOf([call({ reported_input_tokens: null, reported_total_tokens: null, cache_read_input_tokens: null, cache_creation_input_tokens: null,
      cache_creation_5m_input_tokens: null, cache_creation_1h_input_tokens: null }), { ...priceList(), input_price_tiers: [tier as never] }]);
    expect(stored[0]).toMatchObject({ missing_price_dimensions: ["pricing_tier_input_tokens"], api_cost_status: "partial_price_missing" });
    expect(figures.unpriced_tokens).toBe(0);
  });
});

describe("a count of its own in every row (API-F-002)", () => {
  const before = () => [call(CALL_259K), priceList("model")] as const;
  const after = (observed_at = "2026-12-02T10:00:00.000Z") => [call({ ...CALL_259K, observed_at }), priceList()] as const;

  it("a model that gets its price between two calls keeps the tokens of the first in the count of the run and its Team", () => {
    const lead = runOf(before(), after());
    expect(lead.figures).toMatchObject({ unpriced_tokens: 259_000, runtime_models: [{ price_status: "partly_priced", unpriced_tokens: 259_000 }] });
    expect(lead.figures.other_cost).toBeCloseTo(0.259, 12);
    expect(summaryOfRuns(lead.run, runOf(before()).run)).toMatchObject({ unpriced_tokens: 518_000, runtime_models: [{ unpriced_tokens: 518_000 }] });
    expect(runOf(after(), before()).figures.unpriced_tokens).toBe(259_000);
  });

  it("a period counts what its days count", () => {
    const facets = dailyFacetsOf(...runOf(before(), after()).stored, ...runOf(before()).stored);
    const countOn = (day: string) => buildUsageFigures(facets.filter(({ bucketStart }) => bucketStart.toISOString().startsWith(day))).unpriced_tokens;
    expect([countOn("2026-12-01"), countOn("2026-12-02"), buildUsageFigures(facets).unpriced_tokens]).toEqual([518_000, 0, 518_000]);
  });

  it("counts only the part of a call that has no price", () => {
    const cacheReads = { ...CALL_259K, reported_input_tokens: 90_000, reported_output_tokens: 1_000, reported_total_tokens: 91_000, cache_state: "positive", cache_read_input_tokens: 80_000 };
    expect(countsOf(["cached_input_read"], cacheReads)).toBe(80_000);
  });

  it("a count that is not known stays so after a new call, in the row and in every sum with it; the amounts stay", () => {
    const { run } = runOf(before());
    const earlier = { ...run, rows: run.rows.map((row) => ({ ...row, unpricedTokens: null })) };
    const continued = foldInto(earlier, ...after());
    expect(continued.rows).toMatchObject([{ unpricedTokens: null }]);
    expect(summaryOfRuns(continued, runOf(before()).run)).toMatchObject({ unpriced_tokens: null, other_cost: 0.259, runtime_models: [{ unpriced_tokens: null }] });
  });
});
