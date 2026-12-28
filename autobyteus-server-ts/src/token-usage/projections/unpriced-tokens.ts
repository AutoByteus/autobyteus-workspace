import type { TokenUsagePricingSummary, TokenUsageTokenTotals } from "../domain/token-usage-accounting-summary.js";

const atLeastZero = (value: bigint): bigint => (value > 0n ? value : 0n);

/** The tokens behind each missing part. Thinking is part of the output, and a missing price step leaves the rest priced. */
const tokensOfMissingPart = (tokens: TokenUsageTokenTotals): Readonly<Record<string, bigint>> => {
  const cacheWrites5m = tokens.cache_creation_5m_input_tokens;
  const cacheWrites1h = tokens.cache_creation_1h_input_tokens;
  const otherCacheWrites = atLeastZero(tokens.cache_creation_input_tokens - cacheWrites5m - cacheWrites1h);
  return {
    standard_input_price: tokens.standard_input_tokens,
    cache_read_input_price: tokens.cache_read_input_tokens,
    cache_creation_input_price: otherCacheWrites,
    cache_creation_5m_input_price: cacheWrites5m,
    cache_creation_1h_input_price: cacheWrites1h,
    output_price: tokens.accounting_output_tokens,
    // The input that is in no part. A runtime can report cache reads on top of its input.
    standard_input_tokens: atLeastZero(tokens.accounting_input_tokens - tokens.standard_input_tokens
      - tokens.cache_read_input_tokens - otherCacheWrites - cacheWrites5m - cacheWrites1h),
  };
};

/**
 * How many of these tokens have no price (data contract, § 3): of one call, or of calls that all lack the same prices, as
 * those of a daily row do. Null when they do not share one price status: then only the calls themselves could say it.
 */
export const unpricedTokensOf = (pricing: TokenUsagePricingSummary, tokens: TokenUsageTokenTotals): bigint | null => {
  const status = pricing.apiCostStatuses.status === "single" ? pricing.apiCostStatuses.value : null;
  if (status === "estimated" || status === "local_no_api_bill") return 0n;
  if (status === "price_missing") return tokens.accounting_input_tokens + tokens.accounting_output_tokens;
  if (status !== "partial_price_missing") return null;
  const missing = tokensOfMissingPart(tokens);
  return [...new Set(pricing.missingPriceDimensions)].reduce((sum, part) => sum + (missing[part] ?? 0n), 0n);
};
