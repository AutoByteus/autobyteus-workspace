import 'reflect-metadata';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { initializePrisma, rootPrismaClient, shutdownPrisma } from 'repository_prisma';
import { appConfigProvider } from '../../../src/config/app-config-provider.js';
import { configureE2eStudioApplicationApiServices } from '../helpers/studio-application-api-services.js';
import { inProcessGraphql, onlyRuntimeModel, type InProcessGraphql } from '../helpers/token-usage-graphql.js';
import { createTokenUsageUpdatedPayload } from '../../../src/agent-execution/domain/agent-run-token-usage.js';
import { createCurrentTokenUsageTestHarness, deleteTokenUsageRuns } from '../../helpers/token-usage-run-record-fixtures.js';
import { configureTokenUsageCapability } from '../../../src/token-usage/providers/token-usage-capability.js';
import { TokenUsageRunRecordsV1AppDataMigration } from '../../../src/app-data-migrations/migrations/token-usage-run-records-v1/token-usage-run-records-v1-app-data-migration.js';
import { TokenUsageEarlierUsageRowsMigration } from '../../../src/app-data-migrations/migrations/token-usage-earlier-usage-rows/token-usage-earlier-usage-rows-migration.js';
import { LegacyTokenUsageConsolidationRepository } from '../../../src/app-data-migrations/migrations/token-usage-run-records-v1/legacy-token-usage-consolidation-repository.js';
import type { TokenUsageUpdatedPayload } from '../../../src/agent-execution/domain/agent-run-token-usage.js';

const { store } = createCurrentTokenUsageTestHarness(rootPrismaClient);
const createdRunIds = new Set<string>();
// Recording an observation also writes daily analytics facets (keyed by model, not run); remove them too so
// they cannot leak into other suites' time ranges (e.g. token-usage-analytics-graphql).
const createdModelIdentifiers = new Set<string>();

const buildEvent = (input: {
  runId: string;
  observedAt: string;
  inputTokenSemantic?: TokenUsageUpdatedPayload['input_token_semantic'];
  grossInputTokens: number;
  reportedInputTokens?: number | null;
  standardInputTokens?: number | null;
  cacheMissInputTokens?: number | null;
  cacheReadTokens?: number | null;
  cacheCreationTokens?: number | null;
  cacheCreation5mTokens?: number | null;
  cacheCreation1hTokens?: number | null;
  cacheState?: TokenUsageUpdatedPayload['cache_state'];
  outputTokens: number;
  inputCost?: number | null;
  standardInputCost?: number | null;
  cacheReadInputCost?: number | null;
  cacheCreationInputCost?: number | null;
  cacheCreation5mInputCost?: number | null;
  outputCost?: number | null;
  totalCost: number | null;
  status: TokenUsageUpdatedPayload['api_cost_status'];
  pricingStatus?: TokenUsageUpdatedPayload['pricing_status'];
  modelProvider?: string | null;
  model?: string;
  runtimeKind?: string;
  ingestionKind?: string;
  missingPriceDimensions?: string[];
}) => {
  createdRunIds.add(input.runId);
  createdModelIdentifiers.add(input.model ?? 'gpt-5.4-mini');
  const cacheReadTokens = input.cacheReadTokens ?? 0;
  const cacheCreationTokens = input.cacheCreationTokens ?? ((input.cacheCreation5mTokens ?? 0) + (input.cacheCreation1hTokens ?? 0));
  const standardInputTokens = input.standardInputTokens ?? Math.max(input.grossInputTokens - cacheReadTokens - cacheCreationTokens, 0);
  const cacheMissInputTokens = input.cacheMissInputTokens ?? standardInputTokens;
  const inputTokenSemantic = input.inputTokenSemantic ?? 'gross_includes_cache';
  const reportedInputTokens = input.reportedInputTokens ?? (inputTokenSemantic === 'base_excludes_cache' ? standardInputTokens : input.grossInputTokens);
  return createTokenUsageUpdatedPayload({
    runId: input.runId,
    payload: {
      usage_event_id: `graphql-provider-${randomUUID()}`,
      idempotency_key: `graphql-provider:${randomUUID()}`,
      observed_at: input.observedAt,
      runtime_kind: input.runtimeKind ?? 'codex_app_server',
      ingestion_kind: input.ingestionKind ?? 'codex_thread_token_usage',
      billing: input.status === 'local_no_api_bill' ? 'local' : 'per_token',
      usage_scope: 'per_turn',
      reports_model_call: true,
      model_provider: input.modelProvider ?? 'OPENAI',
      model_identifier: input.model ?? 'gpt-5.4-mini',
      input_token_semantic: inputTokenSemantic,
      reported_input_tokens: reportedInputTokens,
      reported_output_tokens: input.outputTokens,
      reported_total_tokens: (reportedInputTokens ?? input.grossInputTokens) + input.outputTokens,
      accounting_input_tokens: input.grossInputTokens,
      accounting_output_tokens: input.outputTokens,
      accounting_total_tokens: input.grossInputTokens + input.outputTokens,
      standard_input_tokens: standardInputTokens,
      cache_miss_input_tokens: cacheMissInputTokens,
      cache_read_input_tokens: cacheReadTokens,
      cache_creation_input_tokens: cacheCreationTokens,
      cache_creation_5m_input_tokens: input.cacheCreation5mTokens ?? 0,
      cache_creation_1h_input_tokens: input.cacheCreation1hTokens ?? 0,
      cache_state: input.cacheState ?? (cacheReadTokens > 0 || cacheCreationTokens > 0 ? 'positive' : 'not_reported'),
      billable_output_tokens: input.outputTokens,
      pricing_status: input.pricingStatus ?? (input.status === 'local_no_api_bill' ? 'local_no_api_bill' : input.status === 'estimated' || input.status === 'partial_price_missing' ? 'trusted' : 'missing'),
      api_cost_status: input.status,
      currency: input.totalCost === null || input.status === 'local_no_api_bill' ? null : 'USD',
      estimated_api_input_cost: input.inputCost ?? null,
      estimated_api_standard_input_cost: input.standardInputCost ?? null,
      estimated_api_cache_read_input_cost: input.cacheReadInputCost ?? null,
      estimated_api_cache_creation_input_cost: input.cacheCreationInputCost ?? null,
      estimated_api_cache_creation_5m_input_cost: input.cacheCreation5mInputCost ?? null,
      estimated_api_output_cost: input.outputCost ?? null,
      estimated_api_total_cost: input.totalCost,
      missing_price_dimensions: input.missingPriceDimensions ?? [],
    },
  });
};

