import { buildClaudeTokenUsageEvent } from "../../../../src/agent-execution/backends/claude/session/claude-session-token-usage.js";
import { PrismaClient } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { createTokenUsageUpdatedPayload } from "../../../../src/agent-execution/domain/agent-run-token-usage.js";
import type { TokenUsageRunRecord } from "../../../../src/token-usage/domain/token-usage-run-record.js";
import { emptyTrustedDimensions, type ResolvedTokenPricingPolicy } from "../../../../src/token-usage/pricing/token-pricing-policy.js";
import { TokenCostCalculator } from "../../../../src/token-usage/pricing/token-cost-calculator.js";
import { foldTokenUsageObservation } from "../../../../src/token-usage/projections/token-usage-run-fold.js";
import { TokenUsageSafeIntegerExceededError } from "../../../../src/token-usage/projections/token-usage-run-aggregate.js";
import { SqlTokenUsageRunRepository } from "../../../../src/token-usage/repositories/sql/token-usage-run-repository.js";
import { TokenUsageRunAccumulator } from "../../../../src/token-usage/services/token-usage-run-accumulator.js";

const policy: ResolvedTokenPricingPolicy = {
  pricing_policy_key: null,
  price_config_id: null,
  model_provider: null,
  model_identifier: null,
  model_value: null,
  canonical_name: null,
  currency: null,
  input_price_per_million: null,
  output_price_per_million: null,
  cached_input_read_price_per_million: null,
  cached_input_write_price_per_million: null,
  cached_input_write_5m_price_per_million: null,
  cached_input_write_1h_price_per_million: null,
  input_price_tiers: [],
  pricing_status: "missing",
  trusted_dimensions: emptyTrustedDimensions(),
  missing_reason: "test",
  source: null,
  effective_from: null,
  effective_to: null,
  version: null,
};

const localPolicy: ResolvedTokenPricingPolicy = {
  ...policy,
  model_provider: "OLLAMA",
  model_identifier: "local-model",
  model_value: "local-model",
  pricing_status: "local_no_api_bill",
  missing_reason: null,
};

const directPayload = (eventId: string) => createTokenUsageUpdatedPayload({
  runId: "run-safe-int-boundary",
  payload: {
    usage_event_id: eventId,
    idempotency_key: `idem:${eventId}`,
    observed_at: `2026-08-19T00:00:0${eventId}.000Z`,
    runtime_kind: "autobyteus",
    ingestion_kind: "autobyteus_llm_phase",
    usage_scope: "per_call",
    reports_model_call: true,
    input_token_semantic: "gross_includes_cache",
    reported_input_tokens: 1,
    reported_output_tokens: 0,
    reported_total_tokens: 1,
    accounting_input_tokens: 1,
    accounting_output_tokens: 0,
    accounting_total_tokens: 1,
    standard_input_tokens: 1,
    cache_miss_input_tokens: 1,
    cache_read_input_tokens: 0,
    cache_creation_input_tokens: 0,
    cache_creation_5m_input_tokens: 0,
    cache_creation_1h_input_tokens: 0,
    reasoning_output_tokens: 0,
    billable_input_tokens: 1,
    billable_output_tokens: 0,
  },
});

const localPayload = createTokenUsageUpdatedPayload({
  runId: "run-local-cache-state",
  payload: {
    usage_event_id: "local-1",
    idempotency_key: "local-idem-1",
    observed_at: "2026-08-19T00:01:00.000Z",
    runtime_kind: "OLLAMA",
    ingestion_kind: "autobyteus_llm_phase",
    usage_scope: "per_call",
    reports_model_call: true,
    input_token_semantic: "gross_includes_cache",
    reported_input_tokens: 2,
    reported_output_tokens: 1,
    reported_total_tokens: 3,
    accounting_input_tokens: 2,
    accounting_output_tokens: 1,
    accounting_total_tokens: 3,
    standard_input_tokens: 2,
    cache_miss_input_tokens: 2,
    cache_read_input_tokens: 0,
    cache_creation_input_tokens: 0,
    cache_creation_5m_input_tokens: 0,
    cache_creation_1h_input_tokens: 0,
    reasoning_output_tokens: 0,
    billable_input_tokens: 2,
    billable_output_tokens: 1,
    model_provider: "OLLAMA",
    model_identifier: "local-model",
    model_value: "local-model",
  },
});

