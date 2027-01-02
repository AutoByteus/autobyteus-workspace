import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { emptyTokenUsagePricingSummary } from "../../../../src/token-usage/projections/token-usage-pricing-summary.js";

const MIGRATION = "20261223120000_token_usage_runtime_models";
const migrationsDir = path.resolve("prisma", "migrations");

const upgraded = async (input: { withCoverage: boolean }): Promise<{ root: string; databasePath: string; before: number; after: number }> => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "token-usage-runtime-models-"));
  const databasePath = path.join(root, "released.sqlite");
  const database = new DatabaseSync(databasePath);
  const apply = async (name: string) => database.exec(await fs.readFile(path.join(migrationsDir, name, "migration.sql"), "utf8"));
  try {
    const released = (await fs.readdir(migrationsDir, { withFileTypes: true })).filter((entry) => entry.isDirectory() && entry.name < MIGRATION);
    for (const { name } of released.sort((left, right) => left.name.localeCompare(right.name))) await apply(name);
    const facet = (key: string, status: object) => database.prepare(`INSERT INTO "token_usage_analytics_daily_facets" (
      "bucket_start", "facet_key", "identity_key", "provider_key", "model_key", "runtime_kind", "cache_state", "pricing_summary_json",
      "accounting_input_tokens", "latest_observed_at") VALUES (?, ?, 'i', 'p', 'm', 'autobyteus', 'unknown', ?, 10, ?)`)
      .run(Date.UTC(2026, 10, 1), key, JSON.stringify({ ...emptyTokenUsagePricingSummary(), apiCostStatuses: status }), Date.UTC(2026, 10, 1, 5));
    facet("local", { status: "single", value: "local_no_api_bill" });
    facet("priced", { status: "single", value: "estimated" });
    facet("mixed", { status: "mixed" });
    if (input.withCoverage) {
      database.prepare(`INSERT INTO "token_usage_analytics_coverage" ("id", "coverage_start") VALUES (1, ?)`).run(Date.UTC(2026, 7, 22));
    }
    const before = Date.now();
    await apply(MIGRATION);
    await apply("20270102120000_provider_organization_usage");
    return { root, databasePath, before, after: Date.now() };
  } finally {
    database.close();
  }
};

const reading = async <T>(databasePath: string, read: (client: PrismaClient) => Promise<T>): Promise<T> => {
  const client = new PrismaClient({ datasources: { db: { url: `file:${databasePath}` } } });
  try { return await read(client); } finally { await client.$disconnect(); }
};

describe("the SQL step for usage per runtime model (M-1, shape 11)", () => {
  it("marks local days as local, the rest unknown, and dates from when billing is recorded", async () => {
    const { root, databasePath, before, after } = await upgraded({ withCoverage: true });
    try {
      await reading(databasePath, async (client) => {
        const facets = await client.tokenUsageAnalyticsDailyFacet.findMany({ orderBy: { facetKey: "asc" } });
        expect(facets.map(({ facetKey, billing, providerOrganizationId, accountingInputTokens }) => [facetKey, billing, providerOrganizationId, accountingInputTokens]))
          .toEqual([["local", "local", null, 10n], ["mixed", "unknown", null, 10n], ["priced", "unknown", null, 10n]]);
        const coverage = await client.tokenUsageAnalyticsCoverage.findUniqueOrThrow({ where: { id: 1 } });
        expect(coverage.coverageStart).toEqual(new Date(Date.UTC(2026, 7, 22)));
        expect(coverage.billingRecordedFrom!.getTime()).toBeGreaterThanOrEqual(before - 1_000);
        expect(coverage.billingRecordedFrom!.getTime()).toBeLessThanOrEqual(after);
        expect(await client.tokenUsageRunRuntimeModel.count()).toBe(0);
      });
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  it("creates no coverage record where there is none", async () => {
    const { root, databasePath } = await upgraded({ withCoverage: false });
    try {
      expect(await reading(databasePath, (client) => client.tokenUsageAnalyticsCoverage.count())).toBe(0);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});
