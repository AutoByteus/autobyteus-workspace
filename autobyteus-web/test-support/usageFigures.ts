import type { AgentTokenUsageRunSummary, AgentTokenUsageUpdate } from '@autobyteus/agent-presentation-contracts';
import type { RuntimeModelUsageFieldsFragment, TokenUsageRunSummaryFieldsFragment } from '~/generated/graphql';
import { toRunSummary, toRuntimeModelUsage } from '~/services/agentStreaming/tokenUsageRunSummaryMapper';
import type { TokenUsageRunSummary } from '~/types/tokenUsageMeter';
import type { RuntimeModelUsage } from '~/types/usageFigures';

/** Made-up usage in the node's own form (autobyteus-687): a GraphQL answer, the event of the same usage, and the page's figures. */

type RowAnswer = Omit<RuntimeModelUsageFieldsFragment, '__typename'>;
type SummaryAnswer = Omit<TokenUsageRunSummaryFieldsFragment, '__typename'>;
const none = { status: 'not_applicable', pricePerMillion: null } as const;
const single = (pricePerMillion: number) => ({ status: 'single', pricePerMillion });

/** AutoByteus's own runtime on Claude Sonnet 5.5, billed to the organization "Company": 400,000 in, 7,000 out, $0.51. */
export const usageRowAnswer = (overrides: Partial<RowAnswer> = {}): RowAnswer => ({
  runtimeModelKey: 'autobyteus|sonnet|company', runtimeKind: 'autobyteus', modelDisplayName: 'Claude Sonnet 5.5', billing: 'per_token',
  organization: { id: 'key-company', label: 'Company', state: 'named' }, modelCallCount: 18,
  grossInputTokens: 400_000, standardInputTokens: 100_000, cacheReadInputTokens: 250_000, cacheCreationInputTokens: 50_000,
  cacheCreation5mInputTokens: 40_000, cacheCreation1hInputTokens: 10_000, outputTokens: 7_000, reasoningOutputTokens: 2_000,
  cacheReadInputTokenRate: 0.625, cacheState: 'positive', estimatedApiStandardInputCost: 0.2,
  estimatedApiCacheReadInputCost: 0.05, estimatedApiCacheCreationInputCost: 0.19, estimatedApiCacheCreation5mInputCost: 0.1,
  estimatedApiCacheCreation1hInputCost: 0.09, estimatedApiOutputCost: 0.07, estimatedApiReasoningOutputCost: 0.02,
  estimatedApiTotalCost: 0.51, priceStatus: 'priced', unpricedTokens: 0, missingPriceReasons: [],
  unitPrices: { standardInput: single(2), cacheReadInput: single(0.2), cacheCreationInput: { status: 'mixed', pricePerMillion: null },
    cacheCreation5mInput: single(2.5), cacheCreation1hInput: single(9), output: single(10), reasoningOutput: single(10) },
  ...overrides,
});

/** Codex on GPT-6.1 Terra in a subscription: 120,000 in, 3,000 out, $0.20 at API prices. */
export const codexRowAnswer = (overrides: Partial<RowAnswer> = {}): RowAnswer => usageRowAnswer({
  runtimeModelKey: 'codex|terra|subscription', runtimeKind: 'codex_app_server', modelDisplayName: 'GPT-6.1 Terra', billing: 'subscription',
  organization: null, modelCallCount: 4, grossInputTokens: 120_000, standardInputTokens: 20_000, cacheReadInputTokens: 100_000,
  cacheCreationInputTokens: 0, cacheCreation5mInputTokens: 0, cacheCreation1hInputTokens: 0, outputTokens: 3_000, reasoningOutputTokens: 0,
  cacheReadInputTokenRate: 100_000 / 120_000, estimatedApiStandardInputCost: 0.1, estimatedApiCacheReadInputCost: 0.05,
  estimatedApiCacheCreationInputCost: null, estimatedApiCacheCreation5mInputCost: null, estimatedApiCacheCreation1hInputCost: null,
  estimatedApiOutputCost: 0.05, estimatedApiReasoningOutputCost: null, estimatedApiTotalCost: 0.2,
  unitPrices: { standardInput: single(5), cacheReadInput: single(0.5), cacheCreationInput: none, cacheCreation5mInput: none,
    cacheCreation1hInput: none, output: single(16.6667), reasoningOutput: none },
  ...overrides,
});

const missing = { status: 'missing', pricePerMillion: null } as const;
/** A row whose model has no price: Antigravity, 60,000 in, 2,000 out. */
export const unpricedRowAnswer = (overrides: Partial<RowAnswer> = {}): RowAnswer => codexRowAnswer({
  runtimeModelKey: 'agy|flash|unknown', runtimeKind: 'antigravity_cli', modelDisplayName: 'Gemini 3.7 Flash', billing: 'unknown',
  modelCallCount: 2, grossInputTokens: 60_000, standardInputTokens: 60_000, cacheReadInputTokens: 0, outputTokens: 2_000,
  cacheReadInputTokenRate: null, cacheState: 'not_reported', estimatedApiStandardInputCost: null, estimatedApiCacheReadInputCost: null,
  estimatedApiOutputCost: null, estimatedApiTotalCost: null, priceStatus: 'no_price', unpricedTokens: 62_000, missingPriceReasons: ['no_public_price'],
  unitPrices: { standardInput: missing, cacheReadInput: none, cacheCreationInput: none, cacheCreation5mInput: none,
    cacheCreation1hInput: none, output: missing, reasoningOutput: none },
  ...overrides,
});

