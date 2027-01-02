import { agentTokenUsageRunSummarySchema, type AgentTokenUsageRunSummary } from '@autobyteus/agent-presentation-contracts';
import type { RuntimeModelUsageFieldsFragment, TokenUsageRunSummaryFieldsFragment, UsageFiguresFieldsFragment } from '~/generated/graphql';
import type { TokenUsageRunSummary } from '~/types/tokenUsageMeter';
import type { RuntimeModelUsage, UsageFigures, UsagePart, UsagePartFigures, UsageTotals } from '~/types/usageFigures';

/** Usage as the node sends it, in a GraphQL answer or (`liveRunSummary`) in an event, becomes the figures of the page here. */

type UnitPrice = RuntimeModelUsageFieldsFragment['unitPrices']['output'];
const unitPriceOf = ({ status, pricePerMillion }: UnitPrice): UsagePartFigures['unitPrice'] =>
  status === 'mixed' ? 'varies' : pricePerMillion ?? null;

const partsOf = (row: Omit<RuntimeModelUsageFieldsFragment, '__typename'>): RuntimeModelUsage['parts'] => {
  const parts: RuntimeModelUsage['parts'] = {};
  const add = (part: UsagePart, tokens: number, cost: number | null | undefined, price: UnitPrice) => {
    const unitPrice = unitPriceOf(price);
    parts[part] = { tokens, unitPrice, cost: unitPrice === null ? null : cost ?? null };
  };
  const { unitPrices } = row;
  add('uncachedInput', row.standardInputTokens, row.estimatedApiStandardInputCost, unitPrices.standardInput);
  if (row.cacheReadInputTokens) add('cacheRead', row.cacheReadInputTokens, row.estimatedApiCacheReadInputCost, unitPrices.cacheReadInput);
  if (row.cacheCreation5mInputTokens) {
    add('cacheWrite5m', row.cacheCreation5mInputTokens, row.estimatedApiCacheCreation5mInputCost, unitPrices.cacheCreation5mInput);
  }
  if (row.cacheCreation1hInputTokens) {
    add('cacheWrite1h', row.cacheCreation1hInputTokens, row.estimatedApiCacheCreation1hInputCost, unitPrices.cacheCreation1hInput);
  }
  // The cache writes whose lifetime the runtime did not tell.
  const otherWrites = row.cacheCreationInputTokens - row.cacheCreation5mInputTokens - row.cacheCreation1hInputTokens;
  if (otherWrites > 0) {
    const cost = row.estimatedApiCacheCreationInputCost == null ? null : Math.max(0, row.estimatedApiCacheCreationInputCost
      - (row.estimatedApiCacheCreation5mInputCost ?? 0) - (row.estimatedApiCacheCreation1hInputCost ?? 0));
    add('cacheWrite', otherWrites, cost, unitPrices.cacheCreationInput);
  }
  add('output', row.outputTokens, row.estimatedApiOutputCost, unitPrices.output);
  if (row.reasoningOutputTokens) add('thinking', row.reasoningOutputTokens, row.estimatedApiReasoningOutputCost, unitPrices.reasoningOutput);
  return parts;
};

export const toRuntimeModelUsage = (row: Omit<RuntimeModelUsageFieldsFragment, '__typename'>): RuntimeModelUsage => ({
  runtimeModelKey: row.runtimeModelKey,
  runtimeKind: row.runtimeKind ?? '',
  modelDisplayName: row.modelDisplayName ?? '',
  billing: row.billing as RuntimeModelUsage['billing'],
  organization: row.organization ? { id: row.organization.id, label: row.organization.label ?? null, state: row.organization.state as NonNullable<RuntimeModelUsage['organization']>['state'] } : null,
  calls: row.modelCallCount,
  inputTokens: row.grossInputTokens,
  outputTokens: row.outputTokens,
  cacheReadRate: row.cacheReadInputTokenRate ?? null,
  cacheState: row.cacheState as RuntimeModelUsage['cacheState'],
  parts: partsOf(row),
  cost: row.estimatedApiTotalCost ?? null,
  priceStatus: row.priceStatus as RuntimeModelUsage['priceStatus'],
  unpricedTokens: row.unpricedTokens ?? null,
  missingPriceReasons: row.missingPriceReasons as RuntimeModelUsage['missingPriceReasons'],
});

export const toUsageTotals = (totals: Omit<UsageFiguresFieldsFragment, 'runtimeModels' | '__typename'>): UsageTotals => ({
  inputTokens: totals.grossInputTokens,
  outputTokens: totals.outputTokens,
  cacheReadRate: totals.cacheReadInputTokenRate ?? null,
  cacheState: totals.cacheState as UsageTotals['cacheState'],
  billedCost: totals.billedCost ?? null,
  unbilledApiPriceCost: totals.unbilledApiPriceCost ?? null,
  otherCost: totals.otherCost ?? null,
  unpricedTokens: totals.unpricedTokens ?? null,
});

export const toUsageFigures = (figures: Omit<UsageFiguresFieldsFragment, '__typename'>): UsageFigures =>
  ({ ...toUsageTotals(figures), runtimeModels: figures.runtimeModels.map(toRuntimeModelUsage) });

export const toRunSummary = (summary: Omit<TokenUsageRunSummaryFieldsFragment, '__typename'>): TokenUsageRunSummary => ({
  ...toUsageFigures(summary),
  runId: summary.runId,
  delegatedRunCount: summary.delegatedRunCount,
  latestPromptTokens: summary.latestPromptTokens ?? null,
  effectiveContextWindowTokens: summary.effectiveContextWindowTokens ?? null,
  contextWindowUsagePercent: summary.contextWindowUsagePercent ?? null,
  contextCompactionThresholdTokens: summary.contextCompactionThresholdTokens ?? null,
  latestRuntimeKind: summary.latestRuntimeKind ?? null,
  hasCacheWriteRateAssumption: summary.hasCacheWriteRateAssumption,
  revision: summary.revision,
});

type Camel<S extends string> = S extends `${infer Head}_${infer Tail}` ? `${Head}${Capitalize<Camel<Tail>>}` : S;
type CamelFields<T> = T extends readonly (infer Item)[] ? CamelFields<Item>[]
  : T extends object ? { [K in keyof T & string as Camel<K>]: CamelFields<T[K]> } : T;
/** An event names its fields with underscores, GraphQL in camel case; they are otherwise the same summary. */
const camelFields = <T>(value: T): CamelFields<T> => (Array.isArray(value) ? value.map(camelFields)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([field, inner]) => [
    field.replace(/_([a-z0-9])/g, (_match, character: string) => character.toUpperCase()), camelFields(inner),
  ])) : value) as CamelFields<T>;

/** The summary of an event. An agent's own stream is not checked where its frame is parsed, so its contract is checked here. */
export const liveRunSummary = (summary: AgentTokenUsageRunSummary): TokenUsageRunSummary => 
  toRunSummary(camelFields(agentTokenUsageRunSummarySchema.parse(summary)));
