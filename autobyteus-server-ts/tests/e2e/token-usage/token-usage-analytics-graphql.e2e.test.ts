import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { initializePrisma, rootPrismaClient, shutdownPrisma } from "repository_prisma";
import { inProcessGraphql, RUNTIME_MODEL_FIELDS, USAGE_TOTAL_FIELDS, type InProcessGraphql } from "../helpers/token-usage-graphql.js";
import { configureTokenUsageCapability } from "../../../src/token-usage/providers/token-usage-capability.js";
import { SqlTokenUsageAnalyticsRepository } from "../../../src/token-usage/repositories/sql/token-usage-analytics-repository.js";
import {
  buildCurrentTokenUsagePayload,
  createCurrentTokenUsageTestHarness,
  deleteTokenUsageRuns,
} from "../../helpers/token-usage-run-record-fixtures.js";

const PREFIX = "analytics-graphql-";
const HISTORICAL_GEMINI_MODEL = "gemini-3.7-flash";
const { store } = createCurrentTokenUsageTestHarness(rootPrismaClient);
const runIds = new Set<string>();

const remember = (runId: string): string => {
  runIds.add(runId);
  return runId;
};

const cleanup = async () => {
  await deleteTokenUsageRuns(rootPrismaClient, runIds);
  runIds.clear();
  // The cases assert global range aggregates, so they need the whole facet table to themselves:
  // other files sharing this test database leave facets in the same date ranges (for example a
  // 1,000,000-output DeepSeek facet on 2026-08-29 and an unsafe-integer facet on 2026-06-25).
  await rootPrismaClient.tokenUsageAnalyticsDailyFacet.deleteMany();
  await rootPrismaClient.tokenUsageAnalyticsCoverage.deleteMany();
};

