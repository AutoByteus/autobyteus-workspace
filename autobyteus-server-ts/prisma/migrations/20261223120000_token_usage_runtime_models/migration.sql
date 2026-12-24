-- One row per run and runtime model (autobyteus-687, C-1). The app-data migration adds rows for earlier usage.
CREATE TABLE "token_usage_run_runtime_models" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "run_id" TEXT NOT NULL,
  "runtime_model_key" TEXT NOT NULL,
  "runtime_kind" TEXT,
  "model_provider" TEXT,
  "provider_name" TEXT,
  "model_identifier" TEXT,
  "model_value" TEXT,
  "billing" TEXT NOT NULL,
  "key_id" TEXT,
  "first_observed_at" DATETIME NOT NULL,
  "model_call_count" BIGINT NOT NULL DEFAULT 0,
  "accounting_input_tokens" BIGINT NOT NULL DEFAULT 0,
  "standard_input_tokens" BIGINT NOT NULL DEFAULT 0,
  "cache_read_input_tokens" BIGINT NOT NULL DEFAULT 0,
  "cache_creation_input_tokens" BIGINT NOT NULL DEFAULT 0,
  "cache_creation_5m_input_tokens" BIGINT NOT NULL DEFAULT 0,
  "cache_creation_1h_input_tokens" BIGINT NOT NULL DEFAULT 0,
  "accounting_output_tokens" BIGINT NOT NULL DEFAULT 0,
  "reasoning_output_tokens" BIGINT NOT NULL DEFAULT 0,
  "estimated_api_input_cost" REAL,
  "estimated_api_standard_input_cost" REAL,
  "estimated_api_cache_read_input_cost" REAL,
  "estimated_api_cache_creation_input_cost" REAL,
  "estimated_api_cache_creation_5m_input_cost" REAL,
  "estimated_api_cache_creation_1h_input_cost" REAL,
  "estimated_api_output_cost" REAL,
  "estimated_api_reasoning_output_cost" REAL,
  "estimated_api_total_cost" REAL,
  -- Empty: not known how many (earlier usage that had a price only in part).
  "unpriced_tokens" BIGINT,
  "cache_state" TEXT NOT NULL,
  "pricing_summary_json" TEXT NOT NULL
);
CREATE UNIQUE INDEX "token_usage_run_runtime_models_run_id_runtime_model_key_key"
  ON "token_usage_run_runtime_models"("run_id", "runtime_model_key");

-- The UTC days on which a run had usage (C-3a).
CREATE TABLE "token_usage_run_days" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "run_id" TEXT NOT NULL,
  "day" DATETIME NOT NULL
);
CREATE UNIQUE INDEX "token_usage_run_days_run_id_day_key" ON "token_usage_run_days"("run_id", "day");
CREATE INDEX "token_usage_run_days_day_idx" ON "token_usage_run_days"("day");

ALTER TABLE "token_usage_analytics_daily_facets" ADD COLUMN "billing" TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE "token_usage_analytics_daily_facets" ADD COLUMN "key_id" TEXT;
UPDATE "token_usage_analytics_daily_facets" SET "billing" = 'local'
WHERE json_valid("pricing_summary_json")
  AND json_extract("pricing_summary_json", '$.apiCostStatuses.status') = 'single'
  AND json_extract("pricing_summary_json", '$.apiCostStatuses.value') = 'local_no_api_bill';

-- Integer milliseconds, as Prisma stores a DateTime.
ALTER TABLE "token_usage_analytics_coverage" ADD COLUMN "billing_recorded_from" DATETIME;
UPDATE "token_usage_analytics_coverage"
SET "billing_recorded_from" = CAST(strftime('%s', 'now') AS INTEGER) * 1000;
