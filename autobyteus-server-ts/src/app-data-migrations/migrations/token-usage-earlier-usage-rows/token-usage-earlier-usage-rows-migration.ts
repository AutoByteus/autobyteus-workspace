import { Prisma, type PrismaClient } from "@prisma/client";
import { rootPrismaClient } from "repository_prisma";
import type {
  AppDataMigrationDefinition,
  AppDataMigrationExecutionResult,
  AppDataMigrationItemDetail,
} from "../../domain/app-data-migration-types.js";
import {
  MAX_TOKEN_USAGE_MIGRATION_EXAMPLE_DETAILS,
  TOKEN_USAGE_SOURCE_SHAPING_BATCH_SIZE,
} from "../../frozen/token-usage-source-shaping-constants.js";
import { daysOfUse, earlierUsageRowOf, type EarlierUsageRecord } from "./earlier-usage-row.js";

const TOKEN_USAGE_RUN_RECORDS_V1_MIGRATION_ID = "20260819_token_usage_run_records_v1";
const DAY_INSERT_SIZE = 250;

/** The record's figures that a row has, as columns of both tables. */
const TOKEN_COLUMNS = [
  "accounting_input_tokens", "standard_input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens",
  "cache_creation_5m_input_tokens", "cache_creation_1h_input_tokens", "accounting_output_tokens", "reasoning_output_tokens",
];
const FIGURE_COLUMNS = [
  "first_observed_at", ...TOKEN_COLUMNS,
  "estimated_api_input_cost", "estimated_api_standard_input_cost", "estimated_api_cache_read_input_cost",
  "estimated_api_cache_creation_input_cost", "estimated_api_cache_creation_5m_input_cost",
  "estimated_api_cache_creation_1h_input_cost", "estimated_api_output_cost", "estimated_api_reasoning_output_cost",
  "estimated_api_total_cost",
];
const columns = (names: readonly string[], prefix = ""): Prisma.Sql =>
  Prisma.raw(names.map((name) => `${prefix}"${name}"`).join(", "));
/** The tokens without a price. A record that had a price only in part says that, not how many: empty. */
const UNPRICED_TOKENS = Prisma.raw(`CASE "api_cost_status"
  WHEN 'price_missing' THEN "accounting_input_tokens" + "accounting_output_tokens"
  WHEN 'estimated' THEN 0 WHEN 'local_no_api_bill' THEN 0 END`);
/** Tokens or a cost: a record that holds only a context reading has neither. */
const HAS_USAGE = Prisma.raw(`(${TOKEN_COLUMNS.map((name) => `record."${name}" > 0`).join(" OR ")}
  OR record."accounting_total_tokens" > 0 OR record."estimated_api_total_cost" > 0)`);

type Outcome = Readonly<{ scannedCount: number; migratedCount: number; unreadable: AppDataMigrationItemDetail[] }>;

/**
 * autobyteus-687 (data contract M-1): each run record with usage from before the update gets one row that holds all of
 * it, and the UTC days it was used on. It only adds; the record keeps its figures, so an older build still reads them.
 *
 * Its prerequisite is the only other writer of these records. Of the earlier migrations, the two token usage backfills
 * write the old ledger that the prerequisite reads, `agent_org_flat_team_families_v1` changes only a record's root Team,
 * and no other touches token usage. Records that already have a row are left out, so a repeated run changes nothing.
 */
export class TokenUsageEarlierUsageRowsMigration implements AppDataMigrationDefinition {
  readonly id = "20261223_token_usage_earlier_usage_rows";
  readonly displayName = "Token usage per runtime and model";
  readonly description = "Shows usage from before the update as one row of its run, with its figures unchanged.";
  readonly requiredOnStartup = true;
  readonly executionPolicy = "STARTUP_ONLY" as const;
  readonly prerequisiteMigrationIds = [TOKEN_USAGE_RUN_RECORDS_V1_MIGRATION_ID] as const;
  readonly holdsBackCapabilities = ["token_usage_history"] as const;

  constructor(private readonly prisma: PrismaClient = rootPrismaClient) {}

