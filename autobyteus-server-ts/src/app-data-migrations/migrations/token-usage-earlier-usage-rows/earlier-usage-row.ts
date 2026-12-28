import { createHash } from "node:crypto";
import type { TokenUsagePricingSummary } from "../../frozen/server/token-usage/domain/token-usage-accounting-summary.js";
import { distinctValueFrom, distinctValueOrNull } from "../../frozen/server/token-usage/domain/token-usage-distinct-value-summary.js";
import type { TokenUsageIdentitySummary } from "../../frozen/server/token-usage/domain/token-usage-run-record.js";
import { emptyTokenUsagePricingSummary } from "../../frozen/server/token-usage/projections/token-usage-pricing-summary.js";
import {
  decodeTokenUsageIdentitySummary,
  decodeTokenUsagePricingSummary,
} from "../../frozen/server/token-usage/repositories/sql/token-usage-run-summary-codec.js";

/** What of a run's old record decides its earlier-usage row; its figures are copied in SQL. */
export type EarlierUsageRecord = Readonly<{
  run_id: string;
  first_observed_at: Date;
  latest_observed_at: Date;
  cache_state: string;
  currency: string | null;
  api_cost_status: string;
  pricing_summary_json: string;
  identity_summary_json: string;
}>;

/** The names that a row has as it is written: a copy of the runtime model identity as of this migration. */
type RuntimeModel = Readonly<{
  runtime_kind: string | null;
  model_provider: string | null;
  provider_name: string | null;
  model_identifier: string | null;
  model_value: string | null;
}>;

export type EarlierUsageRow = RuntimeModel & Readonly<{
  runtime_model_key: string;
  billing: "local" | "unknown";
  cache_state: string;
  pricing_summary_json: string;
}>;

const UNNAMED: RuntimeModel =
  { runtime_kind: null, model_provider: null, provider_name: null, model_identifier: null, model_value: null };

const part = (value: string | null): string => {
  const text = value?.trim() || null;
  return text === null ? "N;" : `S${Buffer.byteLength(text, "utf8")}:${text};`;
};
/** A copy of `runtimeModelKey` as of this migration (the seven parts of a row's identity; no key is known here). */
const runtimeModelKey = (model: RuntimeModel, billing: string): string => {
  const parts = [model.runtime_kind, model.model_provider, model.provider_name, model.model_identifier,
    model.model_value, billing, null].map(part).join("");
  return `v1:${createHash("sha256").update(`token-usage-runtime-model:v1;${parts}`).digest("hex")}`;
};

/** The one name of a Claude model, without its date and its `[1m]` mark: a copy of `claudeModelId` as of this migration. */
const modelName = (runtimeKind: string | null, name: string | null): string | null =>
  name !== null && runtimeKind === "claude_agent_sdk" ? name.replace(/\[1m\]$/, "").replace(/-\d{8}$/, "") : name;

/**
 * The runtime, provider and model of all the run's usage; null when it had several of one of them, for the record does
 * not say which used what. It keeps only that there were several, so two names of one model also count as several.
 */
const soleRuntimeModel = (identity: TokenUsageIdentitySummary): RuntimeModel | null => {
  const { runtimeKinds, modelProviders, providerNames, modelIdentifiers, modelValues } = identity;
  const model = modelIdentifiers.status === "unknown" ? modelValues : modelIdentifiers;
  if ([runtimeKinds, modelProviders, model].some(({ status }) => status === "mixed")) return null;
  const runtimeKind = distinctValueOrNull(runtimeKinds);
  return {
    runtime_kind: runtimeKind,
    model_provider: distinctValueOrNull(modelProviders),
    provider_name: distinctValueOrNull(providerNames),
    model_identifier: modelName(runtimeKind, distinctValueOrNull(modelIdentifiers)),
    model_value: modelName(runtimeKind, distinctValueOrNull(modelValues)),
  };
};

const decoded = <T>(json: string, decode: (json: string) => T): T | null => {
  try { return decode(json); } catch { return null; }
};

const pricingFromColumns = (record: EarlierUsageRecord): TokenUsagePricingSummary => ({
  ...emptyTokenUsagePricingSummary(),
  currencies: distinctValueFrom(record.currency),
  apiCostStatuses: record.api_cost_status === "mixed" ? { status: "mixed" } : distinctValueFrom(record.api_cost_status),
});

/** The one row for a run's usage from before the update, and which stored part of its record could not be read. */
export const earlierUsageRowOf = (record: EarlierUsageRecord): Readonly<{ row: EarlierUsageRow; unreadable: string[] }> => {
  const identity = decoded(record.identity_summary_json, decodeTokenUsageIdentitySummary);
  const pricing = decoded(record.pricing_summary_json, decodeTokenUsagePricingSummary);
  const runtimeModel = identity && soleRuntimeModel(identity);
  const billing = record.api_cost_status === "local_no_api_bill" ? "local" : "unknown";
  return {
    row: {
      ...(runtimeModel ?? UNNAMED),
      runtime_model_key: runtimeModelKey(runtimeModel ?? UNNAMED, billing),
      billing,
      // Of several runtimes the record says that one reported cache use, not whether another reported nothing.
      cache_state: !runtimeModel && ["positive", "zero_reported"].includes(record.cache_state) ? "unknown" : record.cache_state,
      pricing_summary_json: JSON.stringify(pricing ?? pricingFromColumns(record)),
    },
    unreadable: [...(identity ? [] : ["names"]), ...(pricing ? [] : ["unit prices"])],
  };
};

const DAY_MS = 86_400_000;
/** Every UTC day from the run's first to its latest use, as milliseconds: the record does not say which of them had usage. */
export const daysOfUse = (record: Pick<EarlierUsageRecord, "first_observed_at" | "latest_observed_at">): number[] => {
  const first = Math.floor(record.first_observed_at.getTime() / DAY_MS);
  const last = Math.max(first, Math.floor(record.latest_observed_at.getTime() / DAY_MS));
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * DAY_MS);
};
