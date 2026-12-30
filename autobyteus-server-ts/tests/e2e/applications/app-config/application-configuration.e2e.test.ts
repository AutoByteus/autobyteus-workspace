/**
 * Application configuration through the BUILT Studio server (autobyteus-37, AC-001…AC-008).
 *
 * Purpose: the whole feature through its real entry points, with a unique dummy secret and a byte search of everything
 * the server and the worker emit:
 * - AC-001/AC-002/AC-004: a package that declares fields is imported through GraphQL; invalid declarations are refused
 *   with the field named; `GET/PUT /rest/applications/:id/configuration` show the fields in declared order with
 *   defaults, readiness and value-free errors; a package update that changes a declaration blocks entry (a saved
 *   choice that is no longer an option) and makes a dropped secret field unresolvable;
 * - AC-003: a secret goes Not set -> Set -> Set (replaced) -> Not set; no response ever holds the value; the vault holds
 *   one `app-config.*` entry only while it is set;
 * - AC-005: the backend reads values and resolves the secret (a fake HTTP service receives the exact value), sees a
 *   later save without a reload and after a server restart, gets typed errors, and another application is refused;
 * - AC-006/AC-007 (QR-001): the backend returns/prints the exact value on purpose through a query result, a
 *   notification, a WebSocket route frame, `console.log/error` and direct stream writes, and a real agent run's tool
 *   call returns it: the page-facing payloads, the model-facing tool result, run memory, `worker.stdout.log`,
 *   `worker.stderr.log`, the server output and the whole data folder hold no occurrence (only the redaction marker);
 *   short and numeric secrets (`1`, `1234`) leave the application answering;
 * - AC-003/AC-008 (alternate outcome): with the vault locked (its root key file unsafe) the secret state is `UNAVAILABLE`,
 *   a required secret blocks with `SECRET_UNAVAILABLE`, a save fails value-free (409), the backend gets the typed
 *   `VAULT_UNAVAILABLE`, and a package removal completes with a value-free warning, leaving an unreachable entry;
 * - AC-008: removing the package removes the application's vault entry, a re-import reads `NOT_SET` with the values
 *   kept; selecting a sharing node for provider keys leaves application entries local.
 * - autobyteus-39 AC-010…AC-012 (secrets of gone applications), with the real catalog deciding gone versus invalid: in a
 *   package with apps A and B, A's manifest made invalid keeps A's entry through a package reload and a single-application
 *   reload, and the fixed A reads Set again; A's `application.json` removed (its folder stays) makes A gone, so a reload
 *   removes A's entry and secret row and keeps its value row and B's secret; a package removal while A is invalid removes
 *   both applications' entries.
 *
 * Boundary: the built server (`dist/app.js`, a child process) on a test-owned runtime root, its own database vault,
 * real worker processes, a loopback fake HTTP service, and the scripted AGY CLI (`tests/fixtures/agy-failure-cli.mjs`,
 * `CALL_TOOL:`) for the agent run; no model, no account, no real key. Values are dummy only.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-config/application-configuration.e2e.test.ts --no-watch
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { DatabaseSync } from "node:sqlite";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  testRuntimeDatabase,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { startSharingFixture, vaultRequest } from "../../helpers/key-vault.js";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from "../../../fixtures/application-configuration/build-package.mjs";

type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
type Database = ReturnType<typeof testRuntimeDatabase>;
type Json = Record<string, any>;

const MARK = "<redacted-secret>";
/** A unique dummy value for this run: never a real key. */
const SECRET = `dummy-cfg-${randomBytes(8).toString("hex")}-unique`;
const SECRET_2 = `dummy-cfg-${randomBytes(8).toString("hex")}-rotated`;
const AGY_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agy-failure-cli.mjs");

const FIELDS = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname,
  "../../../fixtures/application-configuration/application.json"), "utf8")).configurationFields as Json[];
/** The fixture's fields plus two required ones, for the entry-gate cases. */
const GATED_FIELDS = [
  { key: "operator", label: "Operator name", kind: "text", required: true, maxLength: 20, pattern: "^[A-Za-z ]+$" },
  ...FIELDS,
  { key: "backupKey", label: "Backup key", kind: "secret", required: true },
];

const owned: Array<{ runtimeRoot: string; database: Database }> = [];
const servers = new Set<RunningServer>();
const tempFolders: string[] = [];
const fakeServices = new Set<http.Server>();

/** Everything a page or another process could have been shown, searched for the secret at the end of each case. */
const captured: Array<{ label: string; text: string }> = [];
const capture = (label: string, value: unknown): void => {
  captured.push({ label, text: typeof value === "string" ? value : JSON.stringify(value) });
};
const json = (value: unknown): string => JSON.stringify(value);
const occurrences = (haystack: string | Buffer, needle: string): number => {
  const text = Buffer.isBuffer(haystack) ? haystack : Buffer.from(haystack);
  const wanted = Buffer.from(needle);
  let count = 0;
  for (let from = text.indexOf(wanted); from !== -1; from = text.indexOf(wanted, from + wanted.length)) count += 1;
  return count;
};
const walk = (directory: string): string[] => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(directory, entry.name);
  return entry.isDirectory() ? walk(full) : entry.isFile() ? [full] : [];
});
/** Files under `roots` that contain `value` (also in JSON-escaped form); the report names files, never the value. */
const filesHolding = (roots: string[], value: string): string[] => roots.flatMap((root) =>
  !fs.existsSync(root) ? [] : fs.statSync(root).isDirectory() ? walk(root) : [root])
  .filter((file) => occurrences(fs.readFileSync(file), value) > 0 || occurrences(fs.readFileSync(file), JSON.stringify(value).slice(1, -1)) > 0);

/**
 * A value-free receipt (APP_CONFIG_E2E_EVIDENCE_DIR): what was searched and how many places held the value (always 0),
 * plus the lines that show the marker where the application wrote the value. The value itself is never written.
 */
const receipt: Record<string, unknown> = {};
const note = (key: string, value: unknown): void => { receipt[key] = value; };
const linesWith = (text: string, needle: string, limit = 8): string[] => text.split("\n").filter((line) => line.includes(needle)).slice(0, limit).map((line) => line.slice(0, 300));
const writeReceipt = (): void => {
  const directory = process.env["APP_CONFIG_E2E_EVIDENCE_DIR"];
  if (!directory) return;
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "application-configuration-e2e-receipt.json"), JSON.stringify({ at: new Date().toISOString(), marker: MARK, ...receipt }, null, 2));
};

const makeRuntime = (label: string) => {
  const suffix = `${label}-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`;
  const target = {
    runtimeRoot: path.join(testRuntimeRoot, `app-config-${suffix}`),
    database: testRuntimeDatabase(path.join(testRuntimeRoot, `app-config-${suffix}`)),
  };
  owned.push(target);
  return target;
};