  async execute(): Promise<AppDataMigrationExecutionResult> {
    try {
      const { scannedCount, migratedCount, unreadable } = await this.prisma.$transaction(
        (transaction) => this.addRows(transaction), { maxWait: 30_000, timeout: 30 * 60 * 1000 },
      );
      return {
        status: unreadable.length > 0 ? "SUCCEEDED_WITH_WARNINGS" : "SUCCEEDED",
        summary: {
          scannedCount, migratedCount, skippedCount: scannedCount - migratedCount, failedCount: 0,
          details: [
            { itemId: "token-usage-earlier-usage-rows:summary", status: "MIGRATED",
              message: `${migratedCount} of ${scannedCount} run records had earlier usage without a row.` },
            ...unreadable.slice(0, MAX_TOKEN_USAGE_MIGRATION_EXAMPLE_DETAILS),
          ],
        },
        errorMessage: unreadable.length > 0 ? `${unreadable.length} run records have a part that could not be read; their figures are complete.` : null,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        status: "FAILED",
        summary: { scannedCount: 0, migratedCount: 0, skippedCount: 0, failedCount: 1,
          details: [{ itemId: "token-usage-earlier-usage-rows:failure", status: "FAILED", message }] },
        errorMessage: message,
      };
    }
  }

  private async addRows(transaction: Prisma.TransactionClient): Promise<Outcome> {
    const count = async (query: Prisma.Sql): Promise<number> =>
      Number((await transaction.$queryRaw<{ value: bigint | number | null }[]>(query))[0]?.value ?? 0);
    const scannedCount = await count(Prisma.sql`SELECT COUNT(*) AS "value" FROM "token_usage_run_records"`);
    const lastExistingId = await count(Prisma.sql`SELECT MAX("id") AS "value" FROM "token_usage_run_runtime_models"`);
    const unreadable: AppDataMigrationItemDetail[] = [];
    let migratedCount = 0;
    for (let records = await this.nextRecords(transaction); records.length > 0; records = await this.nextRecords(transaction)) {
      for (const record of records) {
        const parts = await this.addRow(transaction, record);
        if (parts.length > 0) unreadable.push({ itemId: record.run_id, status: "MIGRATED", message: `Could not read its ${parts.join(" and ")}.` });
      }
      migratedCount += records.length;
    }
    const equal = await count(Prisma.sql`SELECT COUNT(*) AS "value" FROM "token_usage_run_runtime_models" row
      JOIN "token_usage_run_records" record ON record."run_id" = row."run_id"
      WHERE row."id" > ${lastExistingId} AND row."model_call_count" = record."usage_report_count"
        AND ${Prisma.raw(FIGURE_COLUMNS.map((name) => `row."${name}" IS record."${name}"`).join(" AND "))}`);
    if (equal !== migratedCount) throw new Error(`Earlier token usage does not match its run records: ${equal} of ${migratedCount} are equal.`);
    // Without a coverage record at the schema step, this start is the first that records how usage is paid.
    if (migratedCount > 0) await transaction.$executeRaw`UPDATE "token_usage_analytics_coverage"
      SET "billing_recorded_from" = "coverage_start" WHERE "billing_recorded_from" IS NULL`;
    return { scannedCount, migratedCount, unreadable };
  }

  /** Raw SQL, as everything here: the old columns may leave the Prisma schema before this migration does. */
  private nextRecords(transaction: Prisma.TransactionClient): Promise<EarlierUsageRecord[]> {
    return transaction.$queryRaw<EarlierUsageRecord[]>`
      SELECT "run_id", "first_observed_at", "latest_observed_at", "cache_state", "currency", "api_cost_status",
        "pricing_summary_json", "identity_summary_json"
      FROM "token_usage_run_records" record
      WHERE ${HAS_USAGE} AND NOT EXISTS (
        SELECT 1 FROM "token_usage_run_runtime_models" row WHERE row."run_id" = record."run_id")
      ORDER BY "run_id" LIMIT ${TOKEN_USAGE_SOURCE_SHAPING_BATCH_SIZE}`;
  }

  private async addRow(transaction: Prisma.TransactionClient, record: EarlierUsageRecord): Promise<string[]> {
    const { row, unreadable } = earlierUsageRowOf(record);
    const names = Object.keys(row) as (keyof typeof row)[];
    await transaction.$executeRaw`INSERT INTO "token_usage_run_runtime_models"
      ("run_id", ${columns(names)}, "model_call_count", "unpriced_tokens", ${columns(FIGURE_COLUMNS)})
      SELECT "run_id", ${Prisma.join(names.map((name) => row[name]))}, "usage_report_count", ${UNPRICED_TOKENS}, ${columns(FIGURE_COLUMNS)}
      FROM "token_usage_run_records" WHERE "run_id" = ${record.run_id}`;
    const days = daysOfUse(record);
    for (let index = 0; index < days.length; index += DAY_INSERT_SIZE) {
      await transaction.$executeRaw`INSERT INTO "token_usage_run_days" ("run_id", "day") VALUES
        ${Prisma.join(days.slice(index, index + DAY_INSERT_SIZE).map((day) => Prisma.sql`(${record.run_id}, ${BigInt(day)})`))}
        ON CONFLICT DO NOTHING`;
    }
    return unreadable;
  }
}
