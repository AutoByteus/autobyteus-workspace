-- Keep the released columns unchanged as the backup. Existing payer IDs keep their values.
BEGIN TRANSACTION;
ALTER TABLE "token_usage_analytics_daily_facets" ADD COLUMN "provider_organization_id" TEXT;
UPDATE "token_usage_analytics_daily_facets" SET "provider_organization_id" = "key_id" WHERE "key_id" IS NOT NULL;
ALTER TABLE "token_usage_run_runtime_models" ADD COLUMN "provider_organization_id" TEXT;
UPDATE "token_usage_run_runtime_models" SET "provider_organization_id" = "key_id" WHERE "key_id" IS NOT NULL;
COMMIT;
