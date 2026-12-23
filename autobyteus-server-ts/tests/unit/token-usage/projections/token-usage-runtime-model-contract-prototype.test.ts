/**
 * Contract prototype (autobyteus-687, design step 3): walks the per-runtime-model contract through the main flows with
 * synthesized payloads, the real fold and the real model catalog. Not production code; it proves the contract's shape.
 */
import { describe, expect, it } from "vitest";
import { createTokenUsageUpdatedPayload, type TokenUsageUpdatedPayload } from "../../../../src/agent-execution/domain/agent-run-token-usage.js";
import { TokenPriceConfigProvider } from "../../../../src/token-usage/pricing/token-price-config-provider.js";
import { foldTokenUsageObservation } from "../../../../src/token-usage/projections/token-usage-run-fold.js";
import { emptyTokenUsageCostTotals, emptyTokenUsageTokenTotals } from "../../../../src/token-usage/projections/token-usage-run-record-state.js";
import { emptyTokenUsagePricingSummary, mergeTokenUsagePricingSummaries, pricingSummaryFromPayload } from "../../../../src/token-usage/projections/token-usage-pricing-summary.js";
import { TOKEN_USAGE_COST_FIELDS, TOKEN_USAGE_TOKEN_FIELDS, type TokenUsageCostTotals, type TokenUsagePricingSummary, type TokenUsageTokenTotals } from "../../../../src/token-usage/domain/token-usage-accounting-summary.js";
import type { TokenUsageRunRecord } from "../../../../src/token-usage/domain/token-usage-run-record.js";
import { ClaudeCallUsageTracker } from "../../../../src/agent-execution/backends/claude/session/claude-call-usage-tracker.js";
import { buildClaudeTokenUsageEvent } from "../../../../src/agent-execution/backends/claude/session/claude-session-token-usage.js";
import { P3_HAIKU_AUTOCOMPACT, callFrames, resultFrame } from "../../../fixtures/claude-sdk-usage/claude-sdk-probe-frames.js";

type Billing = "per_token" | "subscription" | "local" | "unknown";

/** Stored row: one per run per runtime model (the contract's `token_usage_run_runtime_models`). */
type RuntimeModelRow = {
  run_id: string; runtime_model_key: string;
  runtime_kind: string; model_provider: string | null; provider_name: string | null; model_identifier: string | null; model_value: string | null;
  billing: Billing; first_observed_at: string; model_call_count: number;
  tokens: TokenUsageTokenTotals; costs: TokenUsageCostTotals; pricing: TokenUsagePricingSummary;
};

const keyOf = (p: TokenUsageUpdatedPayload, billing: Billing): string =>
  [p.runtime_kind, p.model_provider ?? "", p.provider_name ?? "", p.model_identifier ?? p.model_value ?? "", billing].join("\u0000");

const addCost = (a: number | null, b: number | null): number | null => a === null && b === null ? null : (a ?? 0) + (b ?? 0);

/** The fold's added step: the authoritative payload also lands in its runtime-model row (same transaction). */
const foldRow = (rows: Map<string, RuntimeModelRow>, runId: string, p: TokenUsageUpdatedPayload, billing: Billing): void => {
  const contributes = p.reports_model_call || TOKEN_USAGE_TOKEN_FIELDS.some((f) => (p[f] ?? 0) > 0);
  if (!contributes) return;
  const key = keyOf(p, billing);
  const row = rows.get(key) ?? {
    run_id: runId, runtime_model_key: key, runtime_kind: p.runtime_kind, model_provider: p.model_provider, provider_name: p.provider_name,
    model_identifier: p.model_identifier, model_value: p.model_value, billing, first_observed_at: p.observed_at, model_call_count: 0,
    tokens: emptyTokenUsageTokenTotals(), costs: emptyTokenUsageCostTotals(), pricing: emptyTokenUsagePricingSummary(),
  };
  rows.set(key, {
    ...row,
    model_call_count: row.model_call_count + (p.reports_model_call ? 1 : 0),
    tokens: Object.fromEntries(TOKEN_USAGE_TOKEN_FIELDS.map((f) => [f, row.tokens[f] + BigInt(p[f] ?? 0)])) as TokenUsageTokenTotals,
    costs: Object.fromEntries(TOKEN_USAGE_COST_FIELDS.map((f) => [f, addCost(row.costs[f], p[f])])) as TokenUsageCostTotals,
    pricing: mergeTokenUsagePricingSummaries(row.pricing, pricingSummaryFromPayload(p)),
  });
};

