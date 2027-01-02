import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { PrismaClient } from "@prisma/client";
import { afterEach, describe, expect, it } from "vitest";
import { TokenUsageEarlierUsageRowsMigration } from "../../../src/app-data-migrations/migrations/token-usage-earlier-usage-rows/token-usage-earlier-usage-rows-migration.js";
import { runtimeModelKey } from "../../../src/token-usage/domain/runtime-model.js";
import { buildUsageFigures } from "../../../src/token-usage/projections/usage-figures.js";
import { SqlTokenUsageAnalyticsRepository } from "../../../src/token-usage/repositories/sql/token-usage-analytics-repository.js";
import { SqlTokenUsageRunRepository } from "../../../src/token-usage/repositories/sql/token-usage-run-repository.js";
import {
  FIRST_USE, insertInto, insertReleasedDailyRow, insertReleasedRecord, noCosts, none, one, releasedIdentity, releasedPricing,
  releasedSchema, RUNTIME_MODELS_SQL_MIGRATION, several, sqlMigration,
} from "../../fixtures/released-token-usage-records.js";
import { buildCurrentTokenUsagePayload, createCurrentTokenUsageTestHarness } from "../../helpers/token-usage-run-record-fixtures.js";

// M-1 of autobyteus-687 (design spec, shape inventory 1 to 14), on made-up records of the released shape.
const HOUR = 3_600_000;
const cleanups: (() => Promise<void> | void)[] = [];
afterEach(async () => { for (const cleanup of cleanups.splice(0).reverse()) await cleanup(); });

type Columns = Record<string, string | number | null>;
/** A node's database at the start of the new version: the released records, then the SQL step. */
const upgraded = async (seed: (database: DatabaseSync) => void, options: { coverage?: boolean } = {}) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "earlier-usage-rows-"));
  cleanups.push(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, "released.sqlite");
  const database = new DatabaseSync(file);
  releasedSchema(database);
  seed(database);
  if (options.coverage ?? true) insertInto(database, "token_usage_analytics_coverage", { id: 1, coverage_start: FIRST_USE });
  database.exec(sqlMigration(RUNTIME_MODELS_SQL_MIGRATION));
  database.exec(sqlMigration("20270102120000_provider_organization_usage"));
  database.close();
  const client = new PrismaClient({ datasources: { db: { url: `file:${file}` } } });
  cleanups.push(() => client.$disconnect());
  const runs = new SqlTokenUsageRunRepository(client);
  return {
    file, client, runs,
    migrate: () => new TokenUsageEarlierUsageRowsMigration(client).execute(),
    runOf: async (runId: string) => (await runs.listByRunIds([runId]))[0]!,
    daysOf: async (runId: string) => (await client.tokenUsageRunDay.findMany({ where: { runId }, orderBy: { day: "asc" } }))
      .map(({ day }) => day.toISOString().slice(0, 10)),
  };
};
const withRecord = (columns: Columns = {}) => (database: DatabaseSync) => insertReleasedRecord(database, "run", columns);
const identity = (values: Parameters<typeof releasedIdentity>[0]) => JSON.stringify(releasedIdentity(values));
const migratedRow = async (columns: Columns) => {
  const node = await upgraded(withRecord(columns));
  expect(await node.migrate()).toMatchObject({ status: "SUCCEEDED", summary: { scannedCount: 1, migratedCount: 1 } });
  const { rows } = await node.runOf("run");
  expect(rows).toHaveLength(1);
  return { row: rows[0]!, figures: buildUsageFigures(rows).runtime_models[0]! };
};