const tempFolder = (label: string): string => {
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `app-config-${label}-`)));
  tempFolders.push(folder);
  return folder;
};

const startFakeService = async () => {
  const received: string[] = [];
  const service = http.createServer((request, response) => {
    received.push(String(request.headers.authorization ?? ""));
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ results: ["fake-result"] }));
  });
  await new Promise<void>((resolve) => service.listen(0, "127.0.0.1", () => resolve()));
  fakeServices.add(service);
  return { url: `http://127.0.0.1:${(service.address() as AddressInfo).port}/search`, received };
};

class Studio {
  constructor(readonly server: RunningServer, readonly runtime: { runtimeRoot: string; database: Database }) {}

  get dataRoots(): string[] {
    return [this.runtime.runtimeRoot, path.dirname(this.runtime.database.databasePath)];
  }

  async graphql(query: string, variables: Record<string, unknown> = {}): Promise<{ data?: Json; errors?: Array<{ message: string }> }> {
    const response = await fetch(`${this.server.serverUrl}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    capture("graphql", body);
    return body;
  }

  async rest(method: string, route: string, body?: unknown): Promise<{ status: number; body: any }> {
    const response = await fetch(`${this.server.serverUrl}/rest${route}`, {
      method,
      headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    capture(`${method} ${route}`, text);
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }

  async importPackage(source: string): Promise<{ ok: boolean; error?: string; applicationId?: string; packageId?: string }> {
    const result = await this.graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
      { input: { sourceKind: "LOCAL_PATH", source } });
    if (result.errors?.length) return { ok: false, error: result.errors.map((entry) => entry.message).join(" | ") };
    const packageId = (result.data!.importApplicationPackage as Json[]).find((entry) => entry.applicationCount > 0)?.packageId as string | undefined;
    return { ok: true, packageId, applicationId: await this.applicationIdOf(CONFIGURATION_PROBE_APPLICATION_ID, source) };
  }

  async applicationIdOf(localId: string, _source?: string): Promise<string | undefined> {
    const apps = await this.graphql("{ listApplications { id localApplicationId } }");
    return (apps.data?.listApplications as Json[] | undefined)?.find((app) => app.localApplicationId === localId)?.id;
  }

  configuration(applicationId: string) { return this.rest("GET", `/applications/${encodeURIComponent(applicationId)}/configuration`); }
  save(applicationId: string, changes: unknown[]) { return this.rest("PUT", `/applications/${encodeURIComponent(applicationId)}/configuration`, { changes }); }
  /** The application's page path, as Studio gets it before it loads the page (it changes when the node restarts). */
  async pagePath(applicationId: string): Promise<string> {
    const page = await this.rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`);
    if (page.status !== 200) throw new Error(`No application page for ${applicationId}: ${page.status}`);
    return page.body.pagePath as string;
  }

