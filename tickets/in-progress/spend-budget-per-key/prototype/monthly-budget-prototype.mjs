// Contract prototype for autobyteus-937: provider organizations and their monthly budgets.
// Runs on the server's real SQL migrations, in memory, with made-up usage.
// Run: node --experimental-sqlite --test monthly-budget-prototype.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

const migrations = new URL("../../../../autobyteus-server-ts/prisma/migrations/", import.meta.url);
const openReleasedDatabase = () => {
  const db = new DatabaseSync(":memory:");
  for (const name of readdirSync(migrations).filter((entry) => /^\d/.test(entry)).sort()) {
    db.exec(readFileSync(new URL(`${name}/migration.sql`, migrations), "utf8"));
  }
  return db;
};
/** The new migration: a name that became wrong is changed, no value is; then the two new, empty tables. */
const migrate = (db) => {
  db.exec(`ALTER TABLE "token_usage_analytics_daily_facets" RENAME COLUMN "key_id" TO "provider_organization_id"`);
  db.exec(`ALTER TABLE "token_usage_run_runtime_models" RENAME COLUMN "key_id" TO "provider_organization_id"`);
  // The two new tables: an organization's monthly budget, and a single-month budget.
  db.exec(`CREATE TABLE "provider_organization_monthly_budgets" (
    "provider_organization_id" TEXT NOT NULL,
    "from_month" TEXT NOT NULL,
    "budget_usd" REAL,
    "stop_when_left_usd" REAL,
    PRIMARY KEY ("provider_organization_id", "from_month"),
    CHECK (("budget_usd" IS NULL AND "stop_when_left_usd" IS NULL)
      OR ("budget_usd" IS NOT NULL AND "budget_usd" > 0 AND "stop_when_left_usd" IS NOT NULL AND "stop_when_left_usd" >= 0 AND "stop_when_left_usd" < "budget_usd")))`);
  db.exec(`CREATE TABLE "provider_organization_single_month_budgets" (
    "provider_organization_id" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "budget_usd" REAL NOT NULL CHECK ("budget_usd" > 0),
    "stop_when_left_usd" REAL NOT NULL CHECK ("stop_when_left_usd" >= 0 AND "stop_when_left_usd" < "budget_usd"),
    PRIMARY KEY ("provider_organization_id", "month"))`);
  return db;
};
const openDatabase = () => migrate(openReleasedDatabase());

const monthOf = (now) => new Date(now).toISOString().slice(0, 7);
const startOf = (month) => Date.parse(`${month}-01T00:00:00Z`);
const nextMonth = (month) => { const start = new Date(startOf(month)); start.setUTCMonth(start.getUTCMonth() + 1); return start.toISOString().slice(0, 7); };

