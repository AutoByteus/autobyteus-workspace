import type { RuntimeModelUsage } from "../domain/runtime-model.js";
import {
  TOKEN_USAGE_COST_FIELDS,
  TOKEN_USAGE_TOKEN_FIELDS,
  type TokenUsageCostTotals,
  type TokenUsagePricingSummary,
  type TokenUsageTokenTotals,
} from "../domain/token-usage-accounting-summary.js";
import { summarizeCacheState } from "../domain/token-usage-component-basis.js";
import {
  MISSING_PRICE_REASONS,
  type MissingPriceReason,
  type RuntimeModelFigures,
  type UsageFigures,
  type UsagePriceStatus,
  type UsageTokenFigures,
} from "../domain/usage-figures.js";
import { emptyTokenUsagePricingSummary, mergeTokenUsagePricingSummaries } from "./token-usage-pricing-summary.js";

export class TokenUsageSafeIntegerExceededError extends Error {
  readonly code = "TOKEN_USAGE_SAFE_INTEGER_EXCEEDED";

  constructor(readonly field: string) {
    super(`TOKEN_USAGE_SAFE_INTEGER_EXCEEDED:${field}`);
    this.name = "TokenUsageSafeIntegerExceededError";
  }
}

export const tokenUsageSafeNumber = (value: bigint, field: string): number => {
  const number = Number(value);
  if (!Number.isSafeInteger(number)) throw new TokenUsageSafeIntegerExceededError(field);
  return number;
};

/** Null when none has a cost: a missing cost is not a cost of zero. */
const sumCosts = (costs: readonly (number | null)[]): number | null => {
  const known = costs.filter((cost): cost is number => cost !== null);
  if (known.length === 0) return null;
  const sum = known.reduce((total, cost) => total + cost, 0);
  if (!Number.isFinite(sum)) throw new Error("TOKEN_USAGE_COST_NOT_FINITE");
  return sum;
};

const sumTokens = (usages: readonly RuntimeModelUsage[]): TokenUsageTokenTotals => Object.fromEntries(
  TOKEN_USAGE_TOKEN_FIELDS.map((field) => [field, usages.reduce((sum, usage) => sum + usage.tokenTotals[field], 0n)]),
) as TokenUsageTokenTotals;

/** Null when one count is not known: a number that is too small would be false. */
const sumUnpricedTokens = (usages: readonly RuntimeModelUsage[]): number | null => {
  const sum = usages.reduce<bigint | null>((total, { unpricedTokens }) =>
    total === null || unpricedTokens === null ? null : total + unpricedTokens, 0n);
  return sum === null ? null : tokenUsageSafeNumber(sum, "unpriced_tokens");
};

const cacheReadRate = (usages: readonly RuntimeModelUsage[]): number | null => {
  const reporting = sumTokens(usages.filter(({ cacheState }) => cacheState === "positive" || cacheState === "zero_reported"));
  return reporting.accounting_input_tokens > 0n
    ? Number(reporting.cache_read_input_tokens) / Number(reporting.accounting_input_tokens)
    : null;
};

const tokenFigures = (usages: readonly RuntimeModelUsage[]): UsageTokenFigures => {
  const tokens = sumTokens(usages);
  const count = (field: keyof TokenUsageTokenTotals): number => tokenUsageSafeNumber(tokens[field], field);
  return {
    model_call_count: tokenUsageSafeNumber(usages.reduce((sum, usage) => sum + usage.modelCallCount, 0n), "model_call_count"),
    gross_input_tokens: count("accounting_input_tokens"),
    standard_input_tokens: count("standard_input_tokens"),
    cache_read_input_tokens: count("cache_read_input_tokens"),
    cache_creation_input_tokens: count("cache_creation_input_tokens"),
    cache_creation_5m_input_tokens: count("cache_creation_5m_input_tokens"),
    cache_creation_1h_input_tokens: count("cache_creation_1h_input_tokens"),
    output_tokens: count("accounting_output_tokens"),
    reasoning_output_tokens: count("reasoning_output_tokens"),
    cache_read_input_token_rate: cacheReadRate(usages),
    cache_state: summarizeCacheState(usages.map(({ cacheState }) => cacheState)),
  };
};

const priceStatusOf = ({ apiCostStatuses }: TokenUsagePricingSummary): UsagePriceStatus => {
  const status = apiCostStatuses.status === "single" ? apiCostStatuses.value : null;
  return status === "estimated" ? "priced"
    : status === "price_missing" ? "no_price"
      : status === "local_no_api_bill" ? "local"
        : "partly_priced";
};

/** A price list without the model is why a row has no price, unless its provider is known to publish none. */
const missingPriceReasonsOf = (pricing: TokenUsagePricingSummary, status: UsagePriceStatus): MissingPriceReason[] => {
  const reasons = MISSING_PRICE_REASONS.filter((reason) => pricing.missingPriceDimensions.includes(reason));
  return reasons.length === 0 && status === "no_price" ? ["model_not_found"] : reasons;
};

const runtimeModelFigures = (usages: readonly RuntimeModelUsage[]): RuntimeModelFigures => {
  const { runtimeModelKey, identity } = usages[0]!;
  const pricing = usages.reduce(
    (summary, usage) => mergeTokenUsagePricingSummaries(summary, usage.pricingSummary), emptyTokenUsagePricingSummary(),
  );
  const status = priceStatusOf(pricing);
  const costs = Object.fromEntries(TOKEN_USAGE_COST_FIELDS.map((field) => [
    field, status === "local" ? null : sumCosts(usages.map(({ costTotals }) => costTotals[field])),
  ])) as TokenUsageCostTotals;
  return {
    runtime_model_key: runtimeModelKey,
    identity,
    ...tokenFigures(usages),
    ...costs,
    price_status: status,
    unpriced_tokens: sumUnpricedTokens(usages),
    missing_price_reasons: missingPriceReasonsOf(pricing, status),
    unit_prices: pricing.unitPrices,
  };
};

/** The one place where usage is added up: a run's rows, those of several runs, or the daily rows of a period. */
export const buildUsageFigures = (usages: readonly RuntimeModelUsage[]): UsageFigures => {
  const byRuntimeModel = new Map<string, RuntimeModelUsage[]>();
  for (const usage of [...usages].sort((left, right) => left.firstObservedAt.getTime() - right.firstObservedAt.getTime())) {
    const same = byRuntimeModel.get(usage.runtimeModelKey);
    if (same) same.push(usage);
    else byRuntimeModel.set(usage.runtimeModelKey, [usage]);
  }
  const rows = [...byRuntimeModel.values()].map(runtimeModelFigures);
  const costOf = (billing: RuntimeModelFigures["identity"]["billing"]): number | null =>
    sumCosts(rows.filter((row) => row.identity.billing === billing).map((row) => row.estimated_api_total_cost));
  return {
    ...tokenFigures(usages),
    billed_cost: costOf("per_token"),
    unbilled_api_price_cost: costOf("subscription"),
    other_cost: costOf("unknown"),
    unpriced_tokens: sumUnpricedTokens(usages),
    runtime_models: rows,
  };
};
