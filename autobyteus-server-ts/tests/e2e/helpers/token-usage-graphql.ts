import "reflect-metadata";
import { createRequire } from "node:module";
import path from "node:path";
import type { graphql as graphqlFn } from "graphql";
import type {
  TeamTokenUsageGraphql,
  TokenUsageRunSummaryGraphql,
  TokenUsageTaskStatisticsResultGraphql,
} from "../../../src/api/graphql/types/token-usage-stats.js";
import type { RuntimeModelUsageGraphql, UsageFiguresGraphql } from "../../../src/api/graphql/types/usage-figures.js";

const TOKEN_FIELDS = `modelCallCount grossInputTokens standardInputTokens cacheReadInputTokens cacheCreationInputTokens
  cacheCreation5mInputTokens cacheCreation1hInputTokens outputTokens reasoningOutputTokens cacheReadInputTokenRate cacheState`;
const PRICE = "{ status pricePerMillion }";

export const USAGE_TOTAL_FIELDS = `${TOKEN_FIELDS} billedCost unbilledApiPriceCost otherCost unpricedTokens`;

export const RUNTIME_MODEL_FIELDS = `${TOKEN_FIELDS}
  runtimeModelKey runtimeKind modelDisplayName billing organization { id label state }
  estimatedApiInputCost estimatedApiStandardInputCost estimatedApiCacheReadInputCost estimatedApiCacheCreationInputCost
  estimatedApiCacheCreation5mInputCost estimatedApiCacheCreation1hInputCost estimatedApiOutputCost
  estimatedApiReasoningOutputCost estimatedApiTotalCost priceStatus unpricedTokens missingPriceReasons
  unitPrices { standardInput ${PRICE} cacheReadInput ${PRICE} cacheCreationInput ${PRICE} cacheCreation5mInput ${PRICE}
    cacheCreation1hInput ${PRICE} output ${PRICE} reasoningOutput ${PRICE} }`;

export const USAGE_FIGURES_FIELDS = `${USAGE_TOTAL_FIELDS} runtimeModels { ${RUNTIME_MODEL_FIELDS} }`;

export const RUN_SUMMARY_FIELDS = `runId delegatedRunCount latestPromptTokens effectiveContextWindowTokens
  contextWindowUsagePercent contextCompactionThresholdTokens latestModelProvider latestModelIdentifier latestRuntimeKind
  hasCacheWriteRateAssumption revision ${USAGE_FIGURES_FIELDS}`;

const TASK_ROW_FIELDS = `rowId rowKind runId rootTeamRunId displayName summary createdAt createdTimeSource
  figures { ${USAGE_FIGURES_FIELDS} }`;

/** Runs one operation and returns its data; throws its first error. In process, or against a server over HTTP. */
export type ExecuteGraphql = <T>(source: string, variables: Record<string, unknown>) => Promise<T>;

/** The token usage answers a client reads, over any transport. */
export const tokenUsageQueries = (execute: ExecuteGraphql) => ({
  summaryOf: async (runId: string): Promise<TokenUsageRunSummaryGraphql> =>
    (await execute<{ summary: TokenUsageRunSummaryGraphql }>(
      `query($runId: String!) { summary: getAgentRunTokenUsageSummary(runId: $runId) { ${RUN_SUMMARY_FIELDS} } }`,
      { runId },
    )).summary,
  teamUsageOf: async (teamRunId: string): Promise<TeamTokenUsageGraphql> =>
    (await execute<{ usage: TeamTokenUsageGraphql }>(
      `query($teamRunId: String!) { usage: getTeamRunTokenUsage(teamRunId: $teamRunId) {
        total { ${RUN_SUMMARY_FIELDS} } agents { ${RUN_SUMMARY_FIELDS} } } }`,
      { teamRunId },
    )).usage,
  runsInPeriod: async (startDate: string, endDate: string): Promise<TokenUsageTaskStatisticsResultGraphql> =>
    (await execute<{ statistics: TokenUsageTaskStatisticsResultGraphql }>(
      `query($startDate: String!, $endDate: String!) {
        statistics: tokenUsageTaskStatisticsInPeriod(startDate: $startDate, endDate: $endDate) {
          countsFrom rows { ${TASK_ROW_FIELDS} children { ${TASK_ROW_FIELDS} } } } }`,
      { startDate, endDate },
    )).statistics,
});

/** The Studio schema in this process, as the resolvers see it. */
export const inProcessGraphql = async () => {
  // Loaded here: a suite that reads a server over HTTP does not need the resolvers in its own process.
  const { buildGraphqlSchema } = await import("../../../src/api/graphql/schema.js");
  const schema = await buildGraphqlSchema();
  const require = createRequire(import.meta.url);
  const typeGraphqlRoot = path.dirname(require.resolve("type-graphql"));
  const graphql = (await import(require.resolve("graphql", { paths: [typeGraphqlRoot] }))).graphql as typeof graphqlFn;
  const run = (source: string, variables: Record<string, unknown> = {}) => graphql({ schema, source, variableValues: variables });
  const execute: ExecuteGraphql = async <T>(source: string, variables: Record<string, unknown>) => {
    const result = await run(source, variables);
    if (result.errors?.length) throw result.errors[0];
    return result.data as T;
  };
  return { run, execute, ...tokenUsageQueries(execute) };
};

export type InProcessGraphql = Awaited<ReturnType<typeof inProcessGraphql>>;

/** The one runtime model a run was served by; a test that expects another number of them fails here. */
export const onlyRuntimeModel = (figures: Pick<UsageFiguresGraphql, "runtimeModels">): RuntimeModelUsageGraphql => {
  if (figures.runtimeModels.length !== 1) throw new Error(`Expected one runtime model, got ${figures.runtimeModels.length}`);
  return figures.runtimeModels[0]!;
};
