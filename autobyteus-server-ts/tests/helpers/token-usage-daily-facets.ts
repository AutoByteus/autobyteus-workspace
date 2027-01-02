import type { TokenUsageUpdatedPayload } from "../../src/agent-execution/domain/agent-run-token-usage.js";
import type { TokenUsageAnalyticsDailyFacet, TokenUsageAnalyticsFacetIncrement } from "../../src/token-usage/domain/token-usage-analytics.js";
import { TOKEN_USAGE_COST_FIELDS, TOKEN_USAGE_TOKEN_FIELDS } from "../../src/token-usage/domain/token-usage-accounting-summary.js";
import { projectTokenUsageAnalyticsContribution } from "../../src/token-usage/projections/token-usage-analytics-contribution.js";
import { fromTokenUsageAnalyticsFacetRow } from "../../src/token-usage/repositories/sql/token-usage-analytics-record-codec.js";

const addCosts = (left: number | null, right: number | null): number | null => (left === null && right === null ? null : (left ?? 0) + (right ?? 0));
const added = (stored: TokenUsageAnalyticsFacetIncrement, call: TokenUsageAnalyticsFacetIncrement): TokenUsageAnalyticsFacetIncrement => ({
  ...stored,
  modelCallCount: stored.modelCallCount + call.modelCallCount,
  tokenTotals: Object.fromEntries(TOKEN_USAGE_TOKEN_FIELDS.map((field) => [field, stored.tokenTotals[field] + call.tokenTotals[field]])) as typeof stored.tokenTotals,
  costTotals: Object.fromEntries(TOKEN_USAGE_COST_FIELDS.map((field) => [field, addCosts(stored.costTotals[field], call.costTotals[field])])) as typeof stored.costTotals,
});

/** The daily rows of these calls as the statistics read them: put together as the table does and decoded by the real codec. */
export const dailyFacetsOf = (...calls: readonly TokenUsageUpdatedPayload[]): TokenUsageAnalyticsDailyFacet[] => {
  const stored = new Map<string, TokenUsageAnalyticsFacetIncrement>();
  for (const call of calls.map(projectTokenUsageAnalyticsContribution)) {
    const key = `${call.bucketStart.toISOString()} ${call.facetKey}`;
    const current = stored.get(key);
    stored.set(key, current ? added(current, call) : call);
  }
  return [...stored.values()].map(({ identity, ...facet }) => fromTokenUsageAnalyticsFacetRow({
    bucket_start: facet.bucketStart, facet_key: facet.facetKey, provider_key: facet.providerKey, model_key: facet.modelKey,
    runtime_kind: identity.runtimeKind ?? "", model_provider: identity.modelProvider, provider_name: identity.providerName,
    model_identifier: identity.modelIdentifier, model_value: identity.modelValue, billing: identity.billing, provider_organization_id: identity.providerOrganizationId,
    cache_state: facet.cacheState, pricing_summary_json: JSON.stringify(facet.pricingSummary), usage_report_count: facet.modelCallCount,
    ...facet.tokenTotals, ...facet.costTotals,
  }));
};