describe("TokenUsageRunAccumulator", () => {
  it.each(["autobyteus", "claude_agent_sdk"])("persists only the compaction fact until the next reading (%s)", async (runtime) => {
    const prisma = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
    const repository = new SqlTokenUsageRunRepository(prisma);
    const calculator = new TokenCostCalculator();
    vi.spyOn(calculator, "resolvePolicy").mockResolvedValue(policy);
    const accumulator = new TokenUsageRunAccumulator(repository, calculator);
    const runId = "completion-" + runtime;
    const call = (id: string, prompt: number | null) => ({
      ...directPayload(id), run_id: runId, runtime_kind: runtime, latest_prompt_tokens: prompt,
    });
    const completion = (id: string) => createTokenUsageUpdatedPayload({ runId, payload: {
      usage_event_id: id, idempotency_key: id, runtime_kind: runtime, ingestion_kind: "compaction_completed",
      observed_at: "2026-08-19T00:01:00Z", reports_model_call: false,
    } });
    try {
      expect((await accumulator.recordObservation(completion("early"))).run_summary_after_event).toBeNull();
      await accumulator.recordObservation(call("1", null));
      expect((await accumulator.recordObservation(completion("no-reading"))).run_summary_after_event)
        .toMatchObject({ revision: 1, compacted_since_latest_prompt: false });
      await accumulator.recordObservation(call("2", 700_080));
      const before = await repository.getByRunId(runId);
      const facets = await prisma.tokenUsageAnalyticsDailyFacet.findMany();
      const result = await accumulator.recordObservation(completion("done"));
      expect(result).toMatchObject({ meter_delta_total_tokens: 0, run_summary_after_event: {
        compacted_since_latest_prompt: true, latest_prompt_tokens: 700_080, usage_report_count: 2, revision: 3,
      } });
      const after = await new SqlTokenUsageRunRepository(prisma).getByRunId(runId);
      expect(after).toEqual({ ...before, revision: 3n, compactedSinceLatestPrompt: true,
        recentIdempotencyDigests: expect.any(Array), persistedAt: expect.any(Date) });
      expect(await prisma.tokenUsageAnalyticsDailyFacet.findMany()).toEqual(facets);
      expect((await accumulator.recordObservation(call("3", null))).run_summary_after_event)
        .toMatchObject({ compacted_since_latest_prompt: true, latest_prompt_tokens: 700_080 });
      // Emitted before the pipeline's completion timestamp, but after the previous observation.
      const next = await accumulator.recordObservation(call("4", 245_776));
      expect(next.run_summary_after_event).toMatchObject({ compacted_since_latest_prompt: false, latest_prompt_tokens: 245_776 });
      expect((await accumulator.recordObservation(completion("done"))).run_summary_after_event).toEqual(next.run_summary_after_event);
    } finally {
      await prisma.$disconnect();
    }
  });

  it("persists selected SDK checkpoints and resolves configured Anthropic price, not SDK money or Haiku", async () => {
    const raw = "claude-opus-5-5[1m]";
    const usage = (id: string, input: number, kind: "create" | "resume") => {
      const event = buildClaudeTokenUsageEvent({
        chunk: { type: "result", uuid: id, total_cost_usd: 777,
          modelUsage: {
            "claude-haiku-4-5": { provider: "firstParty", canonicalModel: "claude-haiku-4-5", inputTokens: 1000,
              outputTokens: 0, cacheReadInputTokens: 0, cacheCreationInputTokens: 0, costUSD: 444 },
            [raw]: { provider: "firstParty", canonicalModel: "claude-opus-5-5", inputTokens: input,
              outputTokens: 0, cacheReadInputTokens: 0, cacheCreationInputTokens: 0, costUSD: 333 },
          }, usage: { input_tokens: kind === "create" ? input : 5, output_tokens: 0,
            cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } },
        runId: "sdk-selected-sql", turnId: id, sessionId: "sdk-session", model: "opus[1m]",
        queryKind: kind, selectedBinding: { selectedModelValue: "opus[1m]", selectedResolvedRawModelId: raw,
          resolution: "resolved" },
      })!;
      return createTokenUsageUpdatedPayload({ runId: "sdk-selected-sql", payload: event.params });
    };
    const configured = { ...policy, model_provider: "ANTHROPIC", model_identifier: "claude-opus-5-5",
      model_value: "claude-opus-5-5", canonical_name: "claude-opus-5-5", pricing_status: "trusted" as const,
      currency: "USD", input_price_per_million: 10, output_price_per_million: 20,
      trusted_dimensions: { ...emptyTrustedDimensions(), input: true, output: true }, missing_reason: null };
    const realCalculator = new TokenCostCalculator();
    const calculator = { resolvePolicy: vi.fn().mockResolvedValue(configured),
      applyPolicy: vi.fn((payload, selected) => realCalculator.applyPolicy(payload, selected)) };
    const prisma = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
    const repository = new SqlTokenUsageRunRepository(prisma);
    try {
      const accumulator = new TokenUsageRunAccumulator(repository, calculator as never);
      const first = await accumulator.recordObservation(usage("one", 10, "create"));
      expect(calculator.resolvePolicy).toHaveBeenCalledWith(expect.objectContaining({
        model_provider: "ANTHROPIC", model_identifier: "claude-opus-5-5", model_value: "claude-opus-5-5" }));
      expect(first.estimated_api_total_cost).toBeCloseTo(10 * 10 / 1e6, 9);
      expect(JSON.stringify(first)).not.toContain("claude-haiku");
      const second = await accumulator.recordObservation(usage("two", 15, "resume"));
      expect(second.standard_input_tokens).toBe(5);
      expect(second.estimated_api_total_cost).toBeCloseTo(5 * 10 / 1e6, 9);
      expect(second.run_summary_after_event?.standard_input_tokens).toBe(15);
      expect(second.run_summary_after_event?.latest_selected_raw_model_id).toBe(raw);
      expect(second.run_summary_after_event?.estimated_api_total_cost).toBeCloseTo(15 * 10 / 1e6, 9);
      const persisted = await repository.getByRunId("sdk-selected-sql");
      expect(persisted?.claudeSdkUsageStateJson).toContain("claude-haiku");
      // Turn-end results reconcile totals but are not model calls (D-3, D-4).
      expect(persisted?.usageReportCount).toBe(0n);
      expect(persisted?.revision).toBe(2n);
      expect(second.run_summary_after_event?.revision).toBe(2);
      expect(await accumulator.recordObservation(usage("two", 15, "resume"))).toMatchObject({
        meter_delta_total_tokens: 0 });
      expect((await repository.getByRunId("sdk-selected-sql"))?.revision).toBe(2n);
      await prisma.tokenUsageRunRecord.update({ where: { runId: "sdk-selected-sql" },
        data: { claudeSdkUsageStateJson: null } });
      expect((await repository.getByRunId("sdk-selected-sql"))?.claudeSdkUsageStateJson).toBeNull();
      const legacyResume = await new TokenUsageRunAccumulator(repository, calculator as never)
        .recordObservation(usage("three", 20, "resume"));
      expect(legacyResume.accounting_total_tokens).toBeNull();
      expect(legacyResume.estimated_api_total_cost).toBeNull();
      expect(legacyResume.quality_flags).toContain("claude_sdk_prior_policy_history_unattributed");
      expect(legacyResume.run_summary_after_event?.standard_input_tokens).toBe(15);
    } finally {
      await prisma.tokenUsageRunRecord.deleteMany({ where: { runId: "sdk-selected-sql" } });
      await prisma.$disconnect();
    }
  });
  it("persists and publicly returns the first explicit local cache state", async () => {
    const realCalculator = new TokenCostCalculator();
    const calculator = {
      resolvePolicy: vi.fn().mockResolvedValue(localPolicy),
      applyPolicy: vi.fn((payload, resolvedPolicy) => realCalculator.applyPolicy(payload, resolvedPolicy)),
    };
    const prisma = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
    const repository = new SqlTokenUsageRunRepository(prisma);
    try {
      const accumulator = new TokenUsageRunAccumulator(repository, calculator as never);
      const result = await accumulator.recordObservation(localPayload);
      const persisted = await repository.getByRunId(localPayload.run_id);

      expect(persisted?.usageReportCount).toBe(1n);
      expect(persisted?.cacheState).toBe("unsupported_or_local");
      expect(result.cache_state).toBe("unsupported_or_local");
      expect(result.run_summary_after_event?.cache_state).toBe("unsupported_or_local");
    } finally {
      await prisma.tokenUsageRunRecord.deleteMany({ where: { runId: localPayload.run_id } });
      await prisma.$disconnect();
    }
  });

  it("claims the observation's current root, not the stored record's, when the record has seen more than one root", async () => {
    const realCalculator = new TokenCostCalculator();
    const calculator = { resolvePolicy: vi.fn().mockResolvedValue(policy),
      applyPolicy: vi.fn((payload, resolvedPolicy) => realCalculator.applyPolicy(payload, resolvedPolicy)) };
    const runId = "run-mixed-root-member";
    const observation = (eventId: string, rootTeamRunId: string | null) => {
      const base = directPayload(eventId);
      return createTokenUsageUpdatedPayload({ runId,
        payload: { ...base, run_id: runId, root_team_run_id: rootTeamRunId } });
    };
    const prisma = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
    const repository = new SqlTokenUsageRunRepository(prisma);
    try {
      const accumulator = new TokenUsageRunAccumulator(repository, calculator as never);
      const first = await accumulator.recordObservation(observation("1", "team-a"));
      expect(first.run_summary_after_event?.root_team_run_id).toBe("team-a");
      // Legacy or migrated usage of the same run under another team: the record no longer stores a single root.
      const current = await accumulator.recordObservation(observation("2", "team-b"));
      expect((await repository.getByRunId(runId))?.rootTeamRunId).toBeNull();
      // The live summary still claims the root the run reports now, so its Team root accepts it.
      expect(current.run_summary_after_event?.root_team_run_id).toBe("team-b");
      expect(current.run_summary_after_event?.total_tokens).toBe(2);
    } finally {
      await prisma.tokenUsageRunRecord.deleteMany({ where: { runId } });
      await prisma.$disconnect();
    }
  });

  it("commits exact BigInt state before an unsafe public-summary projection rejects", async () => {
    const calculator = {
      resolvePolicy: vi.fn().mockResolvedValue(policy),
      applyPolicy: vi.fn((payload) => payload),
    };
    const initial = foldTokenUsageObservation({
      current: null,
      payload: directPayload("1"),
      pricingPolicy: policy,
      costCalculator: calculator as never,
    }).record!;
    const nearBoundary: TokenUsageRunRecord = {
      ...initial,
      tokenTotals: {
        ...initial.tokenTotals,
        accounting_input_tokens: BigInt(Number.MAX_SAFE_INTEGER),
      },
    };
    const prisma = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
    const repository = new SqlTokenUsageRunRepository(prisma);
    try {
      await prisma.$transaction((transaction) => repository.save(transaction, nearBoundary));
      const accumulator = new TokenUsageRunAccumulator(repository, calculator as never);

      await expect(accumulator.recordObservation(directPayload("2"))).rejects.toEqual(
        expect.objectContaining({
          name: "TokenUsageSafeIntegerExceededError",
          code: "TOKEN_USAGE_SAFE_INTEGER_EXCEEDED",
          field: "accounting_input_tokens",
        }),
      );

      const committed = await repository.getByRunId(nearBoundary.runId);
      expect(committed).not.toBeNull();
      expect(committed!.tokenTotals.accounting_input_tokens).toBe(9_007_199_254_740_992n);
      expect(committed!.revision).toBe(nearBoundary.revision + 1n);
      expect(committed!.usageReportCount).toBe(nearBoundary.usageReportCount + 1n);
      expect(new TokenUsageSafeIntegerExceededError("accounting_input_tokens").message).toBe(
        "TOKEN_USAGE_SAFE_INTEGER_EXCEEDED:accounting_input_tokens",
      );
    } finally {
      await prisma.tokenUsageRunRecord.deleteMany({ where: { runId: nearBoundary.runId } });
      await prisma.$disconnect();
    }
  });
});