/** Wire summary built from records + rows (the contract's `runtime_models` and overall figures). */
const summarize = (records: TokenUsageRunRecord[], rows: RuntimeModelRow[]) => {
  const byKey = new Map<string, RuntimeModelRow>();
  for (const row of [...rows].sort((a, b) => a.first_observed_at.localeCompare(b.first_observed_at))) {
    const cur = byKey.get(row.runtime_model_key);
    byKey.set(row.runtime_model_key, cur ? {
      ...cur, model_call_count: cur.model_call_count + row.model_call_count,
      tokens: Object.fromEntries(TOKEN_USAGE_TOKEN_FIELDS.map((f) => [f, cur.tokens[f] + row.tokens[f]])) as TokenUsageTokenTotals,
      costs: Object.fromEntries(TOKEN_USAGE_COST_FIELDS.map((f) => [f, addCost(cur.costs[f], row.costs[f])])) as TokenUsageCostTotals,
      pricing: mergeTokenUsagePricingSummaries(cur.pricing, row.pricing),
    } : row);
  }
  const lines = [...byKey.values()].map((r) => ({
    key: r.runtime_model_key, runtime_kind: r.runtime_kind, model: r.model_identifier, billing: r.billing, calls: r.model_call_count,
    gross_input: Number(r.tokens.accounting_input_tokens), output: Number(r.tokens.accounting_output_tokens),
    total_cost: r.costs.estimated_api_total_cost, currency: r.pricing.currencies.status === "single" ? r.pricing.currencies.value : null,
    price_status: r.pricing.apiCostStatuses.status === "single" ? r.pricing.apiCostStatuses.value : "partly_priced",
    missing: r.pricing.missingPriceDimensions,
  }));
  const before = null;
  const billed = lines.filter((l) => l.billing === "per_token" && l.total_cost !== null);
  return {
    runtime_models: before ? [before, ...lines] : lines,
    gross_input_tokens: lines.reduce((s, l) => s + l.gross_input, 0),
    billed_costs: billed.length ? [{ currency: "USD", total_cost: billed.reduce((s, l) => s + (l.total_cost ?? 0), 0) }] : [],
    unbilled_api_price_costs: lines.filter((l) => l.billing === "subscription" && l.total_cost !== null).map((l) => ({ currency: l.currency, total_cost: l.total_cost })),
    unpriced_tokens: lines.filter((l) => l.price_status === "price_missing").reduce((s, l) => s + l.gross_input + l.output, 0),
    included_run_count: records.length,
  };
};

/** The one-time step: an existing run's lifetime totals become one stored row (values copied, not changed). */
const beforeRowOf = (record: TokenUsageRunRecord): RuntimeModelRow => ({
  run_id: record.runId, runtime_model_key: "before_per_runtime_recording", runtime_kind: "", model_provider: null, provider_name: null,
  model_identifier: null, model_value: null, billing: "unknown", first_observed_at: record.firstObservedAt.toISOString(),
  model_call_count: Number(record.usageReportCount), tokens: record.tokenTotals, costs: record.costTotals, pricing: record.pricingSummary,
});

let seq = 0;
const call = (runId: string, runtime: string, provider: string, model: string, input: number, cacheRead: number, output: number) => createTokenUsageUpdatedPayload({
  runId,
  payload: {
    usage_event_id: `e${++seq}`, idempotency_key: `idem:e${seq}`, observed_at: new Date(Date.UTC(2026, 11, 1, 0, 0, seq)).toISOString(),
    runtime_kind: runtime, ingestion_kind: "prototype_per_call", usage_scope: "per_call", reports_model_call: true,
    model_provider: provider, model_identifier: model, model_value: model, input_token_semantic: "gross_includes_cache",
    reported_input_tokens: input, reported_output_tokens: output, reported_total_tokens: input + output,
    cache_read_input_tokens: cacheRead, cache_state: cacheRead > 0 ? "positive" : "zero_reported",
  },
});

const runFlow = async (runId: string, steps: Array<[TokenUsageUpdatedPayload, Billing]>, start: TokenUsageRunRecord | null = null) => {
  const prices = new TokenPriceConfigProvider();
  const rows = new Map<string, RuntimeModelRow>();
  let record = start;
  for (const [payload, billing] of steps) {
    const folded = foldTokenUsageObservation({ current: record, payload, pricingPolicy: await prices.resolvePolicy(payload) });
    record = folded.record;
    foldRow(rows, runId, folded.authoritativePayload, billing);
  }
  return { record: record!, rows: [...rows.values()] };
};

