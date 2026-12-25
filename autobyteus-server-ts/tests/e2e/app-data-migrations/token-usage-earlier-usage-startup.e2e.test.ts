import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serverDatabasePath } from "../../../src/config/server-database-location.js";
import { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } from "../../fixtures/application-configuration/build-package.mjs";
import { FIRST_USE, insertInto, insertReleasedRecord, RUNTIME_MODELS_SQL_MIGRATION } from "../../fixtures/released-token-usage-records.js";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { onlyRuntimeModel, tokenUsageQueries } from "../helpers/token-usage-graphql.js";

// autobyteus-687 M-1 through the real startup order of the BUILT server: the database step, the coverage record that the
// Studio start writes, then the app-data migration (design spec, shapes 12 to 14). Every database is made as the release
// before made it: its own `prisma migrate deploy`, and the app-data ledger of that release. Made-up records; no model.
// Prerequisite: pnpm -C autobyteus-server-ts build (a stale dist is not proof).
// Run: env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//   pnpm -C autobyteus-server-ts exec vitest run tests/e2e/app-data-migrations/token-usage-earlier-usage-startup.e2e.test.ts --no-watch
const EARLIER_USAGE = "20261223_token_usage_earlier_usage_rows";
const serverRoot = path.resolve(".");
const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "earlier-usage-startup-")));
const children = new Set<ChildProcess>();

type Database = { root: string; file: string };
type LedgerRow = Record<string, string | number | null>;
let releasedLedger: LedgerRow[] = [];