describe('token usage ledger GraphQL provider semantics', () => {
  let api: InProcessGraphql;
  let studioServices: { close(): void } | undefined;
  let appDataDir: string;

  beforeAll(async () => {
    await shutdownPrisma();
    await initializePrisma({ datasourceUrl: process.env.DATABASE_URL });
    configureTokenUsageCapability({ kind: 'READY' });
    appDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'autobyteus-token-usage-graphql-'));
    fs.writeFileSync(
      path.join(appDataDir, '.env'),
      [
        'AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000',
        'APP_ENV=test',
      ].join('\n') + '\n',
      'utf8',
    );
    appConfigProvider.resetForTests();
    const config = appConfigProvider.initialize({ appDataDir });
    config.initialize();
    studioServices = configureE2eStudioApplicationApiServices();
    api = await inProcessGraphql();
  });

  afterAll(async () => {
    studioServices?.close();
    await deleteTokenUsageRuns(rootPrismaClient, createdRunIds);
    createdRunIds.clear();
    await rootPrismaClient.tokenUsageAnalyticsDailyFacet.deleteMany({
      where: { modelIdentifier: { in: Array.from(createdModelIdentifiers) } },
    });
    createdModelIdentifiers.clear();
    appConfigProvider.resetForTests();
    fs.rmSync(appDataDir, { recursive: true, force: true });
    await shutdownPrisma();
  });

  it('surfaces current provider/local semantics and a historical unknown row after real consolidation', async () => {
    const suffix = randomUUID();
    const anthropicRunId = `graphql-anthropic-${suffix}`;
    const customRunId = `graphql-custom-${suffix}`;
    const localRunId = `graphql-local-${suffix}`;
    const unknownRunId = `graphql-unknown-${suffix}`;

    await store.recordObservation(buildEvent({
      runId: anthropicRunId,
      observedAt: '2026-06-24T11:01:00.000Z',
      inputTokenSemantic: 'base_excludes_cache',
      grossInputTokens: 10_447,
      reportedInputTokens: 11,
      standardInputTokens: 11,
      cacheMissInputTokens: 11,
      cacheReadTokens: 10_436,
      outputTokens: 5,
      inputCost: 0.0031638,
      standardInputCost: 0.000033,
      cacheReadInputCost: 0.0031308,
      outputCost: 0.000075,
      totalCost: 0.0032388,
      status: 'estimated',
      modelProvider: 'ANTHROPIC',
      model: 'claude-sonnet-5',
    }));
    await store.recordObservation(buildEvent({
      runId: anthropicRunId,
      observedAt: '2026-06-24T11:02:00.000Z',
      inputTokenSemantic: 'base_excludes_cache',
      grossInputTokens: 10_447,
      reportedInputTokens: 11,
      standardInputTokens: 11,
      cacheMissInputTokens: 11,
      cacheCreationTokens: 10_436,
      cacheCreation5mTokens: 10_436,
      outputTokens: 5,
      inputCost: 0.039168,
      standardInputCost: 0.000033,
      cacheCreationInputCost: 0.039135,
      cacheCreation5mInputCost: 0.039135,
      outputCost: 0.000075,
      totalCost: 0.039243,
      status: 'estimated',
      modelProvider: 'ANTHROPIC',
      model: 'claude-sonnet-5',
    }));
    await store.recordObservation(buildEvent({
      runId: customRunId,
      observedAt: '2026-06-24T11:03:00.000Z',
      grossInputTokens: 80,
      outputTokens: 20,
      totalCost: null,
      status: 'price_missing',
      pricingStatus: 'missing',
      modelProvider: 'OPENAI_COMPATIBLE',
      model: 'custom-paid-model',
      runtimeKind: 'autobyteus',
      ingestionKind: 'autobyteus_llm_phase',
      missingPriceDimensions: ['model_not_found'],
    }));
    await store.recordObservation(buildEvent({
      runId: localRunId,
      observedAt: '2026-06-24T11:04:00.000Z',
      grossInputTokens: 40,
      outputTokens: 10,
      inputCost: 0,
      outputCost: 0,
      totalCost: 0,
      status: 'local_no_api_bill',
      pricingStatus: 'local_no_api_bill',
      cacheState: 'unsupported_or_local',
      modelProvider: 'OLLAMA',
      model: 'local-model',
      runtimeKind: 'autobyteus',
      ingestionKind: 'autobyteus_llm_phase',
    }));
    createdRunIds.add(unknownRunId);
    await rootPrismaClient.tokenUsageLedgerEvent.create({
      data: {
        usageEventId: `graphql-provider-legacy-${suffix}`,
        idempotencyKey: `graphql-provider-legacy:${suffix}`,
        observedAt: new Date('2026-06-24T11:05:00.000Z'),
        runId: unknownRunId,
        runtimeKind: 'codex_app_server',
        ingestionKind: 'codex_thread_token_usage',
        usageScope: 'per_turn',
        inputTokenSemantic: 'unknown',
        modelProvider: 'OPENAI',
        modelIdentifier: 'legacy-unknown',
        reportedInputTokens: 1_000,
        reportedOutputTokens: 20,
        reportedTotalTokens: 1_020,
        accountingInputTokens: 1_000,
        accountingOutputTokens: 20,
        accountingTotalTokens: 1_020,
        standardInputTokens: 200,
        cacheMissInputTokens: 200,
        cacheReadInputTokens: 800,
        cacheCreationInputTokens: 0,
        cacheCreation5mInputTokens: 0,
        cacheCreation1hInputTokens: 0,
        cacheState: 'positive',
        billableInputTokens: 1_000,
        billableOutputTokens: 20,
        currency: 'USD',
        inputPricePerMillion: 10,
        outputPricePerMillion: 20,
        cachedInputReadPricePerMillion: 5,
        pricingStatus: 'trusted',
        missingPriceDimensionsJson: '[]',
        estimatedApiInputCost: 0.01,
        estimatedApiStandardInputCost: 0.002,
        estimatedApiCacheReadInputCost: 0.008,
        estimatedApiOutputCost: 0.004,
        estimatedApiTotalCost: 0.014,
        apiCostStatus: 'estimated',
        latestPromptTokens: 1_000,
        effectiveContextWindowTokens: 258_400,
        contextWindowUsagePercent: 0.387,
      },
    });
    // A ledger-era (v1.3.77–v1.4.52) Claude SDK turn: its reading is the multi-call
    // result.usage sum (402.5 %). DEC-005 (a): consolidation must not rebuild it.
    const claudeLedgerRunId = `graphql-claude-ledger-${suffix}`;
    createdRunIds.add(claudeLedgerRunId);
    await rootPrismaClient.tokenUsageLedgerEvent.create({
      data: {
        usageEventId: `graphql-provider-legacy-claude-${suffix}`,
        idempotencyKey: `graphql-provider-legacy-claude:${suffix}`,
        observedAt: new Date('2026-06-24T11:06:00.000Z'),
        runId: claudeLedgerRunId,
        runtimeKind: 'claude_agent_sdk',
        ingestionKind: 'claude_sdk_result',
        usageScope: 'per_turn',
        inputTokenSemantic: 'base_excludes_cache',
        modelProvider: 'ANTHROPIC',
        modelIdentifier: 'claude-opus-5-5',
        modelValue: 'claude-opus-5-5',
        reportedInputTokens: 34,
        reportedOutputTokens: 443,
        reportedTotalTokens: 477,
        accountingInputTokens: 25_027,
        accountingOutputTokens: 443,
        accountingTotalTokens: 25_470,
        standardInputTokens: 34,
        cacheMissInputTokens: 34,
        cacheReadInputTokens: 13_656,
        cacheCreationInputTokens: 11_303,
        cacheCreation5mInputTokens: 0,
        cacheCreation1hInputTokens: 0,
        cacheState: 'positive',
        billableInputTokens: 25_027,
        billableOutputTokens: 443,
        pricingStatus: 'missing',
        missingPriceDimensionsJson: '[]',
        apiCostStatus: 'price_missing',
        latestPromptTokens: 4_025_193,
        effectiveContextWindowTokens: 1_000_000,
        contextWindowUsagePercent: 402.5193,
      },
    });
    const migration = new TokenUsageRunRecordsV1AppDataMigration(
      new LegacyTokenUsageConsolidationRepository(rootPrismaClient),
    );
    await expect(migration.execute()).resolves.toMatchObject({
      status: 'SUCCEEDED',
      summary: { scannedCount: 2, migratedCount: 2, failedCount: 0 },
      errorMessage: null,
    });
    await expect(rootPrismaClient.tokenUsageLedgerEvent.count()).resolves.toBe(0);

    await expect(new TokenUsageEarlierUsageRowsMigration(rootPrismaClient).execute())
      .resolves.toMatchObject({ status: 'SUCCEEDED', errorMessage: null });

    const anthropic = await api.summaryOf(anthropicRunId);
    expect(anthropic).toMatchObject({
      grossInputTokens: 20_894,
      standardInputTokens: 22,
      cacheReadInputTokens: 10_436,
      cacheCreationInputTokens: 10_436,
      cacheCreation5mInputTokens: 10_436,
      cacheCreation1hInputTokens: 0,
      latestModelProvider: 'ANTHROPIC',
      modelCallCount: 2,
    });
    expect(anthropic.cacheReadInputTokenRate).toBeCloseTo(10_436 / 20_894, 8);
    expect(anthropic.billedCost).toBeCloseTo(0.0424818, 10);
    expect(onlyRuntimeModel(anthropic)).toMatchObject({ estimatedApiCacheCreation5mInputCost: 0.039135, priceStatus: 'priced' });

    const custom = await api.summaryOf(customRunId);
    expect(custom).toMatchObject({ grossInputTokens: 80, billedCost: null, unpricedTokens: 100, latestModelProvider: 'OPENAI_COMPATIBLE' });
    expect(onlyRuntimeModel(custom)).toMatchObject({
      estimatedApiTotalCost: null, priceStatus: 'no_price', missingPriceReasons: ['model_not_found'],
    });

    // A local model has no cost at all, not a cost of zero, and does not count as usage without a price.
    const local = await api.summaryOf(localRunId);
    expect(local).toMatchObject({
      grossInputTokens: 40, billedCost: null, unpricedTokens: 0, cacheState: 'unsupported_or_local', latestModelProvider: 'OLLAMA',
    });
    expect(onlyRuntimeModel(local)).toMatchObject({ billing: 'local', priceStatus: 'local', estimatedApiTotalCost: null });

    const unknown = await api.summaryOf(unknownRunId);
    expect(unknown).toMatchObject({
      grossInputTokens: 1_000,
      standardInputTokens: 0,
      cacheReadInputTokens: 0,
      cacheState: 'unknown',
      billedCost: null,
      unbilledApiPriceCost: null,
      otherCost: 0.004,
      // A non-Claude ledger reading is consolidated unchanged.
      latestPromptTokens: 1_000,
      effectiveContextWindowTokens: 258_400,
      contextWindowUsagePercent: 0.387,
    });
    expect(onlyRuntimeModel(unknown)).toMatchObject({
      billing: 'unknown', priceStatus: 'partly_priced',
      estimatedApiInputCost: null, estimatedApiOutputCost: 0.004, estimatedApiTotalCost: 0.004,
    });
    // DEC-005 (a) at the ledger boundary: totals and the report survive, the turn-sum reading does not.
    expect(await api.summaryOf(claudeLedgerRunId)).toMatchObject({
      grossInputTokens: 25_027,
      cacheReadInputTokens: 13_656,
      cacheCreationInputTokens: 11_303,
      outputTokens: 443,
      modelCallCount: 1,
      latestRuntimeKind: 'claude_agent_sdk',
      latestModelIdentifier: 'claude-opus-5-5',
      latestPromptTokens: null,
      effectiveContextWindowTokens: null,
      contextWindowUsagePercent: null,
      contextCompactionThresholdTokens: null,
    });
  });

  it('serializes safe-integer token aggregates above the GraphQL Int range', async () => {
    const suffix = randomUUID();
    const runId = `graphql-safe-int-${suffix}`;
    const firstEventInputTokens = 1_500_000_000;
    const secondEventInputTokens = 1_636_827_911;
    const expectedInputTokens = firstEventInputTokens + secondEventInputTokens;
    const expectedOutputTokens = 30;

    await store.recordObservation(buildEvent({
      runId,
      observedAt: '2026-06-25T11:01:00.000Z',
      grossInputTokens: firstEventInputTokens,
      outputTokens: 10,
      totalCost: null,
      status: 'price_missing',
      model: `safe-int-${suffix}`,
      runtimeKind: 'safe-int-runtime',
    }));
    await store.recordObservation(buildEvent({
      runId,
      observedAt: '2026-06-25T11:02:00.000Z',
      grossInputTokens: secondEventInputTokens,
      outputTokens: 20,
      totalCost: null,
      status: 'price_missing',
      model: `safe-int-${suffix}`,
      runtimeKind: 'safe-int-runtime',
    }));

    const figures = {
      grossInputTokens: expectedInputTokens,
      standardInputTokens: expectedInputTokens,
      outputTokens: expectedOutputTokens,
      unpricedTokens: expectedInputTokens + expectedOutputTokens,
      modelCallCount: 2,
    };
    expect(await api.summaryOf(runId)).toMatchObject(figures);
    expect((await api.runsInPeriod('2026-06-25', '2026-06-25')).rows).toEqual([
      expect.objectContaining({ rowId: `agent:${runId}`, rowKind: 'AGENT_RUN', figures: expect.objectContaining(figures) }),
    ]);
  });

  it('commits an unsafe aggregate exactly and rejects the live GraphQL projection without rounding', async () => {
    const suffix = randomUUID();
    const runId = `graphql-unsafe-int-${suffix}`;
    await store.recordObservation(buildEvent({
      runId,
      observedAt: '2026-06-25T12:01:00.000Z',
      grossInputTokens: Number.MAX_SAFE_INTEGER,
      outputTokens: 0,
      totalCost: null,
      status: 'price_missing',
      model: `unsafe-int-${suffix}`,
      runtimeKind: 'unsafe-int-runtime',
    }));

    await expect(store.recordObservation(buildEvent({
      runId,
      observedAt: '2026-06-25T12:02:00.000Z',
      grossInputTokens: 1,
      outputTokens: 0,
      totalCost: null,
      status: 'price_missing',
      model: `unsafe-int-${suffix}`,
      runtimeKind: 'unsafe-int-runtime',
    }))).rejects.toMatchObject({
      name: 'TokenUsageSafeIntegerExceededError',
      code: 'TOKEN_USAGE_SAFE_INTEGER_EXCEEDED',
      field: 'accounting_input_tokens',
    });

    expect(await rootPrismaClient.tokenUsageRunRecord.findUnique({ where: { runId } })).toMatchObject({ revision: 2n });
    expect(await rootPrismaClient.tokenUsageRunRuntimeModel.findMany({ where: { runId } })).toMatchObject([
      { accountingInputTokens: 9_007_199_254_740_992n, modelCallCount: 2n },
    ]);
    await expect(api.summaryOf(runId)).rejects.toThrow('TOKEN_USAGE_SAFE_INTEGER_EXCEEDED:accounting_input_tokens');
  });
});
