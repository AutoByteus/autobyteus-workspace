import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { initializePrisma, rootPrismaClient, shutdownPrisma } from 'repository_prisma';
import {
  executeGraphql,
  removeOwnedTestRuntime,
  testRuntimeDatabase,
  startBuiltTestServer,
  testRuntimeRoot,
} from '../../../../test-support/live-e2e/test-runtime-bootstrap.mjs';
import { onlyRuntimeModel, tokenUsageQueries } from '../helpers/token-usage-graphql.js';
import {
  buildCurrentTokenUsagePayload,
  createCurrentTokenUsageTestHarness,
} from '../../helpers/token-usage-run-record-fixtures.js';

type RunningTestServer = Awaited<ReturnType<typeof startBuiltTestServer>>;

const runningServers = new Set<RunningTestServer>();
const ownedTargets: Array<{
  runtimeRoot: string;
  database: ReturnType<typeof testRuntimeDatabase>;
}> = [];

const readUsage = async (serverUrl: string, input: { standaloneRunId: string; teamRunId: string; memberRunId: string }) => {
  const api = tokenUsageQueries((source, variables) => executeGraphql(serverUrl, source, variables));
  return {
    standalone: await api.summaryOf(input.standaloneRunId),
    member: await api.summaryOf(input.memberRunId),
    team: await api.teamUsageOf(input.teamRunId),
  };
};

afterEach(async () => {
  await shutdownPrisma();
  for (const server of runningServers) {
    if (server.child.exitCode === null) server.child.kill('SIGKILL');
  }
  runningServers.clear();
  for (const target of ownedTargets.splice(0)) {
    await removeOwnedTestRuntime(target.runtimeRoot);
  }
});