  /** Enters the application: a package reload stops a running one, which stays stopped until then (autobyteus-87). */
  async enter(applicationId: string) {
    expect((await this.rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`)).body.state).toBe("ready");
  }

  /** A backend query, as the application page sends it: under its page path. */
  async query(applicationId: string, name: string, input: unknown = {}) {
    return this.rest("POST", `${await this.pagePath(applicationId)}/backend/queries/${name}`, { input });
  }

  /** Opens an application WebSocket (owner credential as a bearer header) and collects its frames. */
  openSocket(route: string): { frames: string[]; opened: Promise<void>; socket: WebSocket } {
    const socket = new WebSocket(`${this.server.serverUrl.replace("http", "ws")}${route}`, { headers: { authorization: `Bearer ${this.server.ownerCredential}` } });
    const frames: string[] = [];
    socket.on("message", (data) => { frames.push(String(data)); capture(`ws ${route}`, String(data)); });
    const opened = new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    return { frames, opened, socket };
  }

  /** The vault entries this server's own database vault holds for applications (`app-config.*`). */
  vaultEntryIds(): string[] {
    const database = new DatabaseSync(this.runtime.database.databasePath, { readOnly: true });
    try {
      return (database.prepare("SELECT secret_id FROM secret_entries WHERE secret_id LIKE 'app-config.%' ORDER BY secret_id").all() as Array<{ secret_id: string }>)
        .map((row) => row.secret_id);
    } finally { database.close(); }
  }

  workerLogs(): string[] { return walk(this.runtime.runtimeRoot).filter((file) => /worker\.(stdout|stderr)\.log$/.test(file)); }
  platformDatabases(): string[] { return walk(this.runtime.runtimeRoot).filter((file) => file.endsWith("platform.sqlite")); }

  async stop(): Promise<void> {
    await this.server.stop();
    servers.delete(this.server);
  }
}

const startStudio = async (runtime: { runtimeRoot: string; database: Database }, options: {
  port?: number; testVaultSetting?: string; environment?: Record<string, string>;
} = {}): Promise<Studio> => {
  const home = tempFolder("home");
  const port = options.port ?? await reserveLoopbackPort();
  const server = await startBuiltTestServer({
    runtimeRoot: runtime.runtimeRoot,
    port,
    timeoutMs: 240_000, // the host is shared: a start under load takes minutes, not seconds
    testVaultSetting: options.testVaultSetting,
    environment: createSanitizedTestEnvironment({
      HOME: home,
      OLLAMA_HOSTS: "http://127.0.0.1:9",
      LMSTUDIO_HOSTS: "http://127.0.0.1:9",
      ANTIGRAVITY_CLI_COMMAND: AGY_CLI,
      RUN_AGY_FAILURE_E2E: "1",
      AGY_FAKE_CASE: "linked_skills",
      ...options.environment,
    }),
  });
  servers.add(server);
  return new Studio(server, runtime);
};

afterAll(async () => {
  writeReceipt();
  for (const server of servers) if (server.child.exitCode === null) server.child.kill("SIGKILL");
  for (const service of fakeServices) await new Promise<void>((resolve) => service.close(() => resolve()));
  for (const target of owned) await removeOwnedTestRuntime(target.runtimeRoot);
  for (const folder of tempFolders) fs.rmSync(folder, { recursive: true, force: true });
}, 60_000);

describe("application configuration through the built Studio server", () => {
  const runtime = makeRuntime("main");
  let studio: Studio;
  let packageRoot = "";
  let packageId = "";
  let applicationId = "";
  let gatedApplicationId = "";
  let gatedPackageRoot = "";
  let fake: Awaited<ReturnType<typeof startFakeService>>;
  const notifications: string[] = [];

  beforeAll(async () => {
    fake = await startFakeService();
    packageRoot = path.join(tempFolder("pkg"), "package");
    buildConfigurationProbePackage({ destination: packageRoot });
    gatedPackageRoot = path.join(tempFolder("gated"), "package");
    buildConfigurationProbePackage({ destination: gatedPackageRoot, applicationId: "gated-probe", fields: GATED_FIELDS });
    studio = await startStudio(runtime);
  }, 300_000);

  afterAll(async () => { await studio?.stop().catch(() => undefined); }, 60_000);

  it("API-20a refuses invalid declarations with the field named, and imports valid packages (AC-001)", async () => {
    const invalid: Array<{ name: string; fields: unknown[]; mention: string }> = [
      { name: "secret-default", fields: [{ key: "apiKey", label: "Key", kind: "secret", default: "dummy-default-in-package" }], mention: "apiKey" },
      { name: "duplicate-key", fields: [{ key: "dup", label: "A", kind: "text" }, { key: "dup", label: "B", kind: "text" }], mention: "dup" },
      { name: "empty-options", fields: [{ key: "pick", label: "Pick", kind: "choice", options: [] }], mention: "pick" },
      { name: "default-not-an-option", fields: [{ key: "tone", label: "Tone", kind: "choice", options: [{ value: "a", label: "A" }], default: "z" }], mention: "tone" },
      { name: "unknown-kind", fields: [{ key: "weird", label: "Weird", kind: "file" }], mention: "weird" },
    ];
    for (const entry of invalid) {
      const root = path.join(tempFolder(entry.name), "package");
      buildConfigurationProbePackage({ destination: root, applicationId: `invalid-${entry.name}`, fields: entry.fields });
      const outcome = await studio.importPackage(root);
      const listed = await studio.applicationIdOf(`invalid-${entry.name}`);
      // Either the import call refuses the package or the package is quarantined: in both cases no runnable application
      // appears and the diagnostic names the field.
      expect(listed, `${entry.name} must not be listed as an application`).toBeUndefined();
      const diagnostic = outcome.error ?? json((await studio.graphql(`{ applicationPackages { packageId issues { message } } }`)).data ?? {});
      expect(diagnostic, `${entry.name} diagnostic`).toContain(entry.mention);
      expect(diagnostic).not.toContain("dummy-default-in-package");
    }

    const first = await studio.importPackage(packageRoot);
    expect(first.ok, first.error).toBe(true);
    packageId = first.packageId!;
    applicationId = first.applicationId!;
    expect(applicationId).toBeTruthy();
    const gated = await studio.importPackage(gatedPackageRoot);
    expect(gated.ok, gated.error).toBe(true);
    gatedApplicationId = (await studio.applicationIdOf("gated-probe"))!;
    expect(gatedApplicationId).toBeTruthy();
  }, 300_000);

  it("API-20b shows the fields in declared order with defaults, and READY when nothing is required (AC-002)", async () => {
    const view = await studio.configuration(applicationId);
    expect(view.status).toBe(200);
    expect(view.body.fields.map((entry: Json) => entry.field.key)).toEqual(["greeting", "draftTone", "platforms", "maxLeads", "verbose", "apiKey"]);
    const states = Object.fromEntries(view.body.fields.map((entry: Json) => [entry.field.key, entry.state]));
    expect(states.greeting).toMatchObject({ kind: "VALUE", source: "DEFAULT", value: "hello" });
    expect(states.platforms).toMatchObject({ kind: "VALUE", source: "DEFAULT", value: ["reddit"] });
    expect(states.maxLeads).toMatchObject({ kind: "VALUE", source: "DEFAULT", value: 10 });
    expect(states.apiKey).toEqual({ kind: "SECRET", secretState: "NOT_SET" });
    expect(view.body.readiness).toEqual({ status: "READY", issues: [] });
  });

  it("API-20c gates a required text and a required secret, refuses invalid values with issues and saves valid ones (AC-002, AC-004)", async () => {
    const before = await studio.configuration(gatedApplicationId);
    expect(before.body.readiness.status).toBe("INCOMPLETE");
    expect(before.body.readiness.issues.map((issue: Json) => [issue.fieldKey, issue.code]).sort()).toEqual([
      ["backupKey", "SECRET_NOT_SET"], ["operator", "REQUIRED_MISSING"],
    ]);
    // pattern mismatch, number out of range, unknown choice, undeclared key: refused, nothing saved
    for (const change of [
      { key: "operator", action: "SET_VALUE", value: "Op3rator!" },
      { key: "maxLeads", action: "SET_VALUE", value: 500 },
      { key: "draftTone", action: "SET_VALUE", value: "sarcastic" },
      { key: "notDeclared", action: "SET_VALUE", value: "x" },
    ]) {
      const refused = await studio.save(gatedApplicationId, [change]);
      expect(refused.status, json(change)).toBe(400);
      expect(refused.body.issues?.length ?? 0).toBeGreaterThan(0);
    }
    const unchanged = await studio.configuration(gatedApplicationId);
    expect(unchanged.body.readiness.issues.length).toBe(2);

    const saved = await studio.save(gatedApplicationId, [
      { key: "operator", action: "SET_VALUE", value: "Ada Lovelace" },
      { key: "maxLeads", action: "SET_VALUE", value: 25 },
      { key: "backupKey", action: "SET_SECRET", secret: SECRET },
    ]);
    expect(saved.status).toBe(200);
    expect(saved.body.readiness).toEqual({ status: "READY", issues: [] });
    const after = await studio.configuration(gatedApplicationId);
    expect(Object.fromEntries(after.body.fields.map((entry: Json) => [entry.field.key, entry.state])).maxLeads)
      .toMatchObject({ source: "SAVED", value: 25 });
    expect(studio.vaultEntryIds().length).toBe(1);
    // reset a value: the default reappears
    const cleared = await studio.save(gatedApplicationId, [{ key: "maxLeads", action: "CLEAR" }]);
    expect(Object.fromEntries(cleared.body.fields.map((entry: Json) => [entry.field.key, entry.state])).maxLeads)
      .toMatchObject({ source: "DEFAULT", value: 10 });
    const others = await vaultRequest<{ owners: Array<{ ownerId: string; secrets: Json[] }> }>(
      studio.server.serverUrl, "/others", "PUT", { kind: "application", ownerId: gatedApplicationId, field: "backupKey", value: SECRET_2 });
    expect(others.owners.find(owner => owner.ownerId === gatedApplicationId)?.secrets).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: "apiKey", state: "not-set" }),
      expect.objectContaining({ field: "backupKey", state: "set", label: "Backup key" }),
    ]));
    expect(occurrences(json(others), SECRET_2)).toBe(0);
    await studio.save(gatedApplicationId, [{ key: "backupKey", action: "CLEAR" }]);
    expect(studio.vaultEntryIds()).toEqual([]);
  }, 60_000); // several saves on a built server: a shared host takes longer than the 5 s default

  it("API-20e the byte search finds a planted value, in plain and JSON-escaped form (search control)", () => {
    const folder = tempFolder("control");
    const planted = `control "quoted" ${SECRET}`;
    fs.writeFileSync(path.join(folder, "plain.log"), `x ${SECRET} y`);
    fs.writeFileSync(path.join(folder, "escaped.json"), JSON.stringify({ v: planted }));
    fs.writeFileSync(path.join(folder, "clean.log"), "nothing here");
    expect(filesHolding([folder], SECRET).map((file) => path.basename(file)).sort()).toEqual(["escaped.json", "plain.log"]);
    expect(filesHolding([folder], planted).map((file) => path.basename(file))).toEqual(["escaped.json"]);
    expect(occurrences(`a ${SECRET} b ${SECRET}`, SECRET)).toBe(2);
    expect(filesHolding([path.join(folder, "clean.log")], SECRET)).toEqual([]);
  });

  it("API-20d takes a secret Not set -> Set -> Set (replaced) -> Not set, and no response or file ever holds the value (AC-003)", async () => {
    const state = async () => (await studio.configuration(applicationId)).body.fields.find((entry: Json) => entry.field.key === "apiKey").state;
    expect(await state()).toEqual({ kind: "SECRET", secretState: "NOT_SET" });
    expect((await studio.save(applicationId, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET }])).status).toBe(200);
    expect(await state()).toEqual({ kind: "SECRET", secretState: "SET" });
    const entries = studio.vaultEntryIds();
    expect(entries.length).toBe(1);
    expect((await studio.save(applicationId, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET_2 }])).status).toBe(200);
    expect(await state()).toEqual({ kind: "SECRET", secretState: "SET" });
    expect(studio.vaultEntryIds().length).toBe(1); // replaced, not accumulated
    expect((await studio.save(applicationId, [{ key: "apiKey", action: "CLEAR" }])).status).toBe(200);
    expect(await state()).toEqual({ kind: "SECRET", secretState: "NOT_SET" });
    expect(studio.vaultEntryIds()).toEqual([]);
    // back to the unique value for the cases that follow
    expect((await studio.save(applicationId, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET }])).status).toBe(200);
    expect(studio.vaultEntryIds().length).toBe(1);
    for (const piece of captured) {
      expect(occurrences(piece.text, SECRET), `${piece.label} holds the secret`).toBe(0);
      expect(occurrences(piece.text, SECRET_2), `${piece.label} holds the rotated secret`).toBe(0);
    }
    expect(filesHolding(studio.dataRoots, SECRET)).toEqual([]);
    expect(filesHolding(studio.dataRoots, SECRET_2)).toEqual([]);
  }, 60_000);

  it("API-21 lets the backend read values, resolve the secret for a fake service, see a later save and a restart, and refuses undeclared and foreign keys (AC-005, QR-002)", async () => {
    const read = await studio.query(applicationId, "readConfiguration");
    expect(read.status).toBe(200);
    expect(read.body.result).toEqual({
      values: { greeting: "hello", draftTone: "friendly", platforms: ["reddit"], maxLeads: 10, verbose: false },
      secrets: { apiKey: "SET" },
    });

    const used = await studio.query(applicationId, "useWithFakeService", { url: fake.url });
    expect(used.status).toBe(200);
    expect(used.body.result.status).toBe(200);
    expect(fake.received.at(-1)).toBe(`Bearer ${SECRET}`); // the service got the exact value; the response did not carry it
    expect(occurrences(json(used.body), SECRET)).toBe(0);

    // a later save is seen by the next read, with no reload
    await studio.save(applicationId, [{ key: "greeting", action: "SET_VALUE", value: "hola" }]);
    expect((await studio.query(applicationId, "readConfiguration")).body.result.values.greeting).toBe("hola");
    // AC-019: replace one field via Others; the next backend read uses the change.
    const others = await vaultRequest<{ owners: Array<{ ownerId: string; secrets: Json[] }> }>(
      studio.server.serverUrl, "/others", "PUT", { kind: "application", ownerId: applicationId, field: "apiKey", value: SECRET_2 });
    expect(others.owners.find(owner => owner.ownerId === applicationId)?.secrets).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: "apiKey", state: "set" }),
    ]));
    for (const value of [SECRET, SECRET_2]) expect(occurrences(json(others), value)).toBe(0);
    await studio.query(applicationId, "useWithFakeService", { url: fake.url });
    expect(fake.received.at(-1)).toBe(`Bearer ${SECRET_2}`);
    await studio.save(applicationId, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET }]);

    // typed, value-free errors
    const undeclared = await studio.query(applicationId, "resolveOutcome", { key: "greeting" });
    expect(undeclared.body.result).toMatchObject({ resolved: false, name: "ApplicationConfigurationError", code: "NOT_DECLARED" });
    const missing = await studio.query(gatedApplicationId, "resolveOutcome", { key: "apiKey" });
    expect(missing.body.result).toMatchObject({ resolved: false, code: "NOT_SET" });
    // another application cannot resolve this application's secret, whatever it is called: the gated application
    // declares the same field name `apiKey` and has none set
    expect(missing.body.result.message).not.toContain(SECRET);
    const ok = await studio.query(applicationId, "resolveOutcome", { key: "apiKey" });
    expect(ok.body.result).toEqual({ resolved: true, length: SECRET.length });

    // restart: the saved secret is still resolvable (RU-5)
    await studio.stop();
    studio = await startStudio(runtime);
    const again = await studio.query(applicationId, "useWithFakeService", { url: fake.url });
    expect(again.status).toBe(200);
    expect(fake.received.at(-1)).toBe(`Bearer ${SECRET}`);
  }, 480_000);

  it("API-22 redacts the value the backend returns, prints, notifies and sends over a WebSocket, in payloads and in every log (AC-006, QR-001)", async () => {
    const pagePath = await studio.pagePath(applicationId);
    const notificationSocket = studio.openSocket(`/ws${pagePath}/backend/notifications`);
    await notificationSocket.opened;
    const routeSocket = studio.openSocket(`/ws${pagePath}/backend/routes/probe`);
    await routeSocket.opened.catch(() => undefined);

    const leaked = await studio.query(applicationId, "leakEverywhere");
    expect(leaked.status).toBe(200);
    const result = leaked.body.result as Json;
    // the exact value is replaced by the marker wherever the application put it: in values, in keys, in nested lists
    expect(result.leaked).toBe(MARK);
    expect(result.text).toBe(`key=${MARK}`);
    expect(result.wrapped).toBe(MARK);
    expect(result.interpolated).toBe(MARK);
    expect(result[MARK]).toBe("as-key");
    expect(result.nested.list).toEqual([MARK, 1, true, null]);
    expect(result.count).toBe(51234);

    routeSocket.socket.send(JSON.stringify({ kind: "text", text: "ping" }));
    await new Promise((resolve) => setTimeout(resolve, 1500));
    notifications.push(...notificationSocket.frames);
    expect(notificationSocket.frames.some((frame) => frame.includes("probe.leak")), "the notification arrived").toBe(true);
    expect(notificationSocket.frames.join("")).toContain(MARK);
    expect(routeSocket.frames.length, "the route frames arrived").toBeGreaterThan(0);
    expect(routeSocket.frames.join("")).toContain(MARK);
    notificationSocket.socket.close();
    routeSocket.socket.close();

    for (const piece of captured) {
      expect(occurrences(piece.text, SECRET), `${piece.label} holds the secret`).toBe(0);
    }
    expect(studio.workerLogs().length, "worker log files exist").toBeGreaterThanOrEqual(2);
    expect(filesHolding(studio.workerLogs(), SECRET)).toEqual([]);
    expect(occurrences(studio.server.output(), SECRET), "server output").toBe(0);
    expect(occurrences(studio.server.output(), SECRET_2), "server output (rotated)").toBe(0);
    // the redaction is visible in the worker's own log: the application did print the value
    const stdout = studio.workerLogs().filter((file) => file.endsWith("stdout.log")).map((file) => fs.readFileSync(file, "utf8")).join("");
    expect(stdout).toContain(MARK);
    const stderr = studio.workerLogs().filter((file) => file.endsWith("stderr.log")).map((file) => fs.readFileSync(file, "utf8")).join("");
    expect(stderr).toContain(MARK);
    note("API-22", {
      capturedPieces: captured.length, piecesHoldingSecret: captured.filter((piece) => occurrences(piece.text, SECRET) > 0).length,
      workerLogFiles: studio.workerLogs().map((file) => path.relative(runtime.runtimeRoot, file)), workerLogFilesHoldingSecret: filesHolding(studio.workerLogs(), SECRET).length,
      serverOutputBytes: studio.server.output().length, serverOutputOccurrences: occurrences(studio.server.output(), SECRET),
      leakResult: result, notificationFrames: notificationSocket.frames.map((frame) => frame.slice(0, 300)), routeFrames: routeSocket.frames.map((frame) => frame.slice(0, 300)),
      workerStdoutLinesWithMarker: linesWith(stdout, MARK), workerStderrLinesWithMarker: linesWith(stderr, MARK),
    });
  }, 120_000);

  it("API-23 keeps the application answering with a one-character and a digits-only secret (AC-006, RU-1)", async () => {
    for (const short of ["1", "1234"]) {
      expect((await studio.save(applicationId, [{ key: "apiKey", action: "SET_SECRET", secret: short }])).status).toBe(200);
      const outcome = await studio.query(applicationId, "resolveOutcome", { key: "apiKey" });
      expect(outcome.status, json(outcome.body)).toBe(200);
      const leak = await studio.query(applicationId, "leakEverywhere");
      expect(leak.status, json(leak.body)).toBe(200);
      expect(leak.body.result.leaked).toBe(MARK);
      // protocol members and numbers are never changed: the count 51234 still arrives as a number
      expect(leak.body.result.count).toBe(51234);
      expect((await studio.query(applicationId, "readConfiguration")).status).toBe(200);
    }
    await studio.save(applicationId, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET }]);
  }, 120_000);

  it("API-25 blocks entry for a saved choice that stopped being an option, refuses a dropped secret field, and a removal then re-import reads Not set with the values kept (AC-004, AC-008)", async () => {
    await studio.save(applicationId, [
      { key: "draftTone", action: "SET_VALUE", value: "direct" },
      { key: "platforms", action: "SET_VALUE", value: ["reddit", "hackernews"] },
    ]);
    // package update: the "direct" option is removed and the apiKey field is dropped
    const manifestPath = path.join(packageRoot, "applications", CONFIGURATION_PROBE_APPLICATION_ID, "application.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Json;
    const original = JSON.stringify(manifest, null, 2);
    manifest.configurationFields = (manifest.configurationFields as Json[])
      .filter((field) => field.key !== "apiKey")
      .map((field) => field.key === "draftTone" ? { ...field, options: [{ value: "friendly", label: "Friendly" }] } : field);
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    const reloaded = await studio.graphql(`mutation($id: String!) { reloadApplicationPackage(packageId: $id) { packageId } }`, { id: packageId });
    expect(reloaded.errors, json(reloaded.errors)).toBeUndefined();

    const blocked = await studio.configuration(applicationId);
    expect(blocked.body.readiness.status).toBe("INCOMPLETE");
    expect(blocked.body.readiness.issues.map((issue: Json) => [issue.fieldKey, issue.code])).toContainEqual(["draftTone", "INVALID_VALUE"]);
    expect(blocked.body.fields.map((entry: Json) => entry.field.key)).not.toContain("apiKey");
    await studio.enter(applicationId);
    const backend = await studio.query(applicationId, "readConfiguration");
    expect(backend.body.result.values.draftTone).toBeNull();
    expect(backend.body.result.secrets).toEqual({});
    const dropped = await studio.query(applicationId, "resolveOutcome", { key: "apiKey" });
    expect(dropped.body.result).toMatchObject({ resolved: false, code: "NOT_DECLARED" });
    expect(studio.vaultEntryIds().length, "the dropped field's entry stays until the package is removed").toBe(1);

    // restore the declarations, then remove the package
    fs.writeFileSync(manifestPath, original);
    await studio.graphql(`mutation($id: String!) { reloadApplicationPackage(packageId: $id) { packageId } }`, { id: packageId });
    expect((await studio.configuration(applicationId)).body.readiness.status).toBe("READY");
    expect(studio.vaultEntryIds().length).toBe(1);

    const removed = await studio.graphql(`mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }`, { id: packageId });
    expect(removed.errors, json(removed.errors)).toBeUndefined();
    expect(studio.vaultEntryIds(), "removal deleted the application's vault entry").toEqual([]);
    expect(await studio.applicationIdOf(CONFIGURATION_PROBE_APPLICATION_ID)).toBeUndefined();

    const reimported = await studio.importPackage(packageRoot);
    expect(reimported.ok, reimported.error).toBe(true);
    const view = await studio.configuration(reimported.applicationId!);
    const states = Object.fromEntries(view.body.fields.map((entry: Json) => [entry.field.key, entry.state]));
    expect(states.apiKey).toEqual({ kind: "SECRET", secretState: "NOT_SET" });
    expect(states.draftTone).toMatchObject({ source: "SAVED", value: "direct" });
    expect(states.platforms).toMatchObject({ source: "SAVED", value: ["reddit", "hackernews"] });
    expect(states.greeting).toMatchObject({ source: "SAVED", value: "hola" });
    applicationId = reimported.applicationId!;
    packageId = reimported.packageId!;
    await studio.save(applicationId, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET }]);
    // The reload that restored the declarations stopped it again, and the removal did not forget that.
    await studio.enter(applicationId);
  }, 480_000);

  it("API-24 an agent run calls the app tool: the model-facing tool result and run memory hold the marker, and no byte of the value is anywhere in the data folder (AC-006, AC-007)", async () => {
    const started = await studio.query(applicationId, "launchProbeRun", {
      launchRequestId: `cfg-run-${randomBytes(4).toString("hex")}`,
      text: `CALL_TOOL:${JSON.stringify({ name: "search_with_key", arguments: {} })}`,
    });
    expect(started.status, json(started.body)).toBe(200);
    const teamRunId = started.body.result.teamRunId as string;
    expect(teamRunId).toBeTruthy();
    // wait until the scripted agent's tool result is in the run's own memory, which is the application's (autobyteus-978)
    const memoryRoot = path.join(runtime.runtimeRoot, "applications", CONFIGURATION_PROBE_APPLICATION_ID, "memory");
    const deadline = Date.now() + 90_000;
    let toolResultSeen = false;
    while (Date.now() < deadline && !toolResultSeen) {
      toolResultSeen = fs.existsSync(memoryRoot) && walk(memoryRoot).some((file) => {
        try { return fs.readFileSync(file, "utf8").includes("searched with key="); } catch { return false; }
      });
      if (!toolResultSeen) await new Promise((resolve) => setTimeout(resolve, 500));
    }
    expect(toolResultSeen, "the tool result reached the run's memory").toBe(true);
    const memoryFiles = walk(memoryRoot).filter((file) => fs.readFileSync(file, "utf8").includes("searched with key="));
    expect(memoryFiles.length, "run memory files that hold the tool result").toBeGreaterThan(0);
    expect(walk(path.join(runtime.runtimeRoot, "memory")).filter((file) => fs.readFileSync(file, "utf8").includes("searched with key="))).toEqual([]);
    for (const file of memoryFiles) {
      const text = fs.readFileSync(file, "utf8");
      expect(text, file).toContain(`searched with key=${MARK}`);
    }
    note("API-24", {
      teamRunId, memoryFiles: memoryFiles.map((file) => path.relative(runtime.runtimeRoot, file)),
      toolResultLines: memoryFiles.flatMap((file) => linesWith(fs.readFileSync(file, "utf8"), "searched with key=", 2).map((line) => `${path.basename(file)}: ${line}`)),
      dataFilesSearched: [...studio.dataRoots, packageRoot].flatMap((root) => walk(root)).length,
    });
    // every byte of the data folder, the database folder and the package
    expect(filesHolding([...studio.dataRoots, packageRoot], SECRET)).toEqual([]);
    expect(filesHolding([...studio.dataRoots, packageRoot], SECRET_2)).toEqual([]);
    expect(occurrences(studio.server.output(), SECRET)).toBe(0);
    for (const piece of captured) expect(occurrences(piece.text, SECRET), `${piece.label}`).toBe(0);
  }, 480_000);
});

describe("application configuration with shared provider keys", () => {
  const runtime = makeRuntime("readonly");
  let packageRoot = "";
  let packageId = "";
  let applicationId = "";

  it("API-26 shared provider keys leave application secrets writable and removable locally", async () => {
    packageRoot = path.join(tempFolder("ro-pkg"), "package");
    buildConfigurationProbePackage({ destination: packageRoot });
    // 1. an own, writable vault: the secret is set and an entry exists
    let studio = await startStudio(runtime);
    const imported = await studio.importPackage(packageRoot);
    expect(imported.ok, imported.error).toBe(true);
    packageId = imported.packageId!;
    applicationId = imported.applicationId!;
    expect((await studio.save(applicationId, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET }])).status).toBe(200);
    expect(studio.vaultEntryIds().length).toBe(1);
    const port = studio.server.port;
    await studio.stop();

    const sharing = await startSharingFixture({ "provider.anthropic.api-key": "synthetic-application-provider" });
    try {
      studio = await startStudio(runtime, { port, testVaultSetting: sharing.address, environment: { HOME: sharing.home } });
      const state = (await studio.configuration(applicationId)).body.fields.find((entry: Json) => entry.field.key === "apiKey").state;
      expect(state.secretState).toBe("SET");
      const replaced = await studio.save(applicationId, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET_2 }]);
      expect(replaced.status).toBe(200);
      expect(occurrences(json(replaced.body), SECRET_2)).toBe(0);
      expect(studio.vaultEntryIds()).toHaveLength(1);
      const removed = await studio.graphql(`mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }`, { id: packageId });
      expect(removed.errors).toBeUndefined();
      expect(await studio.applicationIdOf(CONFIGURATION_PROBE_APPLICATION_ID)).toBeUndefined();
      expect(studio.vaultEntryIds()).toEqual([]);
      await studio.stop();
      for (const value of [SECRET, SECRET_2]) {
        expect(occurrences(studio.server.output(), value)).toBe(0);
        expect(filesHolding(studio.dataRoots, value)).toEqual([]);
      }
    } finally { await sharing.close(); }
  }, 480_000);
});

describe("application configuration with a locked vault", () => {
  const runtime = makeRuntime("locked");

  it("API-28 a locked vault shows the secret Unavailable, blocks a required secret, refuses a save value-free, gives the backend VAULT_UNAVAILABLE, and a removal completes leaving an unreachable entry (AC-003, AC-008)", async () => {
    const packageRoot = path.join(tempFolder("lock-pkg"), "package");
    buildConfigurationProbePackage({ destination: packageRoot, applicationId: "gated-probe", fields: GATED_FIELDS });
    let studio = await startStudio(runtime);
    const imported = await studio.graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
      { input: { sourceKind: "LOCAL_PATH", source: packageRoot } });
    const packageId = (imported.data!.importApplicationPackage as Json[]).find((entry) => entry.applicationCount > 0)!.packageId as string;
    const applicationId = (await studio.applicationIdOf("gated-probe"))!;
    expect((await studio.save(applicationId, [
      { key: "operator", action: "SET_VALUE", value: "Ada Lovelace" },
      { key: "backupKey", action: "SET_SECRET", secret: SECRET },
    ])).status).toBe(200);
    const entriesBefore = studio.vaultEntryIds();
    expect(entriesBefore.length).toBe(1);
    const port = studio.server.port;
    await studio.stop();

    // lock the vault: the root key file is no longer private to its owner
    const keyPath = runtime.database.rootKeyPath;
    fs.chmodSync(keyPath, 0o644);
    studio = await startStudio(runtime, { port });
    const status = await studio.graphql("{ getSecretVaultStatus { health instructionCode } }");
    expect(status.data!.getSecretVaultStatus.health, json(status)).not.toBe("READY");

    const view = await studio.configuration(applicationId);
    expect(view.status, json(view.body)).toBe(200);
    const backupKey = view.body.fields.find((entry: Json) => entry.field.key === "backupKey").state;
    expect(backupKey).toEqual({ kind: "SECRET", secretState: "UNAVAILABLE" });
    expect(view.body.readiness.status).toBe("INCOMPLETE");
    expect(view.body.readiness.issues.map((issue: Json) => [issue.fieldKey, issue.code])).toContainEqual(["backupKey", "SECRET_UNAVAILABLE"]);

    const refused = await studio.save(applicationId, [{ key: "backupKey", action: "SET_SECRET", secret: SECRET_2 }]);
    expect(refused.status, json(refused.body)).toBe(409);
    expect(refused.body.code).toBe("VAULT_UNAVAILABLE");
    expect(occurrences(json(refused.body), SECRET_2)).toBe(0);

    const backend = await studio.query(applicationId, "readConfiguration");
    expect(backend.status, json(backend.body)).toBe(200);
    expect(backend.body.result.secrets).toEqual({ apiKey: "NOT_SET", backupKey: "UNAVAILABLE" }); // a field that never had a reference needs no vault call
    const resolved = await studio.query(applicationId, "resolveOutcome", { key: "backupKey" });
    expect(resolved.body.result).toMatchObject({ resolved: false, name: "ApplicationConfigurationError", code: "VAULT_UNAVAILABLE" });

    const removed = await studio.graphql(`mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }`, { id: packageId });
    expect(removed.errors, json(removed.errors)).toBeUndefined();
    expect(await studio.applicationIdOf("gated-probe")).toBeUndefined();
    const output = studio.server.output();
    expect(output, "the removal warns value-free").toMatch(/Could not remove application configuration secret app-config\.[0-9a-f-]+ from the vault \(([A-Z_]+)\); it is left unreferenced\./);
    expect(occurrences(output, SECRET)).toBe(0);
    expect(occurrences(output, SECRET_2)).toBe(0);
    note("API-28", {
      vaultHealth: status.data!.getSecretVaultStatus, secretState: backupKey, readinessIssues: view.body.readiness.issues,
      refusedStatus: refused.status, refusedBody: refused.body, backendSecrets: backend.body.result.secrets, resolveOutcome: resolved.body.result,
      removalWarningLines: linesWith(output, "Could not remove application configuration secret"),
    });
    await studio.stop();

    // unlocked again: the entry is still in the vault (the removal could not reach it) and no application references it
    fs.chmodSync(keyPath, 0o600);
    studio = await startStudio(runtime, { port });
    expect(studio.vaultEntryIds().length, "the unreachable entry stays in the vault").toBe(1);
    const again = await studio.importPackage(packageRoot);
    expect(again.ok, again.error).toBe(true);
    const reimportedId = (await studio.applicationIdOf("gated-probe"))!;
    const reimported = await studio.configuration(reimportedId);
    expect(reimported.body.fields.find((entry: Json) => entry.field.key === "backupKey").state).toEqual({ kind: "SECRET", secretState: "NOT_SET" });
    expect(filesHolding([runtime.runtimeRoot, path.dirname(runtime.database.databasePath)], SECRET)).toEqual([]);
    await studio.stop();
  }, 600_000);
});

describe("secrets of gone applications (autobyteus-39 AC-010…AC-012)", () => {
  const runtime = makeRuntime("gone");

  /** Every configuration row of every application's platform.sqlite (field key, value JSON, vault reference). */
  const configurationRows = (studio: Studio) => studio.platformDatabases().flatMap((file) => {
    const database = new DatabaseSync(file, { readOnly: true });
    try {
      return database.prepare("SELECT field_key, value_json, vault_secret_id FROM __autobyteus_application_configuration_values").all() as
        Array<{ field_key: string; value_json: string | null; vault_secret_id: string | null }>;
    } catch { return []; } finally { database.close(); }
  });

  it("API-29 an invalid application keeps its secret, a gone one loses it on reload, and a package removal takes both (AC-010, AC-011, AC-012)", async () => {
    const packageRoot = path.join(tempFolder("gone-pkg"), "package");
    buildConfigurationProbePackage({ destination: packageRoot, applicationId: "gone-a" });
    buildConfigurationProbePackage({ destination: packageRoot, applicationId: "gone-b" });
    const manifestA = path.join(packageRoot, "applications", "gone-a", "application.json");
    const validManifestA = fs.readFileSync(manifestA, "utf8");
    const invalidManifestA = JSON.stringify({
      ...JSON.parse(validManifestA),
      configurationFields: [...FIELDS, { key: "badDefault", label: "Bad", kind: "secret", default: "dummy-default-in-package" }],
    }, null, 2);

    const studio = await startStudio(runtime);
    const imported = await studio.importPackage(packageRoot);
    expect(imported.ok, imported.error).toBe(true);
    const packageId = imported.packageId!;
    const a = (await studio.applicationIdOf("gone-a"))!;
    const b = (await studio.applicationIdOf("gone-b"))!;
    expect(a && b).toBeTruthy();
    expect((await studio.save(a, [{ key: "greeting", action: "SET_VALUE", value: "kept-a" }, { key: "apiKey", action: "SET_SECRET", secret: SECRET }])).status).toBe(200);
    expect((await studio.save(b, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET_2 }])).status).toBe(200);
    expect(studio.vaultEntryIds()).toHaveLength(2);
    const reloadPackage = async () => {
      const reloaded = await studio.graphql("mutation($id: String!) { reloadApplicationPackage(packageId: $id) { packageId } }", { id: packageId });
      expect(reloaded.errors, json(reloaded.errors)).toBeUndefined();
    };
    const secretState = async (id: string) => (await studio.configuration(id)).body.fields
      .find((entry: Json) => entry.field.key === "apiKey")?.state;

    // AC-011: A's manifest is present but invalid. A is invalid, not gone: its entry stays through a package reload
    // and a single-application reload.
    fs.writeFileSync(manifestA, invalidManifestA);
    await reloadPackage();
    expect(await studio.applicationIdOf("gone-a"), "the invalid A is not listed").toBeUndefined();
    expect(studio.vaultEntryIds()).toHaveLength(2);
    const singleReload = await studio.rest("POST", `/applications/${encodeURIComponent(a)}/backend/reload`);
    note("API-29", { invalidSingleReloadStatus: singleReload.status });
    expect(studio.vaultEntryIds(), "a single-application reload of the invalid A keeps its entry").toHaveLength(2);
    fs.writeFileSync(manifestA, validManifestA);
    await reloadPackage();
    expect(await studio.applicationIdOf("gone-a")).toBe(a);
    expect(await secretState(a)).toEqual({ kind: "SECRET", secretState: "SET" });
    expect((await studio.query(a, "resolveOutcome", { key: "apiKey" })).body.result).toEqual({ resolved: true, length: SECRET.length });

    // AC-010: A's application.json is removed (the folder stays): A is gone. The reload removes A's entry and secret
    // row, keeps A's value row, and B's secret still resolves.
    fs.rmSync(manifestA);
    await reloadPackage();
    expect(await studio.applicationIdOf("gone-a")).toBeUndefined();
    expect(studio.vaultEntryIds()).toHaveLength(1);
    const rows = configurationRows(studio);
    expect(rows.filter((row) => row.field_key === "apiKey").map((row) => row.vault_secret_id)).toEqual(studio.vaultEntryIds());
    expect(rows.some((row) => row.field_key === "greeting" && row.value_json === JSON.stringify("kept-a")), "A's value row stays").toBe(true);
    expect((await studio.query(b, "resolveOutcome", { key: "apiKey" })).body.result).toEqual({ resolved: true, length: SECRET_2.length });

    // Back again: A reads Not set with its value kept; a new secret is saved.
    fs.writeFileSync(manifestA, validManifestA);
    await reloadPackage();
    expect(await secretState(a)).toEqual({ kind: "SECRET", secretState: "NOT_SET" });
    expect((await studio.configuration(a)).body.fields.find((entry: Json) => entry.field.key === "greeting").state).toMatchObject({ source: "SAVED", value: "kept-a" });
    expect((await studio.save(a, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET }])).status).toBe(200);
    expect(studio.vaultEntryIds()).toHaveLength(2);

    // AC-012: A is invalid in the live catalog; removing the package removes A's and B's entries.
    fs.writeFileSync(manifestA, invalidManifestA);
    await reloadPackage();
    expect(studio.vaultEntryIds()).toHaveLength(2);
    const removed = await studio.graphql("mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }", { id: packageId });
    expect(removed.errors, json(removed.errors)).toBeUndefined();
    expect(studio.vaultEntryIds()).toEqual([]);
    expect(configurationRows(studio).filter((row) => row.vault_secret_id !== null)).toEqual([]);

    const output = studio.server.output();
    expect(occurrences(output, SECRET)).toBe(0);
    expect(occurrences(output, SECRET_2)).toBe(0);
    for (const piece of captured) expect(occurrences(piece.text, SECRET), piece.label).toBe(0);
    await studio.stop();
    expect(filesHolding([runtime.runtimeRoot, path.dirname(runtime.database.databasePath), packageRoot], SECRET)).toEqual([]);
  }, 900_000);

  it("API-31 a deleted application folder is gone (package reload and single-application reload), while a package folder that is gone refuses the reload and keeps the secrets until Remove (AC-010, MP-B01, MP-B02)", async () => {
    const packageRoot = path.join(tempFolder("gone-folders"), "package");
    for (const id of ["gone-c", "gone-d", "gone-e"]) buildConfigurationProbePackage({ destination: packageRoot, applicationId: id });
    const studio = await startStudio(runtime);
    const imported = await studio.importPackage(packageRoot);
    expect(imported.ok, imported.error).toBe(true);
    const packageId = imported.packageId!;
    const [c, d, e] = await Promise.all(["gone-c", "gone-d", "gone-e"].map(async (id) => (await studio.applicationIdOf(id))!));
    expect(c && d && e).toBeTruthy();
    for (const [id, secret] of [[c, SECRET], [d, SECRET_2], [e, `${SECRET}-e`]] as const) {
      expect((await studio.save(id, [{ key: "greeting", action: "SET_VALUE", value: `kept-${secret.slice(-3)}` }, { key: "apiKey", action: "SET_SECRET", secret }])).status).toBe(200);
    }
    expect(studio.vaultEntryIds()).toHaveLength(3);
    const reloadPackage = () => studio.graphql("mutation($id: String!) { reloadApplicationPackage(packageId: $id) { packageId } }", { id: packageId });
    // (the storage of API-29's applications stays on this runtime, so the value rows are compared with their count now)
    const greetingRows = () => configurationRows(studio).filter((row) => row.field_key === "greeting").length;
    const greetingRowsBefore = greetingRows();

    // The whole folder of C is deleted from the local package and the package is reloaded: C is gone, D's and E's secrets stay.
    fs.rmSync(path.join(packageRoot, "applications", "gone-c"), { recursive: true });
    const reloaded = await reloadPackage();
    expect(reloaded.errors, json(reloaded.errors)).toBeUndefined();
    expect(await studio.applicationIdOf("gone-c")).toBeUndefined();
    expect(studio.vaultEntryIds(), "C's entry is gone").toHaveLength(2);
    expect(greetingRows(), "the value rows stay").toBe(greetingRowsBefore);
    expect((await studio.query(d, "resolveOutcome", { key: "apiKey" })).body.result).toEqual({ resolved: true, length: SECRET_2.length });
    expect((await studio.query(e, "resolveOutcome", { key: "apiKey" })).body.result).toEqual({ resolved: true, length: `${SECRET}-e`.length });

    // D's folder is deleted and only D is reloaded (the in-app "Reload application" path): D is gone, E's secret stays.
    fs.rmSync(path.join(packageRoot, "applications", "gone-d"), { recursive: true });
    const single = await studio.rest("POST", `/applications/${encodeURIComponent(d)}/backend/reload`);
    note("API-31a", { singleReloadOfADeletedApplicationStatus: single.status });
    expect(studio.vaultEntryIds(), `a single-application reload of a deleted application: ${single.status} ${json(single.body)}`).toHaveLength(1);
    expect((await studio.query(e, "resolveOutcome", { key: "apiKey" })).body.result).toEqual({ resolved: true, length: `${SECRET}-e`.length });

    // The package folder itself is gone: Reload names it and changes nothing (autobyteus-162); Remove takes the secrets.
    fs.rmSync(packageRoot, { recursive: true, force: true });
    const rootGone = await reloadPackage();
    expect(rootGone.errors?.map((entry) => entry.message)).toEqual([`There is no file or folder at ${packageRoot} on this node.`]);
    const singleRootGone = await studio.rest("POST", `/applications/${encodeURIComponent(e)}/backend/reload`);
    expect(singleRootGone).toMatchObject({ status: 409, body: { detail: `There is no file or folder at ${packageRoot} on this node.` } });
    expect(studio.vaultEntryIds(), "E's entry stays").toHaveLength(1);
    const removed = await studio.graphql("mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }", { id: packageId });
    expect(removed.errors, json(removed.errors)).toBeUndefined();
    expect(studio.vaultEntryIds()).toEqual([]);

    const output = studio.server.output();
    for (const value of [SECRET, SECRET_2, `${SECRET}-e`]) expect(occurrences(output, value)).toBe(0);
    await studio.stop();
  }, 900_000);
});
