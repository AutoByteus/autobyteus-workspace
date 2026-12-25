import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/** Made-up token usage as the release before autobyteus-687 stored it: one record per run with its usage in columns. */

/** The SQL migration of autobyteus-687: the released schema is every migration before it. */
export const RUNTIME_MODELS_SQL_MIGRATION = "20261223120000_token_usage_runtime_models";
const MIGRATIONS = path.resolve("prisma", "migrations");
export const sqlMigration = (name: string): string => fs.readFileSync(path.join(MIGRATIONS, name, "migration.sql"), "utf8");
export const releasedSchema = (database: DatabaseSync): void => {
  for (const name of fs.readdirSync(MIGRATIONS).filter((entry) => /^\d/.test(entry) && entry < RUNTIME_MODELS_SQL_MIGRATION).sort()) {
    database.exec(sqlMigration(name));
  }
};

type Distinct = { status: "unknown" } | { status: "single"; value: string } | { status: "mixed" };
export const one = (value: string): Distinct => ({ status: "single", value });
export const several: Distinct = { status: "mixed" };
export const none: Distinct = { status: "unknown" };

const price = (status: string, price_per_million: number | null = null) => ({ status, price_per_million });
export const releasedPricing = (status: Distinct, unitPrice = price("single", 2), missing: string[] = []) => ({
  currencies: one("USD"), apiCostStatuses: status, pricingPolicyKeys: none, selectedPricingTierIds: none,
  missingPriceDimensions: missing,
  unitPrices: Object.fromEntries(["standard_input", "cache_read_input", "cache_creation_input", "cache_creation_5m_input",
    "cache_creation_1h_input", "output", "reasoning_output"].map((field) => [field, unitPrice])),
});
export const releasedIdentity = (identity: Record<string, Distinct> = {}) => ({
  runtimeKinds: one("autobyteus"), modelProviders: one("OPENAI"), providerNames: one("OpenAI"),
  modelIdentifiers: one("gpt-5.5"), modelValues: one("gpt-5.5"), rootTeamRunIds: none, ...identity,
});

export const FIRST_USE = Date.UTC(2026, 9, 1, 10);
/** A priced record of one model; every figure is a number of its own, so a wrong column shows. */
export const releasedRecord = (runId: string, columns: Record<string, string | number | null> = {}) => ({
  run_id: runId, revision: 7, persisted_at: FIRST_USE, first_observed_at: FIRST_USE, latest_observed_at: FIRST_USE + 60_000,
  latest_observation_generation: 1, latest_observation_ordinal: 7, usage_report_count: 6,
  accounting_input_tokens: 1_000, accounting_output_tokens: 90, accounting_total_tokens: 1_090,
  standard_input_tokens: 300, cache_miss_input_tokens: 300, cache_read_input_tokens: 600, cache_creation_input_tokens: 100,
  cache_creation_5m_input_tokens: 60, cache_creation_1h_input_tokens: 40, reasoning_output_tokens: 20,
  billable_input_tokens: 1_000, billable_output_tokens: 90,
  estimated_api_input_cost: 0.31, estimated_api_standard_input_cost: 0.1, estimated_api_cache_read_input_cost: 0.2,
  estimated_api_cache_creation_input_cost: 0.01, estimated_api_cache_creation_5m_input_cost: 0.006,
  estimated_api_cache_creation_1h_input_cost: 0.004, estimated_api_output_cost: 0.7,
  estimated_api_reasoning_output_cost: 0.15, estimated_api_total_cost: 1.01,
  cache_state: "positive", currency: "USD", api_cost_status: "estimated",
  pricing_summary_json: JSON.stringify(releasedPricing(one("estimated"))), quality_flags_json: "[]",
  latest_runtime_kind: "autobyteus", latest_model_provider: "OPENAI", latest_model_identifier: "gpt-5.5",
  identity_summary_json: JSON.stringify(releasedIdentity()), latest_prompt_tokens: 500,
  snapshot_series_state_json: "[]", recent_idempotency_digests_json: "[]", ...columns,
});
const COST_COLUMNS = ["input", "standard_input", "cache_read_input", "cache_creation_input", "cache_creation_5m_input",
  "cache_creation_1h_input", "output", "reasoning_output", "total"].map((name) => `estimated_api_${name}_cost`);
export const noCosts = (): Record<string, null> => Object.fromEntries(COST_COLUMNS.map((name) => [name, null]));

export const insertInto = (database: DatabaseSync, table: string, row: Record<string, string | number | null>): void => {
  const names = Object.keys(row);
  database.prepare(`INSERT INTO "${table}" (${names.map((name) => `"${name}"`).join(", ")}) VALUES (${names.map(() => "?").join(", ")})`)
    .run(...Object.values(row));
};
export const insertReleasedRecord = (database: DatabaseSync, runId: string, columns: Record<string, string | number | null> = {}): void =>
  insertInto(database, "token_usage_run_records", releasedRecord(runId, columns));

export const insertReleasedDailyRow = (database: DatabaseSync, facetKey: string, apiCostStatus: Distinct): void =>
  insertInto(database, "token_usage_analytics_daily_facets", {
    bucket_start: Date.UTC(2026, 9, 1), facet_key: facetKey, identity_key: facetKey, provider_key: "p", model_key: "m",
    runtime_kind: "autobyteus", cache_state: "positive", pricing_summary_json: JSON.stringify(releasedPricing(apiCostStatus)),
    accounting_input_tokens: 10, latest_observed_at: FIRST_USE,
  });
