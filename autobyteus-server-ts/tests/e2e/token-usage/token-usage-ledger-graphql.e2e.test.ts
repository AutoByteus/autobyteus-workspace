import 'reflect-metadata';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { initializePrisma, rootPrismaClient, shutdownPrisma } from 'repository_prisma';
import { configureE2eStudioApplicationApiServices } from '../helpers/studio-application-api-services.js';
import { inProcessGraphql, onlyRuntimeModel, type InProcessGraphql } from '../helpers/token-usage-graphql.js';
import { createTokenUsageUpdatedPayload } from '../../../src/agent-execution/domain/agent-run-token-usage.js';
import { createCurrentTokenUsageTestHarness, deleteTokenUsageRuns } from '../../helpers/token-usage-run-record-fixtures.js';
import { configureTokenUsageCapability } from '../../../src/token-usage/providers/token-usage-capability.js';
import type { TokenUsageUpdatedPayload } from '../../../src/agent-execution/domain/agent-run-token-usage.js';
import { appConfigProvider } from '../../../src/config/app-config-provider.js';

const { store } = createCurrentTokenUsageTestHarness(rootPrismaClient);
const createdRunIds = new Set<string>();

const buildEvent = (input: {
  runId: string;
  rootTeamRunId?: string | null;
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
  reasoningTokens?: number | null;
  inputCost?: number | null;
  standardInputCost?: number | null;
  cacheReadInputCost?: number | null;
  cacheCreationInputCost?: number | null;
  cacheCreation5mInputCost?: number | null;
  cacheCreation1hInputCost?: number | null;
  outputCost?: number | null;
  reasoningCost?: number | null;
  totalCost: number | null;
  status: TokenUsageUpdatedPayload['api_cost_status'];
  pricingStatus?: TokenUsageUpdatedPayload['pricing_status'];
  modelProvider?: string | null;
  providerName?: string | null;
  model?: string;
  modelValue?: string | null;
  runtimeKind?: string;
  billing?: TokenUsageUpdatedPayload['billing'];
  ingestionKind?: string;
  missingPriceDimensions?: string[];
  latestPromptTokens?: number | null;
  effectiveContextWindowTokens?: number | null;
  contextWindowUsagePercent?: number | null;
  teamName?: string | null;
  agentName?: string | null;
  runSummary?: string | null;
  runCreatedAt?: string | null;
  memberName?: string | null;
}) => {
  createdRunIds.add(input.runId);
  const cacheReadTokens = input.cacheReadTokens ?? 0;
  const cacheCreationTokens = input.cacheCreationTokens ?? ((input.cacheCreation5mTokens ?? 0) + (input.cacheCreation1hTokens ?? 0));
  const standardInputTokens = input.standardInputTokens ?? Math.max(input.grossInputTokens - cacheReadTokens - cacheCreationTokens, 0);
  const cacheMissInputTokens = input.cacheMissInputTokens ?? standardInputTokens;
  const inputTokenSemantic = input.inputTokenSemantic ?? 'gross_includes_cache';
  const reportedInputTokens = input.reportedInputTokens ?? (inputTokenSemantic === 'base_excludes_cache' ? standardInputTokens : input.grossInputTokens);
  const totalTokens = input.grossInputTokens + input.outputTokens;
  return createTokenUsageUpdatedPayload({
    runId: input.runId,
    payload: {
      usage_event_id: `graphql-ledger-${randomUUID()}`,
      idempotency_key: `graphql-ledger:${randomUUID()}`,
      observed_at: input.observedAt,
      root_team_run_id: input.rootTeamRunId ?? null,
      runtime_kind: input.runtimeKind ?? 'codex_app_server',
      billing: input.billing ?? 'per_token',
      ingestion_kind: input.ingestionKind ?? 'codex_thread_token_usage',
      usage_scope: 'per_turn',
      reports_model_call: true,
      model_provider: input.modelProvider ?? 'OPENAI',
      provider_name: input.providerName ?? null,
      model_identifier: input.model ?? 'gpt-5.4-mini',
      model_value: input.modelValue ?? null,
      input_token_semantic: inputTokenSemantic,
      reported_input_tokens: reportedInputTokens,
      reported_output_tokens: input.outputTokens,
      reported_total_tokens: (reportedInputTokens ?? input.grossInputTokens) + input.outputTokens,
      accounting_input_tokens: input.grossInputTokens,
      accounting_output_tokens: input.outputTokens,
      accounting_total_tokens: totalTokens,
      standard_input_tokens: standardInputTokens,
      cache_miss_input_tokens: cacheMissInputTokens,
      cache_read_input_tokens: cacheReadTokens,
      cache_creation_input_tokens: cacheCreationTokens,
      cache_creation_5m_input_tokens: input.cacheCreation5mTokens ?? 0,
      cache_creation_1h_input_tokens: input.cacheCreation1hTokens ?? 0,
      cache_state: input.cacheState ?? (cacheReadTokens > 0 || cacheCreationTokens > 0 ? 'positive' : 'not_reported'),
      reasoning_output_tokens: input.reasoningTokens ?? null,
      billable_output_tokens: input.outputTokens,
      pricing_status: input.pricingStatus ?? (input.status === 'local_no_api_bill' ? 'local_no_api_bill' : input.status === 'estimated' || input.status === 'partial_price_missing' ? 'trusted' : 'missing'),
      api_cost_status: input.status,
      currency: input.totalCost === null || input.status === 'local_no_api_bill' ? null : 'USD',
      estimated_api_input_cost: input.inputCost ?? null,
      estimated_api_standard_input_cost: input.standardInputCost ?? null,
      estimated_api_cache_read_input_cost: input.cacheReadInputCost ?? null,
      estimated_api_cache_creation_input_cost: input.cacheCreationInputCost ?? null,
      estimated_api_cache_creation_5m_input_cost: input.cacheCreation5mInputCost ?? null,
      estimated_api_cache_creation_1h_input_cost: input.cacheCreation1hInputCost ?? null,
      estimated_api_output_cost: input.outputCost ?? null,
      estimated_api_reasoning_output_cost: input.reasoningCost ?? null,
      estimated_api_total_cost: input.totalCost,
      missing_price_dimensions: input.missingPriceDimensions ?? [],
      latest_prompt_tokens: input.latestPromptTokens ?? null,
      effective_context_window_tokens: input.effectiveContextWindowTokens ?? null,
      context_window_usage_percent: input.contextWindowUsagePercent ?? null,
      team_name: input.teamName ?? null,
      agent_name: input.agentName ?? null,
      run_summary: input.runSummary ?? null,
      run_created_at: input.runCreatedAt ?? null,
      member_display_name: input.memberName ?? null,
    },
  });
};

