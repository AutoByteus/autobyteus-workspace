import { describe, expect, it } from "vitest";
import {
  mergeTokenUsagePricingSummaries,
  pricingSummaryFromPayload,
} from "../../../../src/token-usage/projections/token-usage-pricing-summary.js";
import { buildCurrentTokenUsagePayload } from "../../../helpers/token-usage-run-record-fixtures.js";

const priced = (inputPrice: number) => pricingSummaryFromPayload(buildCurrentTokenUsagePayload({
  inputPricePerMillion: inputPrice, outputPricePerMillion: 30, inputCost: inputPrice / 1e5, outputCost: 0.00015, totalCost: inputPrice / 1e5 + 0.00015,
}));
const withoutPrice = (...missing: string[]) => pricingSummaryFromPayload({
  ...buildCurrentTokenUsagePayload({ totalCost: null }), missing_price_dimensions: missing });

describe("token usage pricing summary", () => {
  it("keeps a unit price that every call had and says when it varied", () => {
    const same = mergeTokenUsagePricingSummaries(priced(5), priced(5));
    expect(same.unitPrices.standard_input).toEqual({ status: "single", price_per_million: 5 });
    expect(same.apiCostStatuses).toEqual({ status: "single", value: "estimated" });

    const varied = mergeTokenUsagePricingSummaries(priced(5), priced(6));
    expect(varied.unitPrices.standard_input).toEqual({ status: "mixed", price_per_million: null });
    expect(varied.unitPrices.output).toEqual({ status: "single", price_per_million: 30 });
    expect(varied.unitPrices.cache_read_input).toEqual({ status: "not_applicable", price_per_million: null });
  });

  it("keeps the price that is known beside calls without one, and what was missing, once each", () => {
    const merged = mergeTokenUsagePricingSummaries(
      mergeTokenUsagePricingSummaries(priced(5), withoutPrice("output", "input")), withoutPrice("input"));
    expect(merged.apiCostStatuses).toEqual({ status: "mixed" });
    expect(merged.unitPrices.standard_input).toEqual({ status: "partial_missing", price_per_million: 5 });
    expect(merged.missingPriceDimensions).toEqual(["input", "output"]);
  });
});