describe("per-runtime-model contract prototype", () => {
  it("W1 live: a run that switched Claude SDK (API key) → Codex (subscription) → Antigravity (no price)", async () => {
    const { record, rows } = await runFlow("run-w1", [
      [call("run-w1", "claude_agent_sdk", "ANTHROPIC", "claude-sonnet-5-5", 120_000, 110_000, 2_000), "per_token"],
      [call("run-w1", "claude_agent_sdk", "ANTHROPIC", "claude-sonnet-5-5", 130_000, 125_000, 1_500), "per_token"],
      [call("run-w1", "codex_app_server", "OPENAI", "gpt-6.1-terra", 90_000, 80_000, 1_000), "subscription"],
      [call("run-w1", "antigravity_cli", "GEMINI", "gemini-4-neon-medium", 40_000, 0, 500), "unknown"],
    ]);
    const s = summarize([record], rows);
    console.log("W1", JSON.stringify(s, null, 1));
    expect(s.runtime_models.map((r) => (r as { runtime_kind?: string }).runtime_kind)).toEqual(["claude_agent_sdk", "codex_app_server", "antigravity_cli"]);
    expect(s.billed_costs[0]!.total_cost).toBeGreaterThan(0);
    expect(s.unbilled_api_price_costs).toHaveLength(1);
    expect(s.unpriced_tokens).toBe(40_500);
    // QR-001: rows sum to the run record.
    expect(rows.reduce((a, r) => a + r.tokens.accounting_input_tokens, 0n)).toBe(record.tokenTotals.accounting_input_tokens);
  });

  it("W2 read back: the stored rows rebuild the same summary", async () => {
    const { record, rows } = await runFlow("run-w2", [
      [call("run-w2", "claude_agent_sdk", "ANTHROPIC", "claude-sonnet-5-5", 100_000, 90_000, 1_000), "per_token"],
      [call("run-w2", "codex_app_server", "OPENAI", "gpt-6.1-terra", 50_000, 40_000, 800), "subscription"],
    ]);
    const stored = JSON.parse(JSON.stringify(rows, (_k, v) => typeof v === "bigint" ? `${v}n` : v), (_k, v) => typeof v === "string" && /^\d+n$/.test(v) ? BigInt(v.slice(0, -1)) : v);
    expect(summarize([record], stored)).toEqual(summarize([record], rows));
  });

  it("W3 Team roll-up: members on different runtimes sum per runtime model", async () => {
    const a = await runFlow("member-a", [[call("member-a", "claude_agent_sdk", "ANTHROPIC", "claude-sonnet-5-5", 100_000, 90_000, 1_000), "per_token"]]);
    const b = await runFlow("member-b", [[call("member-b", "codex_app_server", "OPENAI", "gpt-6.1-terra", 60_000, 50_000, 700), "subscription"]]);
    const c = await runFlow("member-c", [[call("member-c", "claude_agent_sdk", "ANTHROPIC", "claude-sonnet-5-5", 30_000, 20_000, 300), "per_token"]]);
    const s = summarize([a.record, b.record, c.record], [...a.rows, ...b.rows, ...c.rows]);
    console.log("W3", JSON.stringify(s.runtime_models.map((r) => [r.key.split("\u0000")[0], r.gross_input])), s.included_run_count);
    expect(s.runtime_models).toHaveLength(2);
    expect(s.runtime_models[0]!.gross_input).toBe(130_000);
    expect(s.included_run_count).toBe(3);
  });

  it("W4 old run: a record without rows shows one 'before per-runtime recording' row with its totals", async () => {
    const old = await runFlow("run-old", [[call("run-old", "codex_app_server", "OPENAI", "gpt-6.1-terra", 70_000, 60_000, 900), "subscription"]]);
    const s = summarize([old.record], [beforeRowOf(old.record)]);
    expect(s.runtime_models).toHaveLength(1);
    expect(s.runtime_models[0]).toMatchObject({ key: "before_per_runtime_recording", gross_input: 70_000, total_cost: old.record.costTotals.estimated_api_total_cost, billing: "unknown" });
  });

  it("W5 a run active across the upgrade: before-row + new rows sum to the record", async () => {
    const old = await runFlow("run-x", [[call("run-x", "claude_agent_sdk", "ANTHROPIC", "claude-sonnet-5-5", 200_000, 190_000, 2_000), "per_token"]]);
    const after = await runFlow("run-x", [[call("run-x", "codex_app_server", "OPENAI", "gpt-6.1-terra", 50_000, 45_000, 500), "subscription"]], old.record);
    const s = summarize([after.record], [beforeRowOf(old.record), ...after.rows]);
    expect(s.gross_input_tokens).toBe(Number(after.record.tokenTotals.accounting_input_tokens));
    expect(s.runtime_models.map((r) => r.key.split("\u0000")[0])).toEqual(["before_per_runtime_recording", "codex_app_server"]);
    expect(s.runtime_models[0]!.gross_input).toBe(200_000);
  });

  it("W6 one model, two labelled keys: two rows, each key's own cost", async () => {
    const steps: Array<[TokenUsageUpdatedPayload, Billing]> = [
      [call("run-w6", "autobyteus", "ANTHROPIC", "claude-sonnet-5-5", 100_000, 0, 1_000), "per_token"],
      [call("run-w6", "autobyteus", "ANTHROPIC", "claude-sonnet-5-5", 50_000, 0, 500), "per_token"],
    ];
    const keys = ["aaaaaaaaaaaa", "bbbbbbbbbbbb"];
    const prices = new TokenPriceConfigProvider();
    const rows = new Map<string, number>();
    let record: TokenUsageRunRecord | null = null;
    for (const [index, [payload]] of steps.entries()) {
      const folded = foldTokenUsageObservation({ current: record, payload, pricingPolicy: await prices.resolvePolicy(payload) });
      record = folded.record;
      const key = keyOf(folded.authoritativePayload, "per_token") + "\u0000" + keys[index];
      rows.set(key, (rows.get(key) ?? 0) + (folded.authoritativePayload.estimated_api_total_cost ?? 0));
    }
    expect(rows.size).toBe(2);
    expect([...rows.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(record!.costTotals.estimated_api_total_cost!, 10);
  });

  it("W10 Claude names one model two ways: a compacted run gets two rows today, one with the naming rule", async () => {
    const dated = "claude-haiku-4-5-20251001";
    const session = P3_HAIKU_AUTOCOMPACT;
    const identities: Array<string | null> = [];
    const prices = new TokenPriceConfigProvider();
    let record: TokenUsageRunRecord | null = null;
    const admit = async (params: Record<string, unknown>) => {
      const payload = createTokenUsageUpdatedPayload({ runId: "run-w10", payload: { ...params, observed_at: new Date(Date.UTC(2026, 11, 2, 0, 0, ++seq)).toISOString() } });
      const folded = foldTokenUsageObservation({ current: record, payload, pricingPolicy: await prices.resolvePolicy(payload) });
      record = folded.record;
      const added = folded.authoritativePayload;
      if (added.reports_model_call || TOKEN_USAGE_TOKEN_FIELDS.some((f) => (added[f] ?? 0) > 0)) identities.push(added.model_identifier);
    };
    for (const turn of session.turns) {
      const emitted: Record<string, unknown>[] = [];
      const tracker = new ClaudeCallUsageTracker({ runId: "run-w10", getSessionId: () => "s", getActiveTurnId: () => turn.resultId,
        readContextUsage: async () => null, emitEvent: (event) => { emitted.push(event.params as Record<string, unknown>); } });
      for (const c of turn.calls) for (const frame of callFrames(c, dated, "s")) await tracker.observe(frame);
      for (const params of emitted) await admit(params);
      await admit(buildClaudeTokenUsageEvent({ chunk: resultFrame(session, turn, "s"), runId: "run-w10", turnId: turn.resultId, sessionId: "s", model: session.model,
        queryKind: "create", selectedBinding: { selectedModelValue: session.model, selectedResolvedRawModelId: session.rawModelId, resolution: "resolved" } })!.params as Record<string, unknown>);
    }
    expect(new Set(identities)).toEqual(new Set([dated, "claude-haiku-4-5"]));
    const oneName = (id: string | null) => id?.replace(/\[1m\]$/, "").replace(/-\d{8}$/, "");
    expect(new Set(identities.map(oneName))).toEqual(new Set(["claude-haiku-4-5"]));
  });
});
