import type { TokenUsageUpdatedPayload } from "../../agent-execution/domain/agent-run-token-usage.js";
import {
  distinctValueFrom,
  mergeDistinctValue,
  unknownDistinctValue,
} from "../domain/token-usage-distinct-value-summary.js";
import type { TokenUsagePricingSummary } from "../domain/token-usage-accounting-summary.js";
import type {
  TokenUsageUnitPrices,
  TokenUsageUnitPriceSummary,
} from "../domain/token-usage-unit-price-summary.js";
import { buildTokenUsageUnitPrices } from "./token-usage-unit-price-summary.js";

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

const mergeUnitPrice = (
  left: TokenUsageUnitPriceSummary,
  right: TokenUsageUnitPriceSummary,
): TokenUsageUnitPriceSummary => {
  if (left.status === "not_applicable") return right;
  if (right.status === "not_applicable") return left;
  const mixed: TokenUsageUnitPriceSummary = { status: "mixed", price_per_million: null };
  if (left.status === "mixed" || right.status === "mixed") return mixed;
  const isLocal = ({ status }: TokenUsageUnitPriceSummary): boolean => status === "local_no_api_bill";
  if (isLocal(left) || isLocal(right)) return isLocal(left) && isLocal(right) ? left : mixed;
  const prices = [left, right].flatMap(({ price_per_million: price }) => price ?? []);
  if (prices.length === 0) return left;
  if (prices.length === 2 && Math.abs(prices[0]! - prices[1]!) > 1e-9) return mixed;
  // The one known price, whichever calls had none.
  const status = left.status === "single" && right.status === "single" ? "single" : "partial_missing";
  return { status, price_per_million: prices[0]! };
};

export const mergeTokenUsagePricingSummaries = (
  left: TokenUsagePricingSummary,
  right: TokenUsagePricingSummary,
): TokenUsagePricingSummary => ({
  currencies: mergeDistinctValue(left.currencies, right.currencies),
  apiCostStatuses: mergeDistinctValue(left.apiCostStatuses, right.apiCostStatuses),
  pricingPolicyKeys: mergeDistinctValue(left.pricingPolicyKeys, right.pricingPolicyKeys),
  selectedPricingTierIds: mergeDistinctValue(left.selectedPricingTierIds, right.selectedPricingTierIds),
  missingPriceDimensions: [...new Set([
    ...left.missingPriceDimensions,
    ...right.missingPriceDimensions,
  ])].sort(),
  unitPrices: Object.fromEntries(Object.keys(left.unitPrices).map((field) => [
    field,
    mergeUnitPrice(
      left.unitPrices[field as keyof TokenUsageUnitPrices],
      right.unitPrices[field as keyof TokenUsageUnitPrices],
    ),
  ])) as unknown as TokenUsageUnitPrices,
});

export const pricingSummaryFromPayload = (
  payload: TokenUsageUpdatedPayload,
): TokenUsagePricingSummary => ({
  currencies: distinctValueFrom(payload.currency),
  apiCostStatuses: distinctValueFrom(payload.api_cost_status),
  pricingPolicyKeys: distinctValueFrom(payload.pricing_policy_key),
  selectedPricingTierIds: distinctValueFrom(payload.selected_pricing_tier_id),
  missingPriceDimensions: [...new Set(payload.missing_price_dimensions)].sort(),
  unitPrices: buildTokenUsageUnitPrices([payload]),
});