describe('token usage ledger GraphQL projections', () => {
  let api: InProcessGraphql;
  let studioServices: { close(): void } | undefined;

  beforeAll(async () => {
    await shutdownPrisma();
    await initializePrisma({ datasourceUrl: process.env.DATABASE_URL });
    configureTokenUsageCapability({ kind: 'READY' });
    // The run/team summaries add the runs delegated from them (autobyteus-461 REQ-009), read through the Studio services.
    studioServices = configureE2eStudioApplicationApiServices();
    api = await inProcessGraphql();
  });

  afterAll(async () => {
    studioServices?.close();
    await deleteTokenUsageRuns(rootPrismaClient, createdRunIds);
    createdRunIds.clear();
    await shutdownPrisma();
  });

  it("returns a run's and a Team's usage per runtime model, with the money of each kind", async () => {
    const suffix = randomUUID();
    const standaloneRunId = `graphql-standalone-${suffix}`;
    const teamRunId = `graphql-team-${suffix}`;
    const memberRunId = `graphql-member-${suffix}`;

    await store.recordObservation(buildEvent({
      runId: standaloneRunId,
      observedAt: '2026-06-24T10:01:00.000Z',
      grossInputTokens: 115_908,
      standardInputTokens: 13_444,
      cacheMissInputTokens: 13_444,
      cacheReadTokens: 102_464,
      outputTokens: 5_979,
      reasoningTokens: 0,
      inputCost: 0.31248,
      standardInputCost: 0.107552,
      cacheReadInputCost: 0.204928,
      outputCost: 0.167412,
      totalCost: 0.479892,
      status: 'estimated',
      model: 'glm-5.2',
      modelProvider: 'GLM',
      latestPromptTokens: 13_206,
      effectiveContextWindowTokens: 1_000_000,
      contextWindowUsagePercent: 1.3206,
    }));
    await store.recordObservation(buildEvent({
      runId: memberRunId,
      rootTeamRunId: teamRunId,
      observedAt: '2026-06-24T10:02:00.000Z',
      grossInputTokens: 30,
      standardInputTokens: 30,
      outputTokens: 10,
      reasoningTokens: 3,
      totalCost: null,
      status: 'price_missing',
      model: 'unknown-model',
      modelProvider: 'OPENAI_COMPATIBLE',
      missingPriceDimensions: ['model_not_found'],
    }));

    const run = await api.summaryOf(standaloneRunId);
    expect(run).toMatchObject({
      runId: standaloneRunId,
      delegatedRunCount: 0,
      grossInputTokens: 115_908,
      standardInputTokens: 13_444,
      cacheReadInputTokens: 102_464,
      cacheCreationInputTokens: 0,
      outputTokens: 5_979,
      reasoningOutputTokens: 0,
      cacheState: 'positive',
      billedCost: 0.479892,
      unbilledApiPriceCost: null,
      otherCost: null,
      unpricedTokens: 0,
      latestPromptTokens: 13_206,
      effectiveContextWindowTokens: 1_000_000,
      contextWindowUsagePercent: 1.3206,
      latestModelProvider: 'GLM',
      latestRuntimeKind: 'codex_app_server',
      latestModelIdentifier: 'glm-5.2',
      modelCallCount: 1,
    });
    expect(run.cacheReadInputTokenRate).toBeCloseTo(102_464 / 115_908, 8);
    expect(onlyRuntimeModel(run)).toMatchObject({
      runtimeKind: 'codex_app_server',
      billing: 'per_token',
      organization: null,
      grossInputTokens: 115_908,
      estimatedApiInputCost: 0.31248,
      estimatedApiStandardInputCost: 0.107552,
      estimatedApiCacheReadInputCost: 0.204928,
      estimatedApiOutputCost: 0.167412,
      estimatedApiTotalCost: 0.479892,
      priceStatus: 'priced',
      missingPriceReasons: [],
    });

    const team = await api.teamUsageOf(teamRunId);
    const memberFigures = {
      grossInputTokens: 30,
      standardInputTokens: 30,
      outputTokens: 10,
      reasoningOutputTokens: 3,
      billedCost: null,
      unpricedTokens: 40,
      modelCallCount: 1,
    };
    expect(team.total).toMatchObject({ runId: teamRunId, ...memberFigures });
    expect(onlyRuntimeModel(team.total)).toMatchObject({
      estimatedApiTotalCost: null, priceStatus: 'no_price', missingPriceReasons: ['model_not_found'],
    });
    expect(team.agents).toEqual([expect.objectContaining({ runId: memberRunId, ...memberFigures })]);
    expect(team.agents[0]!.runtimeModels).toEqual(team.total.runtimeModels);
  });

  it('lists a run by the days it had usage, with the figures of its whole life', async () => {
    const runId = `graphql-period-${randomUUID()}`;
    const call = { runId, outputTokens: 10, totalCost: 1, status: 'estimated' as const, runCreatedAt: '2040-06-01T10:00:00.000Z' };
    await store.recordObservation(buildEvent({ ...call, observedAt: '2040-06-24T23:59:59.000Z', grossInputTokens: 100 }));
    await store.recordObservation(buildEvent({ ...call, observedAt: '2040-06-26T00:00:00.000Z', grossInputTokens: 200 }));

    const rowsOf = async (startDate: string, endDate: string) => (await api.runsInPeriod(startDate, endDate)).rows;
    for (const [startDate, endDate] of [['2040-06-24', '2040-06-24'], ['2040-06-26', '2040-06-30']] as const) {
      expect(await rowsOf(startDate, endDate)).toMatchObject([{
        rowId: `agent:${runId}`, createdAt: '2040-06-01T10:00:00.000Z',
        figures: { grossInputTokens: 300, outputTokens: 20, billedCost: 2, modelCallCount: 2 },
      }]);
    }
    // The day between, and the day it was created: no usage.
    expect(await rowsOf('2040-06-25', '2040-06-25')).toEqual([]);
    expect(await rowsOf('2040-06-01', '2040-06-01')).toEqual([]);
  });

  it('returns run-owned task statistics rows without double counting team members', async () => {
    const suffix = randomUUID();
    const olderTeamRunId = `graphql-task-team-older-${suffix}`;
    const newerTeamRunId = `graphql-task-team-newer-${suffix}`;
    const olderMemberRunId = `graphql-task-member-older-${suffix}`;
    const designerMemberRunId = `graphql-task-member-designer-${suffix}`;
    const builderMemberRunId = `graphql-task-member-builder-${suffix}`;
    const studentOneRunId = `graphql-task-member-student-one-${suffix}`;
    const studentTwoRunId = `graphql-task-member-student-two-${suffix}`;
    const repeatedStudentRunId = `graphql-task-member-student-repeat-${suffix}`;
    const codexTaskAgentRunIdOne = `graphql-task-agent-codex-1-${suffix}`;
    const codexTaskAgentRunIdTwo = `graphql-task-agent-codex-2-${suffix}`;
    const nestedTaskAgentRunId = `graphql-task-agent-nested-${suffix}`;
    const standaloneRunId = `graphql-task-standalone-${suffix}`;

    await store.recordObservation(buildEvent({
      runId: olderMemberRunId,
      rootTeamRunId: olderTeamRunId,
      observedAt: '2041-07-01T10:00:00.000Z',
      grossInputTokens: 20,
      outputTokens: 5,
      reasoningTokens: 1,
      totalCost: null,
      status: 'price_missing',
      model: 'missing-price-model',
      runtimeKind: 'codex_app_server',
      missingPriceDimensions: ['model_not_found'],
    }));
    await store.recordObservation(buildEvent({
      runId: standaloneRunId,
      observedAt: '2041-07-01T10:30:00.000Z',
      grossInputTokens: 200,
      standardInputTokens: 140,
      cacheReadTokens: 60,
      outputTokens: 20,
      reasoningTokens: 4,
      inputCost: 2.0,
      standardInputCost: 1.4,
      cacheReadInputCost: 0.6,
      outputCost: 0.2,
      reasoningCost: 0.04,
      totalCost: 2.2,
      status: 'partial_price_missing',
      model: 'gpt-shared',
      runtimeKind: 'codex_app_server',
      missingPriceDimensions: ['cache_creation_price'],
      agentName: 'GraphQL Standalone Agent',
      runSummary: 'Prototype task statistics',
      runCreatedAt: '2041-07-01T10:20:00.000Z',
    }));
    await store.recordObservation(buildEvent({
      runId: designerMemberRunId,
      rootTeamRunId: newerTeamRunId,
      observedAt: '2041-07-01T11:00:00.000Z',
      grossInputTokens: 100,
      standardInputTokens: 60,
      cacheReadTokens: 40,
      outputTokens: 10,
      reasoningTokens: 2,
      inputCost: 1.0,
      standardInputCost: 0.8,
      cacheReadInputCost: 0.2,
      outputCost: 0.1,
      reasoningCost: 0.02,
      totalCost: 1.1,
      status: 'estimated',
      model: 'gpt-shared',
      runtimeKind: 'codex_app_server',
      teamName: 'GraphQL Engineering Team',
      runSummary: 'Ship task statistics',
      runCreatedAt: '2041-07-01T10:58:00.000Z',
      memberName: 'GraphQL Designer',
    }));
    await store.recordObservation(buildEvent({
      runId: builderMemberRunId,
      rootTeamRunId: newerTeamRunId,
      observedAt: '2041-07-01T11:05:00.000Z',
      grossInputTokens: 60,
      standardInputTokens: 60,
      outputTokens: 8,
      reasoningTokens: 3,
      inputCost: 0.6,
      standardInputCost: 0.6,
      outputCost: 0.08,
      reasoningCost: 0.03,
      totalCost: 0.68,
      status: 'estimated',
      model: 'gpt-shared',
      runtimeKind: 'autobyteus',
      teamName: 'GraphQL Engineering Team',
      runSummary: 'Ship task statistics',
      runCreatedAt: '2041-07-01T10:58:00.000Z',
      memberName: 'GraphQL Builder',
    }));
    await store.recordObservation(buildEvent({
      runId: studentOneRunId,
      rootTeamRunId: newerTeamRunId,
      observedAt: '2041-07-01T11:06:00.000Z',
      grossInputTokens: 30,
      standardInputTokens: 30,
      outputTokens: 3,
      inputCost: 0.3,
      standardInputCost: 0.3,
      outputCost: 0.03,
      totalCost: 0.33,
      status: 'estimated',
      model: 'gpt-shared',
      runtimeKind: 'codex_app_server',
      teamName: 'GraphQL Engineering Team',
      memberName: 'student_one',
    }));
    await store.recordObservation(buildEvent({
      runId: studentTwoRunId,
      rootTeamRunId: newerTeamRunId,
      observedAt: '2041-07-01T11:07:00.000Z',
      grossInputTokens: 40,
      standardInputTokens: 40,
      outputTokens: 4,
      inputCost: 0.4,
      standardInputCost: 0.4,
      outputCost: 0.04,
      totalCost: 0.44,
      status: 'estimated',
      model: 'gpt-shared',
      runtimeKind: 'codex_app_server',
      teamName: 'GraphQL Engineering Team',
      memberName: 'student_two',
    }));
    await store.recordObservation(buildEvent({
      runId: nestedTaskAgentRunId,
      rootTeamRunId: newerTeamRunId,
      observedAt: '2041-07-01T11:08:00.000Z',
      grossInputTokens: 20,
      standardInputTokens: 20,
      outputTokens: 2,
      inputCost: 0.2,
      standardInputCost: 0.2,
      outputCost: 0.02,
      totalCost: 0.22,
      status: 'estimated',
      model: 'gpt-shared',
      runtimeKind: 'codex_app_server',
      teamName: 'GraphQL Engineering Team',
      memberName: 'student_one',
    }));
    await store.recordObservation(buildEvent({
      runId: repeatedStudentRunId,
      rootTeamRunId: newerTeamRunId,
      observedAt: '2041-07-01T11:11:00.000Z',
      grossInputTokens: 15,
      standardInputTokens: 15,
      outputTokens: 2,
      inputCost: 0.15,
      standardInputCost: 0.15,
      outputCost: 0.015,
      totalCost: 0.165,
      status: 'estimated',
      model: 'gpt-shared',
      runtimeKind: 'codex_app_server',
      teamName: 'GraphQL Engineering Team',
      memberName: 'student_one',
    }));
    await store.recordObservation(buildEvent({
      runId: codexTaskAgentRunIdOne,
      rootTeamRunId: newerTeamRunId,
      observedAt: '2041-07-01T11:12:00.000Z',
      grossInputTokens: 50,
      standardInputTokens: 50,
      outputTokens: 5,
      inputCost: 0.5,
      standardInputCost: 0.5,
      outputCost: 0.05,
      totalCost: 0.55,
      status: 'estimated',
      model: 'gpt-shared',
      runtimeKind: 'codex_app_server',
      teamName: 'GraphQL Engineering Team',
      memberName: 'Codex',
    }));
    await store.recordObservation(buildEvent({
      runId: codexTaskAgentRunIdTwo,
      rootTeamRunId: newerTeamRunId,
      observedAt: '2041-07-01T11:13:00.000Z',
      grossInputTokens: 25,
      standardInputTokens: 25,
      outputTokens: 3,
      inputCost: 0.25,
      standardInputCost: 0.25,
      outputCost: 0.025,
      totalCost: 0.275,
      status: 'estimated',
      model: 'gpt-shared',
      runtimeKind: 'codex_app_server',
      teamName: 'GraphQL Engineering Team',
      memberName: 'Codex',
    }));

    const { rows } = await api.runsInPeriod('2041-07-01', '2041-07-01');
    expect(rows.map((row) => row.rowId)).toEqual([
      `team:${newerTeamRunId}`,
      `agent:${standaloneRunId}`,
      `team:${olderTeamRunId}`,
    ]);
    expect(rows.some((row) => row.rowId === `agent:${designerMemberRunId}`)).toBe(false);
    expect(rows.some((row) => row.rowId === `agent:${builderMemberRunId}`)).toBe(false);
    expect(rows.some((row) => row.rowId === `agent:${codexTaskAgentRunIdOne}`)).toBe(false);
    expect(rows.some((row) => row.rowId === `agent:${codexTaskAgentRunIdTwo}`)).toBe(false);

    const newerTeam = rows[0]!;
    expect(newerTeam).toMatchObject({
      rowKind: 'TEAM_RUN',
      runId: null,
      rootTeamRunId: newerTeamRunId,
      displayName: 'GraphQL Engineering Team',
      summary: 'Ship task statistics',
      createdAt: '2041-07-01T10:58:00.000Z',
      createdTimeSource: 'RUN_HISTORY',
      figures: {
        grossInputTokens: 340, cacheReadInputTokens: 40, outputTokens: 37, reasoningOutputTokens: 5, unpricedTokens: 0,
        unbilledApiPriceCost: null, otherCost: null,
      },
    });
    expect(newerTeam.figures.billedCost).toBeCloseTo(3.76, 10);
    expect(newerTeam.figures.cacheReadInputTokenRate).toBeCloseTo(40 / 100, 8);
    // One model on two runtimes is two runtime models; what they add up to is the Team's own figure.
    expect(newerTeam.figures.runtimeModels.map((row) => [row.runtimeKind, row.grossInputTokens, row.priceStatus])).toEqual([
      ['codex_app_server', 280, 'priced'], ['autobyteus', 60, 'priced'],
    ]);

    expect(newerTeam.children.every((row) => row.rowKind === 'MEMBER_RUN')).toBe(true);
    const members = Object.fromEntries(newerTeam.children.map((row) =>
      [row.runId, [row.displayName, row.figures.grossInputTokens, row.figures.outputTokens, row.figures.billedCost]]));
    expect(members).toEqual({
      [designerMemberRunId]: ['GraphQL Designer', 100, 10, 1.1],
      [builderMemberRunId]: ['GraphQL Builder', 60, 8, 0.68],
      [studentOneRunId]: ['student_one', 30, 3, 0.33],
      [studentTwoRunId]: ['student_two', 40, 4, 0.44],
      [nestedTaskAgentRunId]: ['student_one', 20, 2, 0.22],
      [repeatedStudentRunId]: ['student_one', 15, 2, 0.165],
      [codexTaskAgentRunIdOne]: ['Codex', 50, 5, 0.55],
      [codexTaskAgentRunIdTwo]: ['Codex', 25, 3, 0.275],
    });

    const standalone = rows[1]!;
    expect(standalone).toMatchObject({
      rowKind: 'AGENT_RUN',
      runId: standaloneRunId,
      rootTeamRunId: null,
      displayName: 'GraphQL Standalone Agent',
      summary: 'Prototype task statistics',
      createdAt: '2041-07-01T10:20:00.000Z',
      createdTimeSource: 'RUN_HISTORY',
      children: [],
      figures: { grossInputTokens: 200, cacheReadInputTokens: 60, outputTokens: 20, reasoningOutputTokens: 4, billedCost: 2.2 },
    });
    expect(onlyRuntimeModel(standalone.figures)).toMatchObject({ priceStatus: 'partly_priced', estimatedApiTotalCost: 2.2 });

    const olderTeam = rows[2]!;
    expect(olderTeam).toMatchObject({
      rowKind: 'TEAM_RUN',
      rootTeamRunId: olderTeamRunId,
      displayName: 'Unknown team run',
      createdAt: '2041-07-01T10:00:00.000Z',
      createdTimeSource: 'FIRST_USAGE_OBSERVED',
      figures: { billedCost: null, unpricedTokens: 25 },
      children: [{ rowKind: 'MEMBER_RUN', runId: olderMemberRunId, displayName: 'Unknown agent run', figures: { grossInputTokens: 20 } }],
    });
    expect(onlyRuntimeModel(olderTeam.figures)).toMatchObject({ priceStatus: 'no_price', estimatedApiTotalCost: null });
  });

  it('names each runtime model with the provider of its usage, also after that provider was removed', async () => {
    const suffix = randomUUID();
    const providerId = `provider_${suffix}`;
    const customProviderPath = path.join(
      appConfigProvider.config.getAppDataDir(),
      'llm',
      'custom-llm-providers.json',
    );
    let originalProviderConfig: Buffer | null = null;
    try {
      originalProviderConfig = await fs.readFile(customProviderPath);
    } catch {
      originalProviderConfig = null;
    }
    await fs.mkdir(path.dirname(customProviderPath), { recursive: true });
    await fs.writeFile(customProviderPath, JSON.stringify({
      version: 2,
      providers: [{
        id: providerId,
        name: 'alibaba_cloud',
        providerType: 'OPENAI_COMPATIBLE',
        baseUrl: 'https://provider.invalid/v1',
      }],
    }), 'utf-8');

    const customModel = `openai-compatible:${providerId}:qwen3.8-max-preview`;
    const teamRunId = `graphql-display-team-${suffix}`;
    const customMemberRunId = `graphql-display-member-custom-${suffix}`;
    const builtInMemberRunId = `graphql-display-member-built-in-${suffix}`;
    const collisionMemberRunId = `graphql-display-member-collision-${suffix}`;
    const standaloneRunId = `graphql-display-standalone-${suffix}`;

    try {
      await store.recordObservation(buildEvent({
        runId: standaloneRunId,
        observedAt: '2046-07-30T10:01:00.000Z',
        grossInputTokens: 100,
        outputTokens: 10,
        totalCost: 1.1,
        status: 'estimated',
        model: customModel,
        modelValue: 'qwen3.8-max-preview',
        modelProvider: 'OPENAI_COMPATIBLE',
        providerName: 'alibaba_cloud',
        runtimeKind: 'autobyteus',
      }));
      await store.recordObservation(buildEvent({
        runId: standaloneRunId,
        observedAt: '2046-07-30T10:02:00.000Z',
        grossInputTokens: 80,
        outputTokens: 8,
        totalCost: 0.88,
        status: 'estimated',
        model: 'deepseek-v4-flash',
        modelValue: 'deepseek-v4-flash',
        modelProvider: 'DEEPSEEK',
        runtimeKind: 'autobyteus',
      }));
      await store.recordObservation(buildEvent({
        runId: standaloneRunId,
        observedAt: '2046-07-30T10:03:00.000Z',
        grossInputTokens: 60,
        outputTokens: 6,
        totalCost: 0.66,
        status: 'estimated',
        model: 'gpt-5.6-luna',
        modelValue: 'gpt-5.6-luna',
        modelProvider: 'OPENAI',
        runtimeKind: 'codex_app_server',
      }));
      await store.recordObservation(buildEvent({
        runId: customMemberRunId,
        rootTeamRunId: teamRunId,
        observedAt: '2046-07-30T10:04:00.000Z',
        grossInputTokens: 30,
        outputTokens: 3,
        totalCost: 0.33,
        status: 'estimated',
        model: customModel,
        modelValue: 'qwen3.8-max-preview',
        modelProvider: 'OPENAI_COMPATIBLE',
        providerName: 'alibaba_cloud',
        runtimeKind: 'autobyteus',
        memberName: 'custom',
      }));
      await store.recordObservation(buildEvent({
        runId: builtInMemberRunId,
        rootTeamRunId: teamRunId,
        observedAt: '2046-07-30T10:05:00.000Z',
        grossInputTokens: 20,
        outputTokens: 2,
        totalCost: 0.22,
        status: 'estimated',
        model: 'deepseek-v4-flash',
        modelValue: 'deepseek-v4-flash',
        modelProvider: 'DEEPSEEK',
        runtimeKind: 'autobyteus',
        memberName: 'built-in',
      }));
      await store.recordObservation(buildEvent({
        runId: collisionMemberRunId,
        rootTeamRunId: teamRunId,
        observedAt: '2046-07-30T10:06:00.000Z',
        grossInputTokens: 10,
        outputTokens: 1,
        totalCost: 0.11,
        status: 'estimated',
        model: customModel,
        modelValue: 'qwen3.8-max-preview',
        modelProvider: 'OPENAI',
        runtimeKind: 'codex_app_server',
        memberName: 'collision',
      }));

      const namesOf = (figures: { runtimeModels: { runtimeKind: string | null; modelDisplayName: string | null; grossInputTokens: number }[] }) =>
        figures.runtimeModels.map((row) => [row.runtimeKind, row.modelDisplayName, row.grossInputTokens]);
      const { rows } = await api.runsInPeriod('2046-07-30', '2046-07-30');
      const standalone = rows.find((row) => row.rowId === `agent:${standaloneRunId}`)!;
      expect(namesOf(standalone.figures)).toEqual([
        ['autobyteus', 'alibaba_cloud:qwen3.8-max-preview', 100],
        ['autobyteus', 'deepseek-v4-flash', 80],
        ['codex_app_server', 'gpt-5.6-luna', 60],
      ]);
      const team = rows.find((row) => row.rowId === `team:${teamRunId}`)!;
      // One model identifier reported by two runtimes is two runtime models, each with its own name.
      expect(namesOf(team.figures)).toEqual([
        ['autobyteus', 'alibaba_cloud:qwen3.8-max-preview', 30],
        ['autobyteus', 'deepseek-v4-flash', 20],
        ['codex_app_server', customModel, 10],
      ]);
      expect(Object.fromEntries(team.children.map((row) => [row.displayName, namesOf(row.figures)]))).toEqual({
        custom: [['autobyteus', 'alibaba_cloud:qwen3.8-max-preview', 30]],
        'built-in': [['autobyteus', 'deepseek-v4-flash', 20]],
        collision: [['codex_app_server', customModel, 10]],
      });

      await fs.rm(customProviderPath, { force: true });
      expect(namesOf(await api.summaryOf(customMemberRunId))).toEqual([['autobyteus', 'alibaba_cloud:qwen3.8-max-preview', 30]]);
    } finally {
      if (originalProviderConfig) {
        await fs.writeFile(customProviderPath, originalProviderConfig);
      } else {
        await fs.rm(customProviderPath, { force: true });
      }
    }
  });
});