describe("earlier usage as one row of its run (autobyteus-687 M-1)", () => {
  it("shape 1: one priced model is a named row with equal values, and the record keeps its own", async () => {
    const node = await upgraded(withRecord());
    const before = await node.client.$queryRaw`SELECT * FROM "token_usage_run_records"`;
    expect(await node.migrate()).toMatchObject({ status: "SUCCEEDED", errorMessage: null });

    const { rows: [row] } = await node.runOf("run");
    expect(row).toMatchObject({
      identity: { runtimeKind: "autobyteus", modelProvider: "OPENAI", providerName: "OpenAI", modelIdentifier: "gpt-5.5",
        modelValue: "gpt-5.5", billing: "unknown", providerOrganizationId: null },
      firstObservedAt: new Date(FIRST_USE), modelCallCount: 6n, unpricedTokens: 0n, cacheState: "positive",
      tokenTotals: { accounting_input_tokens: 1_000n, standard_input_tokens: 300n, cache_read_input_tokens: 600n,
        cache_creation_input_tokens: 100n, cache_creation_5m_input_tokens: 60n, cache_creation_1h_input_tokens: 40n,
        accounting_output_tokens: 90n, reasoning_output_tokens: 20n },
      costTotals: { estimated_api_input_cost: 0.31, estimated_api_standard_input_cost: 0.1, estimated_api_cache_read_input_cost: 0.2,
        estimated_api_cache_creation_input_cost: 0.01, estimated_api_cache_creation_5m_input_cost: 0.006,
        estimated_api_cache_creation_1h_input_cost: 0.004, estimated_api_output_cost: 0.7,
        estimated_api_reasoning_output_cost: 0.15, estimated_api_total_cost: 1.01 },
    });
    // The key is the one the running code makes for these seven fields: a sum of runs puts such rows together.
    expect(row!.runtimeModelKey).toBe(runtimeModelKey(row!.identity));
    expect(buildUsageFigures([row!])).toMatchObject({ other_cost: 1.01, billed_cost: null, unbilled_api_price_cost: null,
      runtime_models: [{ price_status: "priced", unit_prices: { output: { status: "single", price_per_million: 2 } } }] });
    expect(await node.client.$queryRaw`SELECT * FROM "token_usage_run_records"`).toEqual(before);
  });

  it("shape 2: several models are one unnamed row; whether cache use was reported by all of them is not known", async () => {
    const { row, figures } = await migratedRow({ api_cost_status: "mixed", pricing_summary_json: JSON.stringify(releasedPricing(several)),
      identity_summary_json: identity({ runtimeKinds: several, modelIdentifiers: several, modelValues: several }) });
    expect(row.identity).toEqual({ runtimeKind: null, modelProvider: null, providerName: null, modelIdentifier: null, modelValue: null,
      billing: "unknown", providerOrganizationId: null });
    expect(row.cacheState).toBe("unknown");
    expect(figures).toMatchObject({ price_status: "partly_priced", estimated_api_total_cost: 1.01, unpriced_tokens: null, cache_read_input_token_rate: null });
    // None of them reported cache use: that stays known.
    const unreported = await migratedRow({ cache_state: "not_reported", identity_summary_json: identity({ modelIdentifiers: several }) });
    expect(unreported.row.cacheState).toBe("not_reported");
  });

  it("shape 3: a local model has local billing and no cost", async () => {
    const { row, figures } = await migratedRow({ ...noCosts(), estimated_api_total_cost: 0, api_cost_status: "local_no_api_bill",
      cache_state: "unsupported_or_local",
      pricing_summary_json: JSON.stringify(releasedPricing(one("local_no_api_bill"), { status: "local_no_api_bill", price_per_million: null })),
      identity_summary_json: identity({ modelProviders: one("OLLAMA"), providerNames: one("Ollama"), modelIdentifiers: one("qwen:7b") }) });
    expect(row.identity).toMatchObject({ billing: "local", modelIdentifier: "qwen:7b" });
    expect(figures).toMatchObject({ price_status: "local", unpriced_tokens: 0, estimated_api_total_cost: null });
  });

  it("shape 4: no price at all is no_price; a part without a price is partly_priced", async () => {
    const missing = { status: "missing", price_per_million: null };
    const no = await migratedRow({ ...noCosts(), api_cost_status: "price_missing",
      pricing_summary_json: JSON.stringify(releasedPricing(one("price_missing"), missing, ["provider_price"])) });
    expect(no.figures).toMatchObject({ price_status: "no_price", unpriced_tokens: 1_090, missing_price_reasons: ["model_not_found"], estimated_api_total_cost: null });
    const part = await migratedRow({ estimated_api_output_cost: null, api_cost_status: "partial_price_missing",
      pricing_summary_json: JSON.stringify(releasedPricing(one("partial_price_missing"), missing)) });
    expect(part.figures).toMatchObject({ price_status: "partly_priced", unpriced_tokens: null, estimated_api_output_cost: null });
  });

  it("a new call on usage that had a price only in part: how many tokens have none stays unknown, the amounts add up", async () => {
    const node = await upgraded(withRecord({ api_cost_status: "partial_price_missing",
      pricing_summary_json: JSON.stringify(releasedPricing(one("partial_price_missing"))) }));
    await node.migrate();
    await createCurrentTokenUsageTestHarness(node.client).accumulator.recordObservation(buildCurrentTokenUsagePayload({
      runId: "run", providerName: "OpenAI", modelIdentifier: "gpt-5.5", modelValue: "gpt-5.5", billing: "unknown", inputTokens: 100, outputTokens: 10, totalCost: 0.5 }));
    const { rows } = await node.runOf("run");
    expect(rows).toMatchObject([{ modelCallCount: 7n, unpricedTokens: null }]);
    expect(buildUsageFigures(rows)).toMatchObject({ gross_input_tokens: 1_100, unpriced_tokens: null, other_cost: 1.51 });
  });

  it("shape 5: a custom provider keeps the name that was stored with the usage", async () => {
    const { row } = await migratedRow({ identity_summary_json: identity({ modelProviders: one("OPENAI_COMPATIBLE"), providerNames: one("My Provider"),
      modelIdentifiers: one("openai-compatible:provider_1:model"), modelValues: one("model") }) });
    expect(row.identity).toMatchObject({ providerName: "My Provider", modelIdentifier: "openai-compatible:provider_1:model" });
  });

  it("shapes 6 and 13: a context reading without usage gets no row and no day, and sets no date", async () => {
    const zero = Object.fromEntries(["accounting_input_tokens", "accounting_output_tokens", "accounting_total_tokens", "standard_input_tokens",
      "cache_miss_input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens", "cache_creation_5m_input_tokens",
      "cache_creation_1h_input_tokens", "reasoning_output_tokens", "billable_input_tokens", "billable_output_tokens"].map((name) => [name, 0]));
    const node = await upgraded(withRecord({ ...zero, ...noCosts() }), { coverage: false });
    await new SqlTokenUsageAnalyticsRepository(node.client).initializeCoverage(new Date(FIRST_USE));
    expect(await node.migrate()).toMatchObject({ status: "SUCCEEDED", summary: { scannedCount: 1, migratedCount: 0, skippedCount: 1 } });
    expect((await node.runOf("run")).rows).toEqual([]);
    expect(await node.daysOf("run")).toEqual([]);
    expect(await node.runs.billingRecordedFrom()).toBeNull();
  });

  it("shape 7: usage imported from the old ledger, with few names, is a row with what exists", async () => {
    const { row } = await migratedRow({ identity_summary_json: identity({ modelProviders: none, providerNames: none, modelValues: none }) });
    expect(row.identity).toMatchObject({ runtimeKind: "autobyteus", modelProvider: null, providerName: null, modelIdentifier: "gpt-5.5", modelValue: null });
    const valueOnly = await migratedRow({ identity_summary_json: identity({ modelIdentifiers: none, modelValues: several }) });
    expect(valueOnly.row.identity.runtimeKind).toBeNull();
  });

  it("shape 8: a run used on several days has every UTC day from its first to its latest use", async () => {
    const node = await upgraded(withRecord({ first_observed_at: Date.UTC(2026, 9, 30, 23), latest_observed_at: Date.UTC(2026, 10, 2, 0) }));
    await node.migrate();
    expect(await node.daysOf("run")).toEqual(["2026-10-30", "2026-10-31", "2026-11-01", "2026-11-02"]);
    expect(await node.runs.listRunIdsWithUsage({ startDay: new Date("2026-11-01"), endDayExclusive: new Date("2026-11-02") })).toEqual(["run"]);
  });

  it("shape 9: a Claude model has its one name; two names of it in one record cannot be told from two models", async () => {
    const claude = (model: string) => ({ runtimeKinds: one("claude_agent_sdk"), modelProviders: one("ANTHROPIC"), providerNames: one("Anthropic"),
      modelIdentifiers: one(model), modelValues: one(model) });
    for (const name of ["claude-haiku-4-5-20251001", "claude-haiku-4-5[1m]", "claude-haiku-4-5"]) {
      const { row } = await migratedRow({ identity_summary_json: identity(claude(name)) });
      expect(row.identity).toMatchObject({ modelIdentifier: "claude-haiku-4-5", modelValue: "claude-haiku-4-5" });
    }
    const { row } = await migratedRow({ identity_summary_json: identity({ ...claude("claude-haiku-4-5"), modelIdentifiers: several }) });
    expect(row.identity).toMatchObject({ runtimeKind: null, modelIdentifier: null });
  });

  it("shape 10: a part that cannot be read costs a name or a unit price, never a figure, and is a warning", async () => {
    const node = await upgraded((database) => {
      insertReleasedRecord(database, "names", { identity_summary_json: "{broken" });
      insertReleasedRecord(database, "prices", { pricing_summary_json: "[]" });
      insertReleasedRecord(database, "whole");
    });
    const result = await node.migrate();
    expect(result).toMatchObject({ status: "SUCCEEDED_WITH_WARNINGS", summary: { migratedCount: 3 }, errorMessage: expect.stringContaining("2 run records") });
    expect(result.summary.details.slice(1)).toEqual([
      { itemId: "names", status: "MIGRATED", message: "Could not read its names." },
      { itemId: "prices", status: "MIGRATED", message: "Could not read its unit prices." },
    ]);
    const names = await node.client.tokenUsageRunRuntimeModel.findMany({ where: { runId: "names" } });
    expect(names).toMatchObject([{ modelIdentifier: null, cacheState: "unknown", modelCallCount: 6n, accountingInputTokens: 1_000n }]);
    const prices = buildUsageFigures((await node.runOf("prices")).rows);
    expect(prices.runtime_models[0]).toMatchObject({ model_call_count: 6, price_status: "priced", estimated_api_total_cost: 1.01,
      unit_prices: { output: { status: "not_applicable" } } });
  });

  it("shape 11: a day's usage is local when its price status says so, else unknown", async () => {
    const node = await upgraded((database) => {
      insertReleasedDailyRow(database, "local", one("local_no_api_bill"));
      insertReleasedDailyRow(database, "priced", one("estimated"));
      insertReleasedDailyRow(database, "mixed", several);
    });
    const days = await node.client.tokenUsageAnalyticsDailyFacet.findMany({ select: { facetKey: true, billing: true, providerOrganizationId: true }, orderBy: { id: "asc" } });
    expect(days).toEqual([{ facetKey: "local", billing: "local", providerOrganizationId: null }, { facetKey: "priced", billing: "unknown", providerOrganizationId: null },
      { facetKey: "mixed", billing: "unknown", providerOrganizationId: null }]);
  });

  it("a node with a coverage record says since when it records billing: the moment of the SQL step", async () => {
    const started = Math.floor(Date.now() / 1000) * 1000;
    const node = await upgraded(withRecord());
    await node.migrate();
    const from = (await node.runs.billingRecordedFrom())!.getTime();
    expect(from).toBeGreaterThanOrEqual(started);
    expect(from).toBeLessThanOrEqual(Date.now());
  });

  it("shape 12: without a coverage record at the SQL step, it is the first start of the new version, also after a failed first try", async () => {
    const node = await upgraded(withRecord(), { coverage: false });
    const firstStart = new Date(FIRST_USE + 24 * HOUR);
    const coverage = new SqlTokenUsageAnalyticsRepository(node.client);
    await coverage.initializeCoverage(firstStart);
    await node.client.$executeRawUnsafe(`CREATE TRIGGER fail BEFORE INSERT ON "token_usage_run_days" BEGIN SELECT RAISE(ABORT, 'disk is full'); END`);
    expect(await node.migrate()).toMatchObject({ status: "FAILED", errorMessage: expect.stringContaining("disk is full") });
    expect((await node.runOf("run")).rows).toEqual([]);
    expect(await node.runs.billingRecordedFrom()).toBeNull();

    await node.client.$executeRawUnsafe("DROP TRIGGER fail");
    await coverage.initializeCoverage(new Date(FIRST_USE + 48 * HOUR));
    expect(await node.migrate()).toMatchObject({ status: "SUCCEEDED", summary: { migratedCount: 1 } });
    expect(await node.runs.billingRecordedFrom()).toEqual(firstStart);
  });

  it("shape 14: without any coverage record the rows and days are written and no date is", async () => {
    const node = await upgraded(withRecord(), { coverage: false });
    expect(await node.migrate()).toMatchObject({ status: "SUCCEEDED", summary: { migratedCount: 1 } });
    expect((await node.runOf("run")).rows).toHaveLength(1);
    expect(await node.daysOf("run")).toEqual(["2026-10-01"]);
    expect(await node.runs.billingRecordedFrom()).toBeNull();
  });

  it("more records than one read holds all get their row; a second run and a run that already has rows change nothing", async () => {
    const node = await upgraded((database) => {
      for (let index = 0; index < 260; index += 1) insertReleasedRecord(database, `run-${String(index).padStart(3, "0")}`);
    });
    expect(await node.migrate()).toMatchObject({ status: "SUCCEEDED", summary: { scannedCount: 260, migratedCount: 260 } });
    const rows = await node.client.tokenUsageRunRuntimeModel.findMany();
    expect(rows).toHaveLength(260);
    expect(await node.migrate()).toMatchObject({ status: "SUCCEEDED", summary: { scannedCount: 260, migratedCount: 0, skippedCount: 260 } });
    expect(await node.client.tokenUsageRunRuntimeModel.findMany()).toEqual(rows);
  });
});