describe("token usage analytics GraphQL E2E", () => {
  let api: InProcessGraphql;

  beforeAll(async () => {
    await shutdownPrisma();
    await initializePrisma({ datasourceUrl: process.env.DATABASE_URL });
    configureTokenUsageCapability({ kind: "READY" });
    api = await inProcessGraphql();
    await cleanup();
  });

  afterEach(cleanup);
  afterAll(async () => {
    await cleanup();
    await shutdownPrisma();
  });

  const query = `
    query Analytics($input: TokenUsageAnalyticsInputGraphql!) {
      tokenUsageAnalytics(input: $input) {
        appliedRange { preset startTime endTimeExclusive granularity }
        coverage { status coverageStart }
        countsFrom
        appliedFilters { runtimeKind providerKey modelKey }
        figures { ${USAGE_TOTAL_FIELDS} runtimeModels { ${RUNTIME_MODEL_FIELDS} providerDisplayName modelKey } }
        trendBuckets { bucketStart bucketEndExclusive ${USAGE_TOTAL_FIELDS} }
        filterOptions { runtimeKinds providers { key displayName } models { key displayName } }
      }
    }
  `;

  const execute = (input: Record<string, unknown>) => api.run(query, { input });
  const analytics = async (startTime: string, endTimeExclusive: string, filters: Record<string, unknown> = {}): Promise<any> => {
    const response = await execute({ rangePreset: "CUSTOM", startTime, endTimeExclusive, runtimeKind: null, providerKey: null, modelKey: null, ...filters });
    expect(response.errors).toBeUndefined();
    return (response.data as any).tokenUsageAnalytics;
  };
  const tokens = (figures: { grossInputTokens: number; outputTokens: number }): number => figures.grossInputTokens + figures.outputTokens;

  const write = async (input: Parameters<typeof buildCurrentTokenUsagePayload>[0]) => {
    const runId = remember(input.runId ?? `${PREFIX}${randomUUID()}`);
    return store.recordObservation(buildCurrentTokenUsagePayload({ ...input, runId }));
  };

  it("reconciles observation-time ranges, filters, buckets, runtime model rows and the kinds of money through GraphQL", async () => {
    await new SqlTokenUsageAnalyticsRepository(rootPrismaClient)
      .initializeCoverage(new Date("2026-07-01T00:00:00.000Z"));

    await write({
      runId: `${PREFIX}prior`,
      runCreatedAt: "2026-06-01T00:00:00.000Z",
      observedAt: "2026-07-10T12:00:00.000Z",
      inputTokens: 250,
      outputTokens: 50,
      modelProvider: "OPENAI",
      providerName: "API E2E OpenAI",
      modelIdentifier: `${PREFIX}billed-model`,
      totalCost: 0.3,
      inputCost: 0.25,
      outputCost: 0.05,
    });
    await write({
      runId: `${PREFIX}selected-billed`,
      billing: "per_token",
      runCreatedAt: "2026-07-15T00:00:00.000Z",
      observedAt: "2026-08-01T00:10:00.000Z",
      inputTokens: 1_000,
      cacheReadTokens: 800,
      outputTokens: 200,
      reasoningTokens: 100,
      modelProvider: "OPENAI",
      providerName: "API E2E OpenAI",
      modelIdentifier: `${PREFIX}billed-model`,
      totalCost: 1.2,
      inputCost: 1,
      outputCost: 0.2,
    });
    await write({
      runId: `${PREFIX}selected-local`,
      observedAt: "2026-08-15T08:00:00.000Z",
      inputTokens: 100,
      outputTokens: 20,
      billing: "local",
      runtimeKind: "ollama",
      modelProvider: "OLLAMA",
      providerName: "Local Ollama",
      modelIdentifier: `${PREFIX}local-model`,
      apiCostStatus: "local_no_api_bill",
      pricingStatus: "local_no_api_bill",
      totalCost: 0,
      inputCost: 0,
      outputCost: 0,
      currency: null,
    });
    await write({
      runId: `${PREFIX}selected-subscription`,
      observedAt: "2026-08-20T17:00:00.000Z",
      inputTokens: 50,
      outputTokens: 10,
      runtimeKind: "claude_agent_sdk",
      modelProvider: "ANTHROPIC",
      providerName: "Anthropic",
      modelIdentifier: `${PREFIX}subscription-model`,
      billing: "subscription",
      totalCost: 0.06,
      inputCost: 0.05,
      outputCost: 0.01,
    });
    await write({
      runId: `${PREFIX}september-only`,
      runCreatedAt: "2026-08-05T00:00:00.000Z",
      observedAt: "2026-09-01T00:00:00.000Z",
      inputTokens: 9_000,
      outputTokens: 1_000,
      modelIdentifier: `${PREFIX}september-model`,
      totalCost: 10,
      inputCost: 9,
      outputCost: 1,
    });

    const august = ["2026-08-01T00:00:00.000Z", "2026-09-01T00:00:00.000Z"] as const;
    const result = await analytics(...august);

    expect(result.appliedRange).toEqual({ preset: "CUSTOM", startTime: august[0], endTimeExclusive: august[1], granularity: "DAY" });
    expect(result.coverage.status).toBe("FULL");
    expect(result.figures).toMatchObject({
      grossInputTokens: 1_150,
      cacheReadInputTokens: 800,
      outputTokens: 230,
      reasoningOutputTokens: 100,
      modelCallCount: 3,
      billedCost: 1.2,
      unbilledApiPriceCost: 0.06,
      otherCost: null,
      unpricedTokens: 0,
    });
    expect(result.trendBuckets).toHaveLength(31);
    expect(result.trendBuckets.reduce((sum: number, bucket: any) => sum + tokens(bucket), 0)).toBe(1_380);
    const bucketOf = (day: string) => result.trendBuckets.find((bucket: any) => bucket.bucketStart === `${day}T00:00:00.000Z`);
    expect(bucketOf("2026-08-01")).toMatchObject({ billedCost: 1.2, unbilledApiPriceCost: null });
    expect(bucketOf("2026-08-20")).toMatchObject({ billedCost: null, unbilledApiPriceCost: 0.06 });
    expect(bucketOf("2026-08-02")).toMatchObject({ grossInputTokens: 0, outputTokens: 0, billedCost: null, unbilledApiPriceCost: null });
    expect(result.figures.runtimeModels.map((row: any) => [row.runtimeKind, row.billing, tokens(row), row.priceStatus])).toEqual([
      ["autobyteus", "per_token", 1_200, "priced"], ["ollama", "local", 120, "local"], ["claude_agent_sdk", "subscription", 60, "priced"],
    ]);
    expect(result.filterOptions.runtimeKinds).toEqual(["autobyteus", "claude_agent_sdk", "ollama"]);
    expect(result.filterOptions.providers).toHaveLength(3);
    expect(result.filterOptions.models).toHaveLength(3);

    const openAiKey = result.filterOptions.providers.find((option: any) => option.displayName === "API E2E OpenAI").key;
    const filtered = await analytics(...august, { providerKey: openAiKey });
    expect(filtered.appliedFilters.providerKey).toBe(openAiKey);
    expect(filtered.figures).toMatchObject({ billedCost: 1.2, unbilledApiPriceCost: null });
    expect(tokens(filtered.figures)).toBe(1_200);
    expect(filtered.figures.runtimeModels).toHaveLength(1);
    expect(filtered.filterOptions.providers).toHaveLength(3);
  });

  it("keeps usage with a price and usage without one apart: the cost is of what has a price, the rest is counted in tokens", async () => {
    await new SqlTokenUsageAnalyticsRepository(rootPrismaClient)
      .initializeCoverage(new Date("2026-08-01T00:00:00.000Z"));

    await write({
      runId: `${PREFIX}partial-priced`,
      billing: "per_token",
      observedAt: "2026-08-01T12:00:00.000Z",
      inputTokens: 100,
      outputTokens: 20,
      modelProvider: "ANTHROPIC",
      providerName: "Partial Cost Provider",
      modelIdentifier: `${PREFIX}partial-model`,
      totalCost: 0.12,
      inputCost: 0.1,
      outputCost: 0.02,
    });
    const missingRunId = remember(`${PREFIX}partial-unpriced`);
    await store.recordObservation({
      ...buildCurrentTokenUsagePayload({
        runId: missingRunId,
        billing: "per_token",
        observedAt: "2026-08-02T12:00:00.000Z",
        inputTokens: 200,
        outputTokens: 40,
        modelProvider: "ANTHROPIC",
        providerName: "Partial Cost Provider",
        modelIdentifier: `${PREFIX}partial-model`,
        apiCostStatus: "price_missing",
        pricingStatus: "missing",
        currency: null,
        totalCost: null,
        inputCost: null,
        outputCost: null,
      }),
      missing_price_dimensions: ["model_not_found"],
    });

    const result = await analytics("2026-08-01T00:00:00.000Z", "2026-08-04T00:00:00.000Z");
    expect(result.figures).toMatchObject({ grossInputTokens: 300, outputTokens: 60, billedCost: 0.12, unpricedTokens: 240, modelCallCount: 2 });
    expect(result.trendBuckets).toMatchObject([
      { bucketStart: "2026-08-01T00:00:00.000Z", grossInputTokens: 100, billedCost: 0.12, unpricedTokens: 0, modelCallCount: 1 },
      { bucketStart: "2026-08-02T00:00:00.000Z", grossInputTokens: 200, billedCost: null, unpricedTokens: 240, modelCallCount: 1 },
      { bucketStart: "2026-08-03T00:00:00.000Z", grossInputTokens: 0, billedCost: null, unpricedTokens: 0, modelCallCount: 0 },
    ]);
    // One runtime model, one row; on the day without a price list entry it had no price.
    expect(result.figures.runtimeModels).toMatchObject([
      { priceStatus: "partly_priced", missingPriceReasons: ["model_not_found"], estimatedApiTotalCost: 0.12, unpricedTokens: 240 },
    ]);
  });

  it("projects stored Gemini 3.7 identity and cost without current-catalog translation or repricing", async () => {
    await new SqlTokenUsageAnalyticsRepository(rootPrismaClient)
      .initializeCoverage(new Date("2026-09-01T00:00:00.000Z"));
    const runId = `${PREFIX}historical-gemini-3-7`;
    await write({
      runId,
      observedAt: "2026-09-02T12:00:00.000Z",
      inputTokens: 1_000,
      outputTokens: 100,
      modelProvider: "GEMINI",
      providerName: "Gemini",
      modelIdentifier: HISTORICAL_GEMINI_MODEL,
      modelValue: HISTORICAL_GEMINI_MODEL,
      inputPricePerMillion: 0.75,
      outputPricePerMillion: 3.75,
      inputCost: 0.00075,
      outputCost: 0.000375,
      totalCost: 0.001125,
    });

    const result = await analytics("2026-09-01T00:00:00.000Z", "2026-09-04T00:00:00.000Z");
    expect(result.figures.runtimeModels).toHaveLength(1);
    expect(result.figures.runtimeModels[0]).toMatchObject({
      providerDisplayName: "Gemini", modelDisplayName: HISTORICAL_GEMINI_MODEL,
      grossInputTokens: 1_000, outputTokens: 100, modelCallCount: 1, priceStatus: "priced",
      unitPrices: { standardInput: { status: "single", pricePerMillion: 0.75 }, output: { status: "single", pricePerMillion: 3.75 } },
    });
    expect(result.figures.runtimeModels[0].estimatedApiTotalCost).toBeCloseTo(0.001125, 12);
    expect(result.filterOptions.models).toEqual([{ key: result.figures.runtimeModels[0].modelKey, displayName: HISTORICAL_GEMINI_MODEL }]);
  });

  it("keeps pre-feature run rows directly usable without analytics backfill and persists honest coverage", async () => {
    const runId = `${PREFIX}pre-feature-run`;
    await write({
      runId,
      runCreatedAt: "2026-07-10T00:00:00.000Z",
      observedAt: "2026-07-10T12:00:00.000Z",
      inputTokens: 100,
      outputTokens: 20,
      modelIdentifier: `${PREFIX}pre-feature-model`,
      totalCost: 0.12,
      inputCost: 0.1,
      outputCost: 0.02,
    });
    await rootPrismaClient.tokenUsageAnalyticsDailyFacet.deleteMany({
      where: { modelIdentifier: `${PREFIX}pre-feature-model` },
    });
    const coverage = new SqlTokenUsageAnalyticsRepository(rootPrismaClient);
    const firstStart = await coverage.initializeCoverage(new Date("2026-08-10T12:00:00.000Z"));
    const retainedStart = await coverage.initializeCoverage(new Date("2026-08-20T12:00:00.000Z"));

    const july = await analytics("2026-07-01T00:00:00.000Z", "2026-08-01T00:00:00.000Z");
    const partialAugust = await analytics("2026-08-01T00:00:00.000Z", "2026-09-01T00:00:00.000Z");

    expect(firstStart.toISOString()).toBe("2026-08-10T12:00:00.000Z");
    expect(retainedStart).toEqual(firstStart);
    expect(july).toMatchObject({
      coverage: { status: "UNAVAILABLE", coverageStart: "2026-08-10T12:00:00.000Z" },
      figures: { grossInputTokens: 0, billedCost: null, modelCallCount: 0, runtimeModels: [] },
    });
    expect(partialAugust.coverage.status).toBe("PARTIAL");
    expect(await rootPrismaClient.tokenUsageRunRuntimeModel.findMany({ where: { runId } })).toMatchObject([
      { accountingInputTokens: 100n, accountingOutputTokens: 20n, modelCallCount: 1n },
    ]);
    expect(await rootPrismaClient.tokenUsageAnalyticsDailyFacet.count({
      where: { modelIdentifier: `${PREFIX}pre-feature-model` },
    })).toBe(0);
  });

  it("rejects an aggregate beyond GraphQL SafeInt without rounding persisted BigInt values", async () => {
    await new SqlTokenUsageAnalyticsRepository(rootPrismaClient)
      .initializeCoverage(new Date("2026-08-01T00:00:00.000Z"));
    await write({
      runId: `${PREFIX}safe-max`,
      observedAt: "2026-08-20T10:00:00.000Z",
      inputTokens: Number.MAX_SAFE_INTEGER,
      outputTokens: 0,
      modelIdentifier: `${PREFIX}safe-model`,
      totalCost: null,
      apiCostStatus: "price_missing",
    });
    await write({
      runId: `${PREFIX}safe-overflow`,
      observedAt: "2026-08-20T11:00:00.000Z",
      inputTokens: 1,
      outputTokens: 0,
      modelIdentifier: `${PREFIX}safe-model`,
      totalCost: null,
      apiCostStatus: "price_missing",
    });

    const response = await execute({
      rangePreset: "CUSTOM",
      startTime: "2026-08-20T00:00:00.000Z",
      endTimeExclusive: "2026-08-21T00:00:00.000Z",
      runtimeKind: null,
      providerKey: null,
      modelKey: null,
    });
    const facet = await rootPrismaClient.tokenUsageAnalyticsDailyFacet.findFirstOrThrow({
      where: { modelIdentifier: `${PREFIX}safe-model` },
    });

    expect(response.data).toBeNull();
    expect(response.errors?.[0]?.message).toContain("TOKEN_USAGE_SAFE_INTEGER_EXCEEDED:accounting_input_tokens");
    expect(facet.accountingInputTokens).toBe(BigInt(Number.MAX_SAFE_INTEGER) + 1n);
    expect(facet.usageReportCount).toBe(2n);
  });
});