const withDatabase = <T>(file: string, use: (database: DatabaseSync) => T): T => {
  const database = new DatabaseSync(file);
  try { return use(database); } finally { database.close(); }
};
const environment = (root: string): NodeJS.ProcessEnv => ({
  PATH: process.env.PATH, HOME: path.join(root, "home"), TMPDIR: base, APP_ENV: "test",
  AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", LMSTUDIO_HOSTS: "http://127.0.0.1:1",
});
const emptyRoot = (name: string): Database => {
  const root = path.join(base, name);
  fs.mkdirSync(path.join(root, "home"), { recursive: true }); fs.mkdirSync(path.join(root, "db"));
  fs.writeFileSync(path.join(root, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n");
  return { root, file: serverDatabasePath(root, "test") };
};
/** The data folder of an install of the release before, with what that release stored. */
const releasedInstall = (name: string, seed: (database: DatabaseSync) => void): Database => {
  const install = emptyRoot(name);
  const prisma = path.join(base, "released-prisma");
  if (!fs.existsSync(prisma)) {
    fs.cpSync(path.join(serverRoot, "prisma"), prisma, { recursive: true, filter: (source) => path.basename(source) !== RUNTIME_MODELS_SQL_MIGRATION });
  }
  execFileSync(path.join(serverRoot, "node_modules", ".bin", "prisma"), ["migrate", "deploy", "--schema", path.join(prisma, "schema.prisma")],
    { cwd: serverRoot, stdio: "pipe", env: { ...environment(install.root), DATABASE_URL: `file:${install.file}` } });
  withDatabase(install.file, (database) => {
    for (const row of releasedLedger) insertInto(database, "app_data_migration_records", row);
    seed(database);
  });
  return install;
};
const coverage = ({ file }: Database) => withDatabase(file, (database) =>
  database.prepare("SELECT coverage_start, billing_recorded_from FROM token_usage_analytics_coverage").all());
const rowsAndDays = ({ file }: Database) => withDatabase(file, (database) => ({
  rows: database.prepare("SELECT run_id, billing, accounting_input_tokens AS input FROM token_usage_run_runtime_models ORDER BY run_id").all(),
  days: database.prepare("SELECT run_id, day FROM token_usage_run_days ORDER BY day").all(),
}));

const stop = async (child: ChildProcess) => {
  children.delete(child);
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, "exit");
  child.kill("SIGTERM");
  const force = setTimeout(() => child.kill("SIGKILL"), 10_000);
  try { await exited; } finally { clearTimeout(force); }
};
const started = async (child: ChildProcess, ready: (output: string) => string | null): Promise<string> => {
  children.add(child);
  let output = "";
  child.stdout!.on("data", (data) => { output += data; }); child.stderr!.on("data", (data) => { output += data; });
  for (const deadline = Date.now() + 120_000; Date.now() < deadline;) {
    const origin = ready(output);
    if (origin) return origin;
    if (child.exitCode !== null) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`The server did not start: ${output.slice(-4000)}`);
};
const studio = async ({ root }: Database) => {
  const child = spawn(process.execPath, [path.join(serverRoot, "dist", "app.js"), "--data-dir", root, "--host", "127.0.0.1", "--port", "0"],
    { env: { ...environment(root), ...builtServerLaunchEnvironment() }, stdio: ["ignore", "pipe", "pipe"] });
  const origin = await started(child, (output) => output.includes("Server listening on 127.0.0.1:0")
    ? [...output.matchAll(/Server listening at (http:\/\/127\.0\.0\.1:\d+)/g)].at(-1)?.[1] ?? null : null);
  const execute = async <T>(query: string, variables: Record<string, unknown> = {}): Promise<T> => {
    const response = await fetch(`${origin}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data: T; errors?: { message: string }[] };
    if (body.errors?.length) throw new Error(body.errors[0]!.message);
    return body.data;
  };
  const migration = async () => (await execute<{ getAppDataMigrations: { migrationId: string; status: string; attempts: number }[] }>(
    "{getAppDataMigrations{migrationId status attempts}}")).getAppDataMigrations.find(({ migrationId }) => migrationId === EARLIER_USAGE);
  return { stop: () => stop(child), migration, ...tokenUsageQueries(execute) };
};

describe("earlier token usage at the actual startup (autobyteus-687 M-1)", () => {
  beforeAll(async () => {
    const fresh = emptyRoot("fresh");
    await (await studio(fresh)).stop();
    releasedLedger = withDatabase(fresh.file, (database) => database.prepare("SELECT * FROM app_data_migration_records WHERE migration_id <> ?")
      .all(EARLIER_USAGE)) as LedgerRow[];
    expect(releasedLedger.length).toBeGreaterThan(0);
  }, 180_000);
  afterAll(async () => {
    for (const child of children) await stop(child);
    fs.rmSync(base, { recursive: true, force: true });
  });

  it("shape 1: an install with a coverage record shows its earlier usage, and says from when it is known how usage is paid", async () => {
    const coverageStart = FIRST_USE - 86_400_000;
    const install = releasedInstall("ordinary", (database) => {
      insertInto(database, "token_usage_analytics_coverage", { id: 1, coverage_start: coverageStart });
      insertReleasedRecord(database, "run");
    });
    const before = Date.now();
    const server = await studio(install);
    expect(await server.migration()).toMatchObject({ status: "SUCCEEDED", attempts: 1 });
    const [stored] = coverage(install);
    expect(stored).toMatchObject({ coverage_start: coverageStart });
    expect(stored!.billing_recorded_from).toBeGreaterThanOrEqual(before);

    const run = await server.summaryOf("run");
    expect(run).toMatchObject({ grossInputTokens: 1_000, outputTokens: 90, modelCallCount: 6, otherCost: 1.01, billedCost: null });
    expect(onlyRuntimeModel(run)).toMatchObject({ runtimeKind: "autobyteus", modelDisplayName: "gpt-5.5", billing: "unknown", priceStatus: "priced" });
    const list = await server.runsInPeriod("2026-10-01", "2026-10-31");
    expect(list).toMatchObject({ rows: [{ runId: "run" }], countsFrom: new Date(stored!.billing_recorded_from as number).toISOString() });
    await server.stop();
  }, 180_000);

  it("shape 12: without a coverage record it is the first start of the new version, also when the first migration failed", async () => {
    const install = releasedInstall("without-coverage", (database) => {
      insertReleasedRecord(database, "run");
      database.exec(`CREATE TRIGGER fail BEFORE UPDATE ON "token_usage_analytics_coverage" BEGIN SELECT RAISE(ABORT, 'disk is full'); END`);
    });
    const failed = await studio(install);
    expect(await failed.migration()).toMatchObject({ status: "FAILED", attempts: 1 });
    // The app opened; only the history waits.
    await expect(failed.runsInPeriod("2026-10-01", "2026-10-31")).rejects.toThrow("TOKEN_USAGE_HISTORY_MIGRATION_REQUIRED");
    await failed.stop();
    const [firstStart] = coverage(install);
    expect(firstStart).toMatchObject({ billing_recorded_from: null });
    expect(rowsAndDays(install)).toEqual({ rows: [], days: [] });

    withDatabase(install.file, (database) => database.exec("DROP TRIGGER fail"));
    const retried = await studio(install);
    expect(await retried.migration()).toMatchObject({ status: "SUCCEEDED", attempts: 2 });
    expect(coverage(install)).toEqual([{ coverage_start: firstStart!.coverage_start, billing_recorded_from: firstStart!.coverage_start }]);
    expect((await retried.runsInPeriod("2026-10-01", "2026-10-31")).rows).toMatchObject([{ runId: "run", figures: { otherCost: 1.01 } }]);
    await retried.stop();
  }, 240_000);

  it("shape 13: without any usage there is no such date", async () => {
    const install = releasedInstall("without-usage", () => undefined);
    const server = await studio(install);
    expect(await server.migration()).toMatchObject({ status: "SUCCEEDED" });
    expect(await server.runsInPeriod("2026-10-01", "2026-10-31")).toEqual({ rows: [], countsFrom: null });
    await server.stop();
    expect(coverage(install)).toMatchObject([{ billing_recorded_from: null }]);
  }, 180_000);

  it("shape 14: the standalone application host, which writes no coverage record, converts the usage and starts", async () => {
    const install = releasedInstall("application-host", (database) => insertReleasedRecord(database, "run"));
    const { packageRoot } = buildConfigurationProbePackage({ destination: path.join(base, "package"), agent: true });
    const entry = path.join(base, "host.mjs");
    fs.writeFileSync(entry, `import { startStandaloneApplicationHost } from ${JSON.stringify(pathToFileURL(path.join(serverRoot, "dist", "index.js")).href)};
const host = await startStandaloneApplicationHost(${JSON.stringify({ packageRoot, localApplicationId: CONFIGURATION_PROBE_APPLICATION_ID,
      appDataDir: install.root, host: "127.0.0.1", port: 0 })});
console.log("HOST READY " + host.url);
`);
    const child = spawn(process.execPath, [entry], { cwd: serverRoot, stdio: ["ignore", "pipe", "pipe"], env: { ...environment(install.root),
      ANTIGRAVITY_CLI_COMMAND: path.join(serverRoot, "tests/fixtures/agy-failure-cli.mjs"), AGY_FAKE_CASE: "interrupt_resend" } });
    await started(child, (output) => /HOST READY (\S+)/.exec(output)?.[1] ?? null);
    await stop(child);
    expect(rowsAndDays(install)).toEqual({
      rows: [{ run_id: "run", billing: "unknown", input: 1_000 }], days: [{ run_id: "run", day: Date.UTC(2026, 9, 1) }],
    });
    expect(coverage(install)).toEqual([]);
  }, 300_000);
});
