import type { DistinctValueSummary } from "./token-usage-distinct-value-summary.js";
import type { TokenUsageUnitPrices } from "./token-usage-unit-price-summary.js";

export const TOKEN_USAGE_UNIT_PRICE_FIELDS = [
  "standard_input",
  "cache_read_input",
  "cache_creation_input",
  "cache_creation_5m_input",
  "cache_creation_1h_input",
  "output",
  "reasoning_output",
] as const;

export interface TokenUsagePricingSummary {
  currencies: DistinctValueSummary<string>;
  apiCostStatuses: DistinctValueSummary<string>;
  pricingPolicyKeys: DistinctValueSummary<string>;
  selectedPricingTierIds: DistinctValueSummary<string>;
  missingPriceDimensions: string[];
  unitPrices: TokenUsageUnitPrices;
}
