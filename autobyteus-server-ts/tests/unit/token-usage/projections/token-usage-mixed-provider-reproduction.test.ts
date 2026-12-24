/**
 * Reproduction (autobyteus-687, token-area-per-provider): what one run record and its summary show when the
 * run switched model/runtime mid-run. Synthesized payloads, real model catalog prices (TokenPriceConfigProvider).
 * It asserts TODAY's behaviour; the fix changes these expectations.
 */
import { describe, expect, it } from "vitest";
import { createTokenUsageUpdatedPayload } from "../../../../src/agent-execution/domain/agent-run-token-usage.js";
import { TokenPriceConfigProvider } from "../../../../src/token-usage/pricing/token-price-config-provider.js";
import { buildTokenUsageRunSummaryFromRecords } from "../../../../src/token-usage/projections/token-usage-run-aggregate.js";
import { foldTokenUsageObservation } from "../../../../src/token-usage/projections/token-usage-run-fold.js";
import type { TokenUsageRunRecord } from "../../../../src/token-usage/domain/token-usage-run-record.js";

const call = (n: number, provider: string, model: string, input: number, output: number) => createTokenUsageUpdatedPayload({
  runId: "run-switched",
  payload: {
    usage_event_id: `e${n}`,
    idempotency_key: `idem:e${n}`,
    observed_at: `2026-12-01T00:00:0${n}.000Z`,
    runtime_kind: "autobyteus",
    ingestion_kind: "autobyteus_llm_phase",
    usage_scope: "per_call",
    reports_model_call: true,
    model_provider: provider,
    model_identifier: model,
    model_value: model,
    input_token_semantic: "gross_includes_cache",
    reported_input_tokens: input,
    reported_output_tokens: output,
    reported_total_tokens: input + output,
    cache_read_input_tokens: 0,
    cache_state: "zero_reported",
  },
});

const foldAll = async (payloads: ReturnType<typeof call>[]): Promise<TokenUsageRunRecord> => {
  const prices = new TokenPriceConfigProvider();
  let record: TokenUsageRunRecord | null = null;
  for (const payload of payloads) {
    const folded = foldTokenUsageObservation({ current: record, rows: [], payload, pricingPolicy: await prices.resolvePolicy(payload) });
    record = folded.record;
  }
  return record!;
};

describe("reproduction: a run that switched model/provider", () => {
  it("priced (claude-sonnet-5-5) + unpriced (claude-fable-5-2): whole run reads 'mixed', priced cost hidden behind it", async () => {
    const record = await foldAll([
      call(1, "ANTHROPIC", "claude-sonnet-5-5", 1_000_000, 10_000),
      call(2, "ANTHROPIC", "claude-fable-5-2", 1_000_000, 10_000),
    ]);
    const summary = buildTokenUsageRunSummaryFromRecords({ runId: record.runId, records: [record] });
    console.log("A", JSON.stringify({ status: summary.api_cost_status, currency: summary.currency, total: summary.estimated_api_total_cost, missing: summary.missing_price_dimensions, unit: summary.unit_prices.standard_input, models: record.identitySummary.modelIdentifiers }));
    expect(summary.api_cost_status).toBe("mixed");
    expect(summary.currency).toBe("USD");
    expect(summary.estimated_api_total_cost).toBeGreaterThan(0); // the Sonnet part's cost exists in the record...
    // ...but the web formatter returns "Mixed currencies/providers" for every cost cell when the status is 'mixed'.
  });

  it("two priced USD models (claude-sonnet-5-5 then gpt-6.1-terra): one total, no per-model split, unit prices 'varies'", async () => {
    const record = await foldAll([
      call(1, "ANTHROPIC", "claude-sonnet-5-5", 100_000, 10_000),
      call(2, "OPENAI", "gpt-6.1-terra", 100_000, 10_000),
    ]);
    const summary = buildTokenUsageRunSummaryFromRecords({ runId: record.runId, records: [record] });
    console.log("B", JSON.stringify({ status: summary.api_cost_status, currency: summary.currency, total: summary.estimated_api_total_cost, unit: summary.unit_prices.standard_input, providers: record.identitySummary.modelProviders }));
    expect(summary.api_cost_status).toBe("estimated");
    expect(summary.unit_prices.standard_input.status).toBe("mixed");
    expect(Object.keys(summary).some((key) => /per_provider|breakdown/.test(key))).toBe(false);
  });

  it("one record keeps only the merged identity: which model produced which tokens is not stored", async () => {
    const record = await foldAll([
      call(1, "ANTHROPIC", "claude-sonnet-5-5", 1_000_000, 10_000),
      call(2, "OPENAI", "gpt-6.1-terra", 3_000_000, 30_000),
    ]);
    expect(record.identitySummary.modelIdentifiers).toEqual({ status: "mixed" });
    expect(Object.keys(record).some((key) => /provider.*totals|breakdown/i.test(key))).toBe(false);
  });
});
