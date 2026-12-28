import { unknownDistinctValue } from "../domain/token-usage-distinct-value-summary.js";
import type { TokenUsagePricingSummary } from "../domain/token-usage-accounting-summary.js";
import type { TokenUsageUnitPriceSummary } from "../domain/token-usage-unit-price-summary.js";

const emptyUnitPrice = (): TokenUsageUnitPriceSummary => ({
  status: "not_applicable",
  price_per_million: null,
});

export const emptyTokenUsagePricingSummary = (): TokenUsagePricingSummary => ({
  currencies: unknownDistinctValue(),
  apiCostStatuses: unknownDistinctValue(),
  pricingPolicyKeys: unknownDistinctValue(),
  selectedPricingTierIds: unknownDistinctValue(),
  missingPriceDimensions: [],
  unitPrices: {
    standard_input: emptyUnitPrice(),
    cache_read_input: emptyUnitPrice(),
    cache_creation_input: emptyUnitPrice(),
    cache_creation_5m_input: emptyUnitPrice(),
    cache_creation_1h_input: emptyUnitPrice(),
    output: emptyUnitPrice(),
    reasoning_output: emptyUnitPrice(),
  },
});
