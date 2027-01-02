import { describe, expect, it } from "vitest";
import { buildClaudeTokenUsageEvent } from "../../../../src/agent-execution/backends/claude/session/claude-session-token-usage.js";
import { ClaudeCallUsageTracker } from "../../../../src/agent-execution/backends/claude/session/claude-call-usage-tracker.js";
import { createTokenUsageUpdatedPayload, type TokenUsageUpdatedPayload } from "../../../../src/agent-execution/domain/agent-run-token-usage.js";
import { TokenPriceConfigProvider } from "../../../../src/token-usage/pricing/token-price-config-provider.js";
import { P3_HAIKU_AUTOCOMPACT, callFrames, resultFrame } from "../../../fixtures/claude-sdk-usage/claude-sdk-probe-frames.js";
import { foldInto, type FoldedUsageRun } from "../../../helpers/folded-token-usage-run.js";

const RUN = "run-rows";
const prices = new TokenPriceConfigProvider();

class StoredRun {
  private run: FoldedUsageRun | null = null;
  get record() { return this.run?.record ?? null; }
  get rows() { return this.run?.rows ?? []; }
  async admit(payload: TokenUsageUpdatedPayload) {
    return this.run = foldInto(this.run, payload, await prices.resolvePolicy(payload));
  }
}

let sequence = 0;
const observation = (over: Record<string, unknown> = {}) => {
  sequence += 1;
  return createTokenUsageUpdatedPayload({ runId: RUN, payload: {
    usage_event_id: `e${sequence}`, idempotency_key: `i${sequence}`, observed_at: new Date(Date.UTC(2026, 11, 1, 0, 0, sequence)).toISOString(),
    runtime_kind: "autobyteus", ingestion_kind: "autobyteus_llm_phase", usage_scope: "per_call", reports_model_call: true,
    model_provider: "ANTHROPIC", model_identifier: "claude-sonnet-5-5", model_value: "claude-sonnet-5-5", billing: "per_token", provider_organization_id: "key-a",
    input_token_semantic: "gross_includes_cache", reported_input_tokens: 1_000, reported_output_tokens: 100, reported_total_tokens: 1_100,
    cache_read_input_tokens: 400, cache_state: "positive", ...over,
  } });
};