/** A local model: nobody sends a bill. */
export const localRowAnswer = (overrides: Partial<RowAnswer> = {}): RowAnswer => {
  const local = { status: 'local_no_api_bill', pricePerMillion: null } as const;
  return unpricedRowAnswer({
    runtimeModelKey: 'autobyteus|qwen|local', runtimeKind: 'autobyteus', modelDisplayName: 'Qwen 3.5', billing: 'local',
    cacheState: 'unsupported_or_local', priceStatus: 'local', unpricedTokens: 0, missingPriceReasons: [],
    unitPrices: { standardInput: local, cacheReadInput: none, cacheCreationInput: none, cacheCreation5mInput: none,
      cacheCreation1hInput: none, output: local, reasoningOutput: none },
    ...overrides,
  });
};

/** A run's usage as a query answers it. Its totals are written by the test: the page takes them as the node made them. */
export const runSummaryAnswer = (overrides: Partial<SummaryAnswer> = {}): SummaryAnswer => ({
  runId: 'run-1', delegatedRunCount: 0, grossInputTokens: 400_000, outputTokens: 7_000, cacheReadInputTokenRate: 0.625,
  cacheState: 'positive', billedCost: 0.51, unbilledApiPriceCost: null, otherCost: null, unpricedTokens: 0,
  runtimeModels: [usageRowAnswer() as RuntimeModelUsageFieldsFragment],
  latestPromptTokens: 20_000, effectiveContextWindowTokens: 200_000, contextWindowUsagePercent: 10,
  contextCompactionThresholdTokens: null, latestRuntimeKind: 'autobyteus', hasCacheWriteRateAssumption: false, revision: 1,
  ...overrides,
});
/** What the node answers for a run nobody recorded usage of. */
export const noUsageAnswer = (runId: string): SummaryAnswer => runSummaryAnswer({
  runId, grossInputTokens: 0, outputTokens: 0, cacheReadInputTokenRate: null, cacheState: 'unknown', billedCost: null, runtimeModels: [],
  latestPromptTokens: null, effectiveContextWindowTokens: null, contextWindowUsagePercent: null, latestRuntimeKind: null, revision: 0,
});

const underscored = (value: unknown): unknown => (Array.isArray(value) ? value.map(underscored)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([field, inner]) => [
    field.replace(/([A-Z])/g, (letter) => `_${letter.toLowerCase()}`).replace(/([a-z])(\d)/g, '$1_$2'), underscored(inner),
  ])) : value);
/** The same usage as it stands in an event. */
export const runSummaryInEvent = (overrides: Partial<SummaryAnswer> = {}): AgentTokenUsageRunSummary => {
  const answer = runSummaryAnswer(overrides);
  const total = (field: 'standardInputTokens' | 'cacheReadInputTokens' | 'cacheCreationInputTokens' | 'cacheCreation5mInputTokens'
    | 'cacheCreation1hInputTokens' | 'reasoningOutputTokens' | 'modelCallCount') => answer.runtimeModels.reduce((sum, row) => sum + row[field], 0);
  return underscored({
    ...answer,
    modelCallCount: total('modelCallCount'), standardInputTokens: total('standardInputTokens'), cacheReadInputTokens: total('cacheReadInputTokens'),
    cacheCreationInputTokens: total('cacheCreationInputTokens'), cacheCreation5mInputTokens: total('cacheCreation5mInputTokens'),
    cacheCreation1hInputTokens: total('cacheCreation1hInputTokens'), reasoningOutputTokens: total('reasoningOutputTokens'),
    latestModelProvider: 'ANTHROPIC', latestModelIdentifier: 'claude-sonnet-5-5',
    runtimeModels: answer.runtimeModels.map((row) => ({ ...row, estimatedApiInputCost: null })),
  }) as AgentTokenUsageRunSummary;
};
export const usageEvent = (summary: Partial<SummaryAnswer> | null = {}, overrides: Partial<AgentTokenUsageUpdate> = {}): AgentTokenUsageUpdate => ({
  run_id: summary?.runId ?? 'run-1', reports_model_call: true, output_throughput: null,
  run_summary_after_event: summary ? runSummaryInEvent(summary) : null, ...overrides,
});

export const usageRow = (overrides: Partial<RowAnswer> = {}): RuntimeModelUsage => toRuntimeModelUsage(usageRowAnswer(overrides));
export const runSummary = (overrides: Partial<SummaryAnswer> = {}): TokenUsageRunSummary => toRunSummary(runSummaryAnswer(overrides));
