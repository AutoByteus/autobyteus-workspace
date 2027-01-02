import { describe, expect, it } from "vitest";
import type { TokenUsageUpdatedPayload } from "../../../../src/agent-execution/domain/agent-run-token-usage.js";
import type { TokenUsageRuntimeModelRow } from "../../../../src/token-usage/domain/runtime-model.js";
import { buildUsageFigures } from "../../../../src/token-usage/projections/usage-figures.js";
import { AS_GIVEN, foldInto, type FoldedUsageRun } from "../../../helpers/folded-token-usage-run.js";
import { buildCurrentTokenUsagePayload } from "../../../helpers/token-usage-run-record-fixtures.js";

type Call = NonNullable<Parameters<typeof buildCurrentTokenUsagePayload>[0]> & Pick<Partial<TokenUsageUpdatedPayload>, "billing" | "provider_organization_id" | "cache_state" | "missing_price_dimensions">;
let sequence = 0;
/** The rows of a run after these calls. */
const rowsOf = (...calls: Call[]): readonly TokenUsageRuntimeModelRow[] => calls.reduce((run: FoldedUsageRun | null, call) => {
  const { billing = "per_token", provider_organization_id = null, cache_state, missing_price_dimensions = [], ...input } = call;
  const payload = { ...buildCurrentTokenUsagePayload({ runId: "run", observedAt: new Date(Date.UTC(2026, 11, 1, 0, 0, ++sequence)).toISOString(), ...input }),
    billing, provider_organization_id, missing_price_dimensions, ...(cache_state ? { cache_state } : {}) };
  return foldInto(run, payload, null, AS_GIVEN);
}, null)!.rows;
const SONNET: Call = { runtimeKind: "claude_agent_sdk", modelProvider: "ANTHROPIC", modelIdentifier: "claude-sonnet-5-5", inputTokens: 100, outputTokens: 10, totalCost: 2 };
const CODEX: Call = { runtimeKind: "codex_app_server", modelProvider: "OPENAI", modelIdentifier: "gpt-6.1-terra", billing: "subscription", inputTokens: 90, outputTokens: 9, totalCost: 3 };
const NO_PRICE: Call = { modelProvider: "GEMINI", modelIdentifier: "gemini-new", billing: "unknown", inputTokens: 40, outputTokens: 5, totalCost: null };
const LOCAL: Call = { modelProvider: "OLLAMA", modelIdentifier: "llama", billing: "local", inputTokens: 7, outputTokens: 1, totalCost: 0, apiCostStatus: "local_no_api_bill" };

describe("usage figures (C-5): the sum of runtime models", () => {
  it("a run that switched its model keeps every price, and one without a price hides no other", () => {
    const figures = buildUsageFigures(rowsOf(SONNET, SONNET, CODEX, NO_PRICE, LOCAL));
    expect(figures.runtime_models.map((row) => [row.identity.modelIdentifier, row.model_call_count, row.price_status, row.estimated_api_total_cost])).toEqual([
      ["claude-sonnet-5-5", 2, "priced", 4], ["gpt-6.1-terra", 1, "priced", 3], ["gemini-new", 1, "no_price", null], ["llama", 1, "local", null]]);
    expect(figures).toMatchObject({ model_call_count: 5, gross_input_tokens: 337, output_tokens: 35, unpriced_tokens: 45 });
  });

  it("never adds money that is billed, not billed, and of unknown billing", () => {
    expect(buildUsageFigures(rowsOf(SONNET, CODEX, { ...SONNET, billing: "unknown", totalCost: 5 })))
      .toMatchObject({ billed_cost: 2, unbilled_api_price_cost: 3, other_cost: 5 });
    expect(buildUsageFigures(rowsOf(NO_PRICE, LOCAL))).toMatchObject({ billed_cost: null, unbilled_api_price_cost: null, other_cost: null });
    expect(buildUsageFigures([])).toMatchObject({ billed_cost: null, unpriced_tokens: 0, model_call_count: 0, cache_read_input_token_rate: null, runtime_models: [] });
  });

  it("adds the same runtime model of several runs to one row, in the order of first use, and keeps two keys apart", () => {
    const first = rowsOf({ ...SONNET, provider_organization_id: "key-a" });
    const second = rowsOf({ ...CODEX }, { ...SONNET, provider_organization_id: "key-b" }, { ...SONNET, provider_organization_id: "key-a" });
    const rows = buildUsageFigures([...second, ...first]).runtime_models;
    expect(rows.map((row) => [row.identity.modelIdentifier, row.identity.providerOrganizationId, row.model_call_count, row.estimated_api_total_cost]))
      .toEqual([["claude-sonnet-5-5", "key-a", 2, 4], ["gpt-6.1-terra", null, 1, 3], ["claude-sonnet-5-5", "key-b", 1, 2]]);
  });

  it("a row whose calls had a price only in part keeps the cost that is known and says so", () => {
    expect(buildUsageFigures(rowsOf(SONNET, { ...SONNET, totalCost: null })).runtime_models)
      .toMatchObject([{ price_status: "partly_priced", estimated_api_total_cost: 2, unpriced_tokens: 110, missing_price_reasons: [] }]);
  });

  it("says why a row has no price: not in the price list, or none published", () => {
    const reasons = (call: Call) => buildUsageFigures(rowsOf(call)).runtime_models[0]!.missing_price_reasons;
    expect(reasons(NO_PRICE)).toEqual(["model_not_found"]);
    expect(reasons({ ...NO_PRICE, missing_price_dimensions: ["no_public_price"] })).toEqual(["no_public_price"]);
  });

  it("the cache hit rate is a share of the input of the runtimes that report cache use", () => {
    const reported = { ...SONNET, cacheReadTokens: 80 };
    const silent: Call = { ...NO_PRICE, inputTokens: 900, cache_state: "not_reported" };
    expect(buildUsageFigures(rowsOf(reported, silent)).cache_read_input_token_rate).toBeCloseTo(0.8, 12);
    expect(buildUsageFigures(rowsOf(silent)).cache_read_input_token_rate).toBeNull();
    expect(buildUsageFigures(rowsOf({ ...SONNET, cache_state: "zero_reported" })).cache_read_input_token_rate).toBe(0);
  });
});