describe('token usage current-record process restart', () => {
  it('reopens unchanged standalone and exact team-member records through built-server GraphQL', async () => {
    const suffix = `${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const runtimeRoot = path.join(testRuntimeRoot, `token-usage-restart-${suffix}`);
    const database = testRuntimeDatabase(runtimeRoot);
    ownedTargets.push({ runtimeRoot, database });

    const firstServer = await startBuiltTestServer({
      runtimeRoot,
    });
    runningServers.add(firstServer);

    await shutdownPrisma();
    await initializePrisma({ datasourceUrl: database.databaseUrl });
    const { store } = createCurrentTokenUsageTestHarness(rootPrismaClient);

    const standaloneRunId = `standalone-${suffix}`;
    const teamRunId = `team-a-${suffix}`;
    const memberRunId = `member-a-${suffix}`;
    const foreignTeamRunId = `team-b-${suffix}`;
    const foreignMemberRunId = `member-b-${suffix}`;

    await store.recordObservation(buildCurrentTokenUsagePayload({
      runId: standaloneRunId,
      eventId: `standalone-1-${suffix}`,
      observedAt: '2026-08-20T10:00:00.000Z',
      inputTokens: 100,
      standardInputTokens: 70,
      cacheReadTokens: 30,
      outputTokens: 20,
      reasoningTokens: 4,
      inputCost: 0.001,
      outputCost: 0.002,
      reasoningCost: 0.0004,
      totalCost: 0.0034,
      inputPricePerMillion: 10,
      outputPricePerMillion: 100,
      currency: 'USD',
      modelProvider: 'OPENAI',
      modelIdentifier: 'gpt-5.6-sol',
      runtimeKind: 'codex_app_server',
      billing: 'subscription',
      latestPromptTokens: 80,
      effectiveContextWindowTokens: 200_000,
      contextWindowUsagePercent: 0.04,
    }));
    await store.recordObservation(buildCurrentTokenUsagePayload({
      runId: standaloneRunId,
      eventId: `standalone-2-${suffix}`,
      observedAt: '2026-08-20T10:05:00.000Z',
      inputTokens: 50,
      outputTokens: 5,
      reasoningTokens: 1,
      inputCost: 0.0005,
      outputCost: 0.0005,
      reasoningCost: 0.0001,
      totalCost: 0.0011,
      inputPricePerMillion: 10,
      outputPricePerMillion: 100,
      currency: 'USD',
      modelProvider: 'OPENAI',
      modelIdentifier: 'gpt-5.6-sol',
      runtimeKind: 'codex_app_server',
      billing: 'subscription',
      latestPromptTokens: 90,
      effectiveContextWindowTokens: 200_000,
      contextWindowUsagePercent: 0.045,
    }));

    await store.recordObservation(buildCurrentTokenUsagePayload({
      runId: memberRunId,
      rootTeamRunId: teamRunId,
      eventId: `member-a-1-${suffix}`,
      observedAt: '2026-08-20T10:01:00.000Z',
      inputTokens: 40,
      outputTokens: 10,
      inputCost: 0.0004,
      outputCost: 0.001,
      totalCost: 0.0014,
      inputPricePerMillion: 10,
      outputPricePerMillion: 100,
      currency: 'USD',
      modelProvider: 'OPENAI',
      modelIdentifier: 'gpt-5.6-sol',
      runtimeKind: 'codex_app_server',
      billing: 'subscription',
      latestPromptTokens: 35,
      effectiveContextWindowTokens: 200_000,
      contextWindowUsagePercent: 0.0175,
      teamName: 'Team A',
      memberDisplayName: 'Member A',
    }));
    await store.recordObservation(buildCurrentTokenUsagePayload({
      runId: memberRunId,
      rootTeamRunId: teamRunId,
      eventId: `member-a-2-${suffix}`,
      observedAt: '2026-08-20T10:06:00.000Z',
      inputTokens: 20,
      outputTokens: 5,
      inputCost: 0.0002,
      outputCost: 0.0005,
      totalCost: 0.0007,
      inputPricePerMillion: 10,
      outputPricePerMillion: 100,
      currency: 'USD',
      modelProvider: 'OPENAI',
      modelIdentifier: 'gpt-5.6-sol',
      runtimeKind: 'codex_app_server',
      billing: 'subscription',
      latestPromptTokens: 42,
      effectiveContextWindowTokens: 200_000,
      contextWindowUsagePercent: 0.021,
      teamName: 'Team A',
      memberDisplayName: 'Member A',
    }));
    await store.recordObservation(buildCurrentTokenUsagePayload({
      runId: foreignMemberRunId,
      rootTeamRunId: foreignTeamRunId,
      eventId: `member-b-1-${suffix}`,
      observedAt: '2026-08-20T10:02:00.000Z',
      inputTokens: 7,
      outputTokens: 3,
      totalCost: null,
      apiCostStatus: 'price_missing',
      modelProvider: 'OPENAI',
      modelIdentifier: 'unpriced-model',
      runtimeKind: 'codex_app_server',
      billing: 'subscription',
      teamName: 'Team B',
      memberDisplayName: 'Member B',
    }));

    const runs = { standaloneRunId, teamRunId, memberRunId };
    const beforeRestart = await readUsage(firstServer.serverUrl, runs);
    expect(beforeRestart.standalone).toMatchObject({
      runId: standaloneRunId,
      grossInputTokens: 150,
      standardInputTokens: 120,
      cacheReadInputTokens: 30,
      outputTokens: 25,
      reasoningOutputTokens: 5,
      billedCost: null,
      unbilledApiPriceCost: 0.0045,
      latestPromptTokens: 90,
      effectiveContextWindowTokens: 200_000,
      contextWindowUsagePercent: 0.045,
      latestModelProvider: 'OPENAI',
      latestModelIdentifier: 'gpt-5.6-sol',
      latestRuntimeKind: 'codex_app_server',
      modelCallCount: 2,
    });
    expect(onlyRuntimeModel(beforeRestart.standalone)).toMatchObject({
      billing: 'subscription',
      priceStatus: 'priced',
      estimatedApiInputCost: 0.0015,
      estimatedApiOutputCost: 0.0025,
      estimatedApiReasoningOutputCost: 0.0005,
      estimatedApiTotalCost: 0.0045,
      unitPrices: { standardInput: { status: 'single', pricePerMillion: 10 }, output: { status: 'single', pricePerMillion: 100 } },
    });
    expect(beforeRestart.member).toMatchObject({
      runId: memberRunId, grossInputTokens: 60, outputTokens: 15, unbilledApiPriceCost: 0.0021, modelCallCount: 2,
    });
    // The Team's figures are its own member's; the other Team's member is in neither.
    expect(beforeRestart.team.total).toMatchObject({
      runId: teamRunId, grossInputTokens: 60, outputTokens: 15, unbilledApiPriceCost: 0.0021, unpricedTokens: 0,
      runtimeModels: beforeRestart.member.runtimeModels,
    });
    expect(beforeRestart.team.agents).toEqual([beforeRestart.member]);

    await shutdownPrisma();
    await firstServer.stop();
    runningServers.delete(firstServer);

    const restartedServer = await startBuiltTestServer({
      runtimeRoot,
    });
    runningServers.add(restartedServer);
    expect(await readUsage(restartedServer.serverUrl, runs)).toEqual(beforeRestart);

    await restartedServer.stop();
    runningServers.delete(restartedServer);
    await initializePrisma({ datasourceUrl: database.databaseUrl });
    expect(await rootPrismaClient.tokenUsageRunRecord.count()).toBe(3);
    expect(await rootPrismaClient.tokenUsageRunRecord.count({
      where: { rootTeamRunId: teamRunId },
    })).toBe(1);
    expect(await rootPrismaClient.tokenUsageRunRecord.count({
      where: { rootTeamRunId: foreignTeamRunId },
    })).toBe(1);
  }, 240_000);
});
