import { isBilling, runtimeModelKey, type RuntimeModelIdentity } from "../../domain/runtime-model.js";
import { isCacheState } from "../../domain/token-usage-component-basis.js";
import {
  TOKEN_USAGE_COST_FIELDS,
  TOKEN_USAGE_TOKEN_FIELDS,
  type TokenUsageCostTotals,
  type TokenUsageTokenTotals,
} from "../../domain/token-usage-accounting-summary.js";
import type { TokenUsageAnalyticsDailyFacet } from "../../domain/token-usage-analytics.js";
import { unpricedTokensOf } from "../../projections/unpriced-tokens.js";
import { decodeTokenUsagePricingSummary } from "./token-usage-run-summary-codec.js";

export type TokenUsageAnalyticsFacetRow = Record<string, unknown> & {
  bucket_start: Date | string;
  facet_key: string;
  provider_key: string;
  model_key: string;
  runtime_kind: string;
  model_provider: string | null;
  provider_name: string | null;
  model_identifier: string | null;
  model_value: string | null;
  billing: string;
  provider_organization_id: string | null;
  cache_state: string;
  pricing_summary_json: string;
  usage_report_count: bigint | number;
};

const date = (value: Date | string, field: string): Date => {
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) throw new Error(`TOKEN_USAGE_ANALYTICS_INVALID_DATE:${field}`);
  return parsed;
};
const bigint = (value: unknown, field: string): bigint => {
  if (typeof value === "bigint") return value;
  if (typeof value === "number" && Number.isSafeInteger(value)) return BigInt(value);
  if (typeof value === "string" && /^\d+$/.test(value)) return BigInt(value);
  throw new Error(`TOKEN_USAGE_ANALYTICS_INVALID_BIGINT:${field}`);
};
const nullableCost = (value: unknown, field: string): number | null => {
  if (value === null || value === undefined) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`TOKEN_USAGE_ANALYTICS_INVALID_COST:${field}`);
  return value;
};

export const fromTokenUsageAnalyticsFacetRow = (row: TokenUsageAnalyticsFacetRow): TokenUsageAnalyticsDailyFacet => {
  if (!isCacheState(row.cache_state)) throw new Error("TOKEN_USAGE_ANALYTICS_INVALID_CACHE_STATE");
  const bucketStart = date(row.bucket_start, "bucket_start");
  const identity: RuntimeModelIdentity = {
    runtimeKind: row.runtime_kind,
    modelProvider: row.model_provider,
    providerName: row.provider_name,
    modelIdentifier: row.model_identifier,
    modelValue: row.model_value,
    billing: isBilling(row.billing) ? row.billing : "unknown",
    providerOrganizationId: row.provider_organization_id,
  };
  const tokenTotals = Object.fromEntries(
    TOKEN_USAGE_TOKEN_FIELDS.map((field) => [field, bigint(row[field], field)]),
  ) as TokenUsageTokenTotals;
  const pricingSummary = decodeTokenUsagePricingSummary(row.pricing_summary_json);
  return {
    bucketStart,
    facetKey: row.facet_key,
    providerKey: row.provider_key,
    modelKey: row.model_key,
    // Computed, not `identity_key`: a day before billing was recorded has a key of another shape there.
    runtimeModelKey: runtimeModelKey(identity),
    identity,
    firstObservedAt: bucketStart,
    modelCallCount: bigint(row.usage_report_count, "usage_report_count"),
    tokenTotals,
    costTotals: Object.fromEntries(TOKEN_USAGE_COST_FIELDS.map((field) => [field, nullableCost(row[field], field)])) as TokenUsageCostTotals,
    cacheState: row.cache_state,
    // Its identity contains its price status and what has no price, so all its calls lack the same prices.
    unpricedTokens: unpricedTokensOf(pricingSummary, tokenTotals),
    pricingSummary,
  };
};