describe("a run's usage per runtime model (C-1)", () => {
  it("adds calls of one runtime model to one row, with its price, first use and calls", async () => {
    const run = new StoredRun();
    const first = observation();
    const live = [await run.admit(first), await run.admit(observation({ cache_read_input_tokens: 0, cache_state: "zero_reported" }))];
    expect(run.rows).toHaveLength(1);
    const [row] = run.rows;
    expect(row).toMatchObject({ runId: RUN, modelCallCount: 2n, cacheState: "positive", firstObservedAt: new Date(first.observed_at),
      identity: { runtimeKind: "autobyteus", modelProvider: "ANTHROPIC", modelIdentifier: "claude-sonnet-5-5", billing: "per_token", providerOrganizationId: "key-a" },
      tokenTotals: { accounting_input_tokens: 2_000n, standard_input_tokens: 1_600n, cache_read_input_tokens: 400n, accounting_output_tokens: 200n } });
    expect(row!.costTotals.estimated_api_total_cost).toBeCloseTo(
      live.reduce((sum, { authoritativePayload }) => sum + authoritativePayload.estimated_api_total_cost!, 0), 12);
    expect(row!.pricingSummary.apiCostStatuses).toEqual({ status: "single", value: "estimated" });
  });

  it("keeps another key, another way of paying and another runtime apart, and the rows add up to the run", async () => {
    const run = new StoredRun();
    await run.admit(observation());
    await run.admit(observation({ provider_organization_id: "key-b" }));
    await run.admit(observation({ runtime_kind: "claude_agent_sdk", ingestion_kind: "made_up_call", billing: "subscription", provider_organization_id: null }));
    await run.admit(observation({ runtime_kind: "antigravity_cli", model_provider: "GEMINI", model_identifier: "a-model-without-a-price", model_value: null, billing: "unknown", provider_organization_id: null }));
    expect(run.rows.map(({ identity }) => [identity.runtimeKind, identity.billing, identity.providerOrganizationId])).toEqual([
      ["autobyteus", "per_token", "key-a"], ["autobyteus", "per_token", "key-b"], ["claude_agent_sdk", "subscription", null], ["antigravity_cli", "unknown", null],
    ]);
    expect(run.rows.map((row) => row.pricingSummary.apiCostStatuses)).toEqual([
      ...Array.from({ length: 3 }, () => ({ status: "single", value: "estimated" })), { status: "single", value: "price_missing" },
    ]);
    expect(run.rows.reduce((sum, row) => sum + row.tokenTotals.accounting_input_tokens, 0n)).toBe(4_000n);
  });

  it("gives no row to a context reading and none to a repeated event", async () => {
    const run = new StoredRun();
    const reading = await run.admit(observation({ reports_model_call: false, reported_input_tokens: 0, reported_output_tokens: 0, reported_total_tokens: 0,
      cache_read_input_tokens: 0, latest_prompt_tokens: 500 }));
    expect(reading).toMatchObject({ kind: "CHANGED", changedRow: null });
    const payload = observation();
    await run.admit(payload);
    const before = run.rows;
    expect(await run.admit(payload)).toMatchObject({ kind: "SUPPRESSED", changedRow: null });
    expect(run.rows).toBe(before);
  });

  it("counts the calls a turn total stands for, and none when the runtime does not say", async () => {
    const run = new StoredRun();
    const turn = { ingestion_kind: "grok_acp_turn", usage_scope: "per_turn", reports_model_call: false };
    await run.admit(observation({ ...turn, model_calls_in_total: 5 }));
    await run.admit(observation(turn));
    expect(run.rows).toHaveLength(1);
    expect(run.rows[0]).toMatchObject({ modelCallCount: 5n, tokenTotals: { accounting_input_tokens: 2_000n } });
  });

  it("a compacted Claude run has one row, though calls and turn results name the model differently", async () => {
    const run = new StoredRun();
    const session = P3_HAIKU_AUTOCOMPACT;
    const at = () => new Date(Date.UTC(2026, 11, 2, 0, 0, ++sequence)).toISOString();
    const admit = (params: Record<string, unknown>) => run.admit(createTokenUsageUpdatedPayload({ runId: RUN, payload: { ...params, observed_at: at() } }));
    for (const turn of session.turns) {
      const emitted: Record<string, unknown>[] = [];
      const tracker = new ClaudeCallUsageTracker({ runId: RUN, getSessionId: () => "s", getActiveTurnId: () => turn.resultId, getBilling: () => "subscription",
        readContextUsage: async () => null, emitEvent: (event) => { emitted.push(event.params as Record<string, unknown>); } });
      for (const call of turn.calls) for (const frame of callFrames(call, "claude-haiku-4-5-20251001", "s")) await tracker.observe(frame);
      for (const params of emitted) await admit(params);
      await admit(buildClaudeTokenUsageEvent({ chunk: resultFrame(session, turn, "s"), runId: RUN, turnId: turn.resultId, sessionId: "s", model: session.model,
        queryKind: "create", billing: "subscription",
        selectedBinding: { selectedModelValue: session.model, selectedResolvedRawModelId: session.rawModelId, resolution: "resolved" } })!.params as Record<string, unknown>);
    }
    expect(run.rows).toHaveLength(1);
    expect(run.rows[0]).toMatchObject({ modelCallCount: 3n, identity: { modelIdentifier: "claude-haiku-4-5", modelValue: "claude-haiku-4-5", billing: "subscription" } });
    const last = session.turns.at(-1)!.selected;
    expect(run.rows[0]!.tokenTotals.accounting_input_tokens)
      .toBe(BigInt(last.inputTokens + last.cacheReadInputTokens + last.cacheCreationInputTokens));
  });
});