let facet = 0;
/** One call, written as the daily projection does: a row per UTC day, with the organization that paid. */
const spend = (db, at, organizationId, cost, billing = "per_token") => {
  const day = Date.parse(`${new Date(at).toISOString().slice(0, 10)}T00:00:00Z`);
  facet += 1;
  db.prepare(`INSERT INTO "token_usage_analytics_daily_facets"
    ("bucket_start","facet_key","identity_key","provider_key","model_key","runtime_kind","cache_state","pricing_summary_json","latest_observed_at","billing","provider_organization_id","estimated_api_total_cost")
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(day, `f${facet}`, `i${facet}`, "p", "m", "autobyteus", "reported", "{}", Date.parse(at), billing, organizationId, cost);
};
/** The monthly budget, from this month on. */
const setBudget = (db, organizationId, month, budget, stopWhenLeft = budget === null ? null : 0) => db.prepare(`INSERT INTO "provider_organization_monthly_budgets" VALUES (?,?,?,?)
  ON CONFLICT("provider_organization_id","from_month") DO UPDATE SET "budget_usd"=excluded."budget_usd","stop_when_left_usd"=excluded."stop_when_left_usd"`).run(organizationId, month, budget, stopWhenLeft);
/** The single-month budget; null: the month has the monthly budget again. */
const setSingleMonthBudget = (db, organizationId, month, budget, stopWhenLeft = 0) => budget === null
  ? db.prepare(`DELETE FROM "provider_organization_single_month_budgets" WHERE "provider_organization_id"=? AND "month"=?`).run(organizationId, month)
  : db.prepare(`INSERT INTO "provider_organization_single_month_budgets" VALUES (?,?,?,?)
    ON CONFLICT("provider_organization_id","month") DO UPDATE SET "budget_usd"=excluded."budget_usd","stop_when_left_usd"=excluded."stop_when_left_usd"`).run(organizationId, month, budget, stopWhenLeft);
const spentIn = (db, organizationId, month) => db.prepare(`SELECT COALESCE(SUM("estimated_api_total_cost"),0) AS s FROM "token_usage_analytics_daily_facets"
  WHERE "provider_organization_id"=? AND "bucket_start">=? AND "bucket_start"<?`).get(organizationId, startOf(month), startOf(nextMonth(month))).s;
/** The contract's OrganizationSpend: one organization in one month. The only shape; the page, the stop, the notice and Runtimes read it. */
const rowInForce = (db, organizationId, month) => db.prepare(`SELECT * FROM "provider_organization_single_month_budgets" WHERE "provider_organization_id"=? AND "month"=?`).get(organizationId, month)
  ?? db.prepare(`SELECT * FROM "provider_organization_monthly_budgets" WHERE "provider_organization_id"=? AND "from_month"<=? ORDER BY "from_month" DESC LIMIT 1`).get(organizationId, month);
const organizationSpend = (db, organizationId, month) => {
  const spent_usd = spentIn(db, organizationId, month), row = rowInForce(db, organizationId, month);
  if (!row || row.budget_usd === null) return { month, spent_usd, budget: null };
  const { budget_usd, stop_when_left_usd } = row, maySpend = budget_usd - stop_when_left_usd;
  return { month, spent_usd, budget: { budget_usd, stop_when_left_usd, left_usd: budget_usd - spent_usd,
    state: spent_usd >= maySpend ? "reached" : spent_usd >= 0.8 * maySpend ? "near" : "below" } };
};
const look = (db, organizationId, now) => organizationSpend(db, organizationId, monthOf(now));
const KEY = "aaaaaaaaaaaa", OTHER = "bbbbbbbbbbbb";

test("B1 pays $100, stops with $4 left", () => {
  const db = openDatabase(); setBudget(db, KEY, "2027-01", 100, 4);
  spend(db, "2027-01-05T10:00:00Z", KEY, 70); assert.equal(look(db, KEY, "2027-01-05T11:00:00Z").budget.state, "below");
  spend(db, "2027-01-09T10:00:00Z", KEY, 20); assert.equal(look(db, KEY, "2027-01-09T11:00:00Z").budget.state, "near");
  spend(db, "2027-01-20T10:00:00Z", KEY, 6);
  assert.deepEqual(look(db, KEY, "2027-01-20T11:00:00Z"), { month: "2027-01", spent_usd: 96,
    budget: { budget_usd: 100, stop_when_left_usd: 4, left_usd: 4, state: "reached" } });
});
test("B2 pays $200 more in the same month, stops with $3 left", () => {
  const db = openDatabase(); setBudget(db, KEY, "2027-01", 100, 4); spend(db, "2027-01-10T10:00:00Z", KEY, 96);
  setBudget(db, KEY, "2027-01", 300, 3);
  assert.deepEqual(look(db, KEY, "2027-01-11T00:00:00Z").budget, { budget_usd: 300, stop_when_left_usd: 3, left_usd: 204, state: "below" });
  spend(db, "2027-01-28T10:00:00Z", KEY, 200); assert.equal(look(db, KEY, "2027-01-28T11:00:00Z").budget.state, "near");
  spend(db, "2027-01-28T12:00:00Z", KEY, 1); assert.equal(look(db, KEY, "2027-01-28T13:00:00Z").budget.state, "reached");
});
test("B3 new month: spent is 0 with nothing written; last month's budget is in force", () => {
  const db = openDatabase(); setBudget(db, KEY, "2027-01", 100, 4); spend(db, "2027-01-31T23:59:59Z", KEY, 96);
  assert.equal(look(db, KEY, "2027-01-31T23:59:59Z").budget.state, "reached");
  assert.deepEqual(look(db, KEY, "2027-02-01T00:00:00Z"), { month: "2027-02", spent_usd: 0,
    budget: { budget_usd: 100, stop_when_left_usd: 4, left_usd: 100, state: "below" } });
  assert.equal(look(db, KEY, "2027-04-15T00:00:00Z").budget.budget_usd, 100);
});
test("B4 February set to $104: January stays as it was, in the same shape", () => {
  const db = openDatabase(); setBudget(db, KEY, "2027-01", 100, 4); spend(db, "2027-01-20T10:00:00Z", KEY, 96);
  const january = organizationSpend(db, KEY, "2027-01");
  setBudget(db, KEY, "2027-02", 104, 4); spend(db, "2027-02-02T10:00:00Z", KEY, 10);
  assert.equal(look(db, KEY, "2027-02-03T00:00:00Z").budget.left_usd, 94);
  assert.deepEqual(organizationSpend(db, KEY, "2027-01"), january);
});
test("B5 no budget: no limit; removing it holds for later months and leaves earlier ones", () => {
  const db = openDatabase(); spend(db, "2027-01-05T10:00:00Z", KEY, 500);
  assert.deepEqual(look(db, KEY, "2027-01-05T11:00:00Z"), { month: "2027-01", spent_usd: 500, budget: null });
  setBudget(db, KEY, "2027-01", 600); setBudget(db, KEY, "2027-02", null);
  assert.equal(look(db, KEY, "2027-03-01T00:00:00Z").budget, null); assert.equal(organizationSpend(db, KEY, "2027-01").budget.budget_usd, 600);
});
test("B6 only this organization's own usage counts", () => {
  const db = openDatabase(); setBudget(db, KEY, "2027-01", 100);
  spend(db, "2027-01-05T10:00:00Z", OTHER, 90); spend(db, "2027-01-05T10:00:00Z", null, 70, "subscription"); spend(db, "2027-01-05T10:00:00Z", KEY, null); spend(db, "2027-01-05T10:00:00Z", KEY, 1);
  assert.equal(look(db, KEY, "2027-01-06T00:00:00Z").spent_usd, 1);
});
test("B7 January gets its own $300: February has the monthly $100 again, nothing written", () => {
  const db = openDatabase(); setBudget(db, KEY, "2026-12", 100, 4); spend(db, "2027-01-10T10:00:00Z", KEY, 96);
  assert.equal(look(db, KEY, "2027-01-10T11:00:00Z").budget.state, "reached");
  setSingleMonthBudget(db, KEY, "2027-01", 300, 3);
  assert.deepEqual(look(db, KEY, "2027-01-11T00:00:00Z").budget, { budget_usd: 300, stop_when_left_usd: 3, left_usd: 204, state: "below" });
  assert.deepEqual(["2026-12", "2027-01", "2027-02", "2027-06"].map((month) => organizationSpend(db, KEY, month).budget.budget_usd), [100, 300, 100, 100]);
});
test("B10 the monthly budget changes while a month has its own: that month keeps it, later months follow", () => {
  const db = openDatabase(); setBudget(db, KEY, "2026-12", 100, 4); setSingleMonthBudget(db, KEY, "2027-01", 300, 3); setBudget(db, KEY, "2027-01", 120, 5);
  assert.deepEqual(["2026-12", "2027-01", "2027-02"].map((month) => organizationSpend(db, KEY, month).budget.budget_usd), [100, 300, 120]);
});
test("B11 taking a single-month budget away gives it the monthly one", () => {
  const db = openDatabase(); setBudget(db, KEY, "2026-12", 100, 4); setSingleMonthBudget(db, KEY, "2027-01", 300, 3); setSingleMonthBudget(db, KEY, "2027-01", null);
  assert.equal(organizationSpend(db, KEY, "2027-01").budget.budget_usd, 100);
});
test("B12 only one month has a budget: the next one has no limit", () => {
  const db = openDatabase(); setSingleMonthBudget(db, KEY, "2027-01", 50);
  assert.equal(organizationSpend(db, KEY, "2027-01").budget.budget_usd, 50); assert.equal(organizationSpend(db, KEY, "2027-02").budget, null);
});
test("B8 the table refuses a row that means nothing", () => {
  const db = openDatabase();
  for (const [budget, stop] of [[0, 0], [-5, 0], [100, 100], [100, -1], [100, null], [null, 4]]) {
    assert.throws(() => setBudget(db, KEY, "2027-01", budget, stop), /CHECK/, `${budget}/${stop}`);
  }
  for (const [budget, stop] of [[0, 0], [100, 100], [100, -1]]) assert.throws(() => setSingleMonthBudget(db, KEY, "2027-01", budget, stop), /CHECK/);
  setBudget(db, KEY, "2027-01", 100, 0); setBudget(db, KEY, "2027-02", null);
});
test("B9 how long the check takes, two years of heavy use, with and without an index", (t) => {
  const db = openDatabase(); setBudget(db, KEY, "2027-01", 1e9);
  db.exec("BEGIN");
  const from = Date.parse("2025-02-01T00:00:00Z");
  for (let day = 0; day < 729; day += 1) for (let row = 0; row < 300; row += 1) {
    spend(db, new Date(from + day * 86_400_000).toISOString(), row % 3 ? OTHER : KEY, 0.01);
  }
  db.exec("COMMIT");
  const measure = () => { const start = performance.now(); for (let i = 0; i < 50; i += 1) organizationSpend(db, KEY, "2027-01"); return (performance.now() - start) / 50; };
  const without = measure();
  db.exec(`CREATE INDEX "facets_key_day" ON "token_usage_analytics_daily_facets" ("provider_organization_id","bucket_start")`);
  t.diagnostic(`218,700 daily rows, 9,300 in the month: ${without.toFixed(2)} ms without, ${measure().toFixed(2)} ms with an index on key and day`);
});

// The Key Vault's record: today's shape, the new one, and what the owner does.
const organizationsOf = ({ keyrings }) => ({ keyrings: Object.fromEntries(Object.entries(keyrings).map(([ring, { inUse, keys }]) => [ring, {
  inUse, organizations: keys.map(({ id, label, entryId, ...key }) => ({ id, label, entryId, key })) }])) });
const withKey = (index, ring, id, key) => ({ keyrings: { ...index.keyrings, [ring]: { ...index.keyrings[ring],
  organizations: index.keyrings[ring].organizations.map((entry) => entry.id === id ? { ...entry, key } : entry) } } });
/** The file import finds the organization by the keyring's fixed entry, as today's finds the key. */
const importTarget = (index, ring) => index.keyrings[ring].organizations.find(({ entryId }) => entryId === ring)?.id ?? null;
const RING = "provider.anthropic.api-key", QWEN = "provider.qwen.api-key", ADDED = "2026-12-26T09:00:00.000Z";
const released = { keyrings: {
  [RING]: { inUse: KEY, keys: [{ id: KEY, label: "Company", entryId: RING, addedAt: null }, { id: OTHER, label: "Private", entryId: `${RING}.${OTHER}`, addedAt: ADDED }] },
  [QWEN]: { inUse: null, keys: [{ id: "cccccccccccc", label: "Default", entryId: QWEN, addedAt: ADDED, baseUrl: "https://example.invalid" }] } } };

test("O1 today's keys become organizations with a key: every ID, label, entry, date and address is kept", () => {
  const { keyrings } = organizationsOf(released);
  assert.deepEqual(keyrings[RING], { inUse: KEY, organizations: [
    { id: KEY, label: "Company", entryId: RING, key: { addedAt: null } },
    { id: OTHER, label: "Private", entryId: `${RING}.${OTHER}`, key: { addedAt: ADDED } }] });
  assert.deepEqual(keyrings[QWEN], { inUse: null, organizations: [{ id: "cccccccccccc", label: "Default", entryId: QWEN, key: { addedAt: ADDED, baseUrl: "https://example.invalid" } }] });
});
test("O2 an expired key is removed and a new one put in: same organization, budget and spending, still in use", () => {
  const db = openDatabase(); setBudget(db, KEY, "2027-01", 100, 4); spend(db, "2027-01-10T10:00:00Z", KEY, 61.4);
  const before = organizationSpend(db, KEY, "2027-01");
  const without = withKey(organizationsOf(released), RING, KEY, null);
  assert.equal(without.keyrings[RING].inUse, KEY); assert.equal(without.keyrings[RING].organizations[0].key, null);
  assert.equal(importTarget(without, RING), KEY);
  const [company] = withKey(without, RING, KEY, { addedAt: "2027-01-11T09:00:00.000Z" }).keyrings[RING].organizations;
  assert.deepEqual([company.id, company.label, company.entryId], [KEY, "Company", RING]); assert.deepEqual(organizationSpend(db, company.id, "2027-01"), before);
});
test("O3 usage recorded before the update: the rename changes no row, no amount and no index", () => {
  const db = openReleasedDatabase();
  db.prepare(`INSERT INTO "token_usage_analytics_daily_facets"
    ("bucket_start","facet_key","identity_key","provider_key","model_key","runtime_kind","cache_state","pricing_summary_json","latest_observed_at","billing","key_id","estimated_api_total_cost")
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(Date.parse("2026-12-28T00:00:00Z"), "old", "old", "p", "m", "autobyteus", "reported", "{}", 1, "per_token", KEY, 12.4);
  const rows = (name) => db.prepare(`SELECT * FROM "token_usage_analytics_daily_facets"`).all().map(({ [name]: id, ...row }) => ({ id, ...row }));
  const indexes = () => db.prepare(`SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='token_usage_analytics_daily_facets' ORDER BY name`).all();
  const before = [rows("key_id"), indexes()]; migrate(db);
  assert.deepEqual([rows("provider_organization_id"), indexes()], before); assert.equal(organizationSpend(db, KEY, "2026-12").spent_usd, 12.4);
});
