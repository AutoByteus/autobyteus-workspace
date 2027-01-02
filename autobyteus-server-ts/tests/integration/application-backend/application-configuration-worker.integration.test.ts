/**
 * Application configuration through a REAL child worker (autobyteus-37): a fixture backend
 * (`tests/fixtures/application-configuration/configuration-probe-backend.mjs`) reads its configuration, resolves its
 * secret and, on purpose, mishandles it through every outbound path.
 *
 * Needs the server build (`pnpm -C autobyteus-server-ts test:integration:prepare`): the worker runs from `dist`.
 * Values: dummy only.
 *
 * Purpose:
 * - AC-005: a query reads the saved values and the secret state, and sees a later save on its next read without a
 *   reload; a handler calls a fake external HTTP service with the exact secret; NOT_SET and NOT_DECLARED are typed
 *   and value-free; another application cannot resolve this one's secret;
 * - AC-006/AC-007: the secret returned or printed by the app (query result, agent tool result, notification,
 *   WebSocket message, console.log/error, direct writes) arrives only as the redaction marker; `worker.stdout.log`,
 *   `worker.stderr.log` and every file under the application's data folder hold no occurrence of the value;
 * - autobyteus-810 (QR-002): a handler error whose message holds the value reaches the caller and the worker log's
 *   stack report only as the marker;
 * - digits-only and one-character secrets leave every frame valid and routable (the query still answers).
 */
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { initializePrisma, shutdownPrisma } from "repository_prisma";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { parseApplicationConfigurationFields } from "@autobyteus/application-sdk-contracts";
import type { ApplicationBundle } from "../../../src/application-bundles/domain/models.js";
import { ApplicationAgentToolWorkerInvoker } from "../../../src/application-agent-tools/services/application-agent-tool-worker-invoker.js";
import { ApplicationDatabaseLocation } from "../../../src/config/application-database-location.js";
import { SecretVaultBootstrap } from "../../../src/secret-management/bootstrap/secret-vault-bootstrap.js";
import { SecretVaultRepository } from "../../../src/secret-management/persistence/secret-vault-repository.js";
import { createVaultOwners, type VaultOwners } from "../../../src/secret-management/vault-owners.js";
import type { SecretManagementService } from "../../../src/secret-management/services/secret-management-service.js";
import type { ApplicationStorageLifecycleService } from "../../../src/application-storage/services/application-storage-lifecycle-service.js";
import { ApplicationConfigurationSecrets } from "../../../src/application-platform/configuration/application-configuration-secrets.js";
import { ApplicationConfigurationService } from "../../../src/application-platform/configuration/application-configuration-service.js";
import { ApplicationConfigurationValueStore } from "../../../src/application-platform/configuration/application-configuration-value-store.js";
import { createApplicationEngineTestRuntime } from "./application-engine-test-runtime.js";
import { createTestApplicationStorage, type TestApplicationStorage } from "../../helpers/application-storage-composition.js";

const VAULT_TABLES = `
  CREATE TABLE secret_entries (secret_id TEXT NOT NULL PRIMARY KEY, nonce BLOB NOT NULL CHECK (length(nonce) = 12), ciphertext BLOB NOT NULL, authentication_tag BLOB NOT NULL CHECK (length(authentication_tag) = 16));
  CREATE TABLE secret_encryption_metadata (singleton_id INTEGER NOT NULL PRIMARY KEY CHECK (singleton_id = 1), encryption_domain_id BLOB NOT NULL UNIQUE CHECK (length(encryption_domain_id) = 16), encryption_format_version INTEGER NOT NULL, verifier_nonce BLOB NOT NULL CHECK (length(verifier_nonce) = 12), verifier_ciphertext BLOB NOT NULL, verifier_authentication_tag BLOB NOT NULL CHECK (length(verifier_authentication_tag) = 16));`;

const APP = "pkg::configuration-probe";
const OTHER_APP = "pkg::other-probe";
const TOOL = "search_with_key";
const SECRET = "dummy-probe-secret-7f3a9c-unique";
const MARK = "<redacted-secret>";
const FIXTURE = path.resolve(import.meta.dirname, "../../fixtures/application-configuration/configuration-probe-backend.mjs");

const FIXTURE_MANIFEST = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../../fixtures/application-configuration/application.json"), "utf8"));
/** The fixture application's declarations: every kind (text, choice, multiChoice, number, boolean, secret). */
const FIELDS = parseApplicationConfigurationFields(FIXTURE_MANIFEST.configurationFields);
const DEFAULT_VALUES = { greeting: "hello", draftTone: "friendly", platforms: ["reddit"], maxLeads: 10, verbose: false };

const bundleOf = (id: string, applicationRootPath: string): ApplicationBundle => ({
  id,
  projectFolder: null, localApplicationId: id.split("::")[1]!,
  packageId: "pkg",
  name: "Configuration Probe",
  description: "Application configuration fixture",
  translations: null,
  iconAssetPath: null,
  bundleResources: [],
  executionResourceSlots: [],
  writable: true,
  applicationRootPath,
  packageRootPath: path.dirname(path.dirname(applicationRootPath)),
  localAgentIds: ["agent"],
  localTeamIds: [],
  agentTools: [{
    name: TOOL,
    description: "Searches with the configured key.",
    inputSchema: { type: "object", properties: {}, required: [] },
  }],
  configurationFields: FIELDS,
  requiredExtensions: [],
  entryHtmlRelativePath: "ui/index.html",
  iconRelativePath: null,
  backend: {
    manifestPath: path.join(applicationRootPath, "backend", "bundle.json"),
    manifestRelativePath: "backend/bundle.json",
    entryModulePath: path.join(applicationRootPath, "backend", "dist", "entry.mjs"),
    entryModuleRelativePath: "backend/dist/entry.mjs",
    moduleFormat: "esm",
    distribution: "self-contained",
    targetRuntime: { engine: "node", semver: ">=22 <23" },
    sdkCompatibility: { backendDefinitionContractVersion: "7", frontendSdkContractVersion: "7" },
    supportedExposures: {
      queries: true, commands: false, routes: false, graphql: false, notifications: true, eventHandlers: false, webSockets: true,
    },
    migrationsDirPath: null, migrationsDirRelativePath: null, assetsDirPath: null, assetsDirRelativePath: null,
  },
});

const walkFiles = async (root: string): Promise<string[]> => {
  const entries = await fs.readdir(root, { withFileTypes: true }).catch(() => []);
  const nested = await Promise.all(entries.map(async (entry) => {
    const full = path.join(root, entry.name);
    return entry.isDirectory() ? walkFiles(full) : [full];
  }));
  return nested.flat();
};

const fakeSocket = () => {
  const emitter = new EventEmitter();
  const received: string[] = [];
  let closed = false;
  return {
    received,
    isClosed: () => closed,
    emit: (event: string, ...args: unknown[]) => emitter.emit(event, ...args),
    socket: {
      send: (data: string | Uint8Array) => { received.push(typeof data === "string" ? data : Buffer.from(data).toString("utf8")); },
      close: () => { closed = true; },
      on: (event: string, listener: (...args: unknown[]) => void) => { emitter.on(event, listener); },
    },
  };
};

const waitFor = async (predicate: () => boolean, label: string): Promise<void> => {
  const deadline = Date.now() + 10_000;
  while (!predicate()) {
    if (Date.now() >= deadline) throw new Error(`Timed out waiting for ${label}.`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

describe("application configuration through a real worker", () => {
  let vaultDir = "";
  let tempRoot = "";
  let owners: VaultOwners;
  let vault: SecretManagementService;
  let service: ApplicationConfigurationService;
  let runtime: ReturnType<typeof createApplicationEngineTestRuntime> | null;
  let storageLifecycleService: ApplicationStorageLifecycleService;
  let storage: TestApplicationStorage;
  let fakeService: http.Server;
  let fakeServiceAuthorization: string[];
  let fakeServiceUrl: string;

  beforeAll(async () => {
    vaultDir = await fs.mkdtemp(path.join(os.tmpdir(), "app-config-vault-"));
    const location = ApplicationDatabaseLocation.fromConfiguredFileUrl("file:application.db", vaultDir);
    const db = new DatabaseSync(location.databasePath);
    db.exec(VAULT_TABLES);
    db.close();
    await initializePrisma({ datasourceUrl: location.databaseUrl });
    const repository = new SecretVaultRepository();
    const boot = await new SecretVaultBootstrap(location, repository).initializeOrVerify();
    owners = createVaultOwners(repository, boot);
    vault = owners.service;
    fakeServiceAuthorization = [];
    fakeService = http.createServer((request, response) => {
      fakeServiceAuthorization.push(String(request.headers.authorization));
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify({ ok: true }));
    });
    await new Promise<void>((resolve) => fakeService.listen(0, "127.0.0.1", resolve));
    fakeServiceUrl = `http://127.0.0.1:${(fakeService.address() as { port: number }).port}/search`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => fakeService.close(() => resolve()));
    owners.entries.close();
    await shutdownPrisma();
    await fs.rm(vaultDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "app-config-worker-"));
    const bundles = new Map<string, ApplicationBundle>();
    for (const id of [APP, OTHER_APP]) {
      const root = path.join(tempRoot, "bundle", "applications", id.split("::")[1]!);
      await fs.mkdir(path.join(root, "backend", "dist"), { recursive: true });
      await fs.mkdir(path.join(root, "ui"), { recursive: true });
      await fs.copyFile(FIXTURE, path.join(root, "backend", "dist", "entry.mjs"));
      bundles.set(id, bundleOf(id, root));
    }
    const bundleService = { getApplicationById: vi.fn(async (id: string) => bundles.get(id) ?? null) };
    storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot } as never,
      applicationBundleService: bundleService as never,
    });
    storageLifecycleService = storage.storageLifecycleService;
    service = new ApplicationConfigurationService({
      bundleService: bundleService as never,
      store: new ApplicationConfigurationValueStore({
        platformStateStore: storage.platformStateStore,
      }),
      secrets: new ApplicationConfigurationSecrets(() => vault),
    });
    runtime = createApplicationEngineTestRuntime({
      applicationBundleService: bundleService as never,
      storageLifecycleService,
      applicationConfiguration: service,
    });
    fakeServiceAuthorization.length = 0;
  });

  afterEach(async () => {
    if (runtime) {
      await runtime.engineLauncher.stop(APP).catch(() => undefined);
      await runtime.engineLauncher.stop(OTHER_APP).catch(() => undefined);
      runtime.backendGateway.dispose();
    }
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const query = (queryName: string, input: unknown = {}, applicationId = APP) =>
    runtime!.backendGateway.invokeApplicationQuery(applicationId, queryName, null, input);

  it("AC-005: the backend reads values and secret state, sees a later save on its next read, and calls a service with the exact secret", async () => {
    await expect(query("readConfiguration")).resolves.toEqual({
      values: DEFAULT_VALUES,
      secrets: { apiKey: "NOT_SET" },
    });
    await expect(query("resolveOutcome", { key: "apiKey" })).resolves.toMatchObject({
      resolved: false, name: "ApplicationConfigurationError", code: "NOT_SET",
    });
    await expect(query("resolveOutcome", { key: "greeting" })).resolves.toMatchObject({ resolved: false, code: "NOT_DECLARED" });
    await expect(query("resolveOutcome", { key: "nope" })).resolves.toMatchObject({ resolved: false, code: "NOT_DECLARED" });

    await service.saveChanges(APP, [
      { key: "greeting", action: "SET_VALUE", value: "hi" },
      { key: "platforms", action: "SET_VALUE", value: ["reddit", "hackernews"] },
      { key: "verbose", action: "SET_VALUE", value: true },
      { key: "apiKey", action: "SET_SECRET", secret: SECRET },
    ]);

    await expect(query("readConfiguration")).resolves.toEqual({
      values: { ...DEFAULT_VALUES, greeting: "hi", platforms: ["reddit", "hackernews"], verbose: true },
      secrets: { apiKey: "SET" },
    });
    await expect(query("useWithFakeService", { url: fakeServiceUrl })).resolves.toEqual({ status: 200, body: { ok: true } });
    expect(fakeServiceAuthorization).toEqual([`Bearer ${SECRET}`]);
    await expect(query("resolveOutcome", { key: "apiKey" })).resolves.toEqual({ resolved: true, length: SECRET.length });
    // Another application, same declarations, its own rows: it cannot reach this application's entry.
    await expect(query("resolveOutcome", { key: "apiKey" }, OTHER_APP)).resolves.toMatchObject({ resolved: false, code: "NOT_SET" });
  });

  it("AC-006/AC-007: a careless backend leaks the value through every outbound path and only the marker arrives", async () => {
    await service.saveChanges(APP, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET }]);
    const notifications: string[] = [];
    runtime!.notificationHub.connect(APP, { send: (data) => { notifications.push(data); }, close: () => undefined });

    const result = await query("leakEverywhere") as Record<string, unknown>;
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(result).toEqual({
      leaked: MARK, text: `key=${MARK}`, wrapped: MARK, interpolated: MARK,
      [MARK]: "as-key", nested: { list: [MARK, 1, true, null] }, count: 51234,
    });
    expect(JSON.stringify(result)).not.toContain(SECRET);
    const published = notifications.filter((data) => data.includes("probe.leak"));
    expect(published).toHaveLength(1);
    expect(published[0]).not.toContain(SECRET);
    expect(published[0]).toContain(MARK);

    const invoker = new ApplicationAgentToolWorkerInvoker({ controller: runtime!.engineController, launcher: runtime!.engineLauncher });
    const toolResult = await invoker.invoke({
      applicationId: APP, toolName: TOOL, arguments: {},
      caller: { applicationId: APP, bindingId: "b", agentRunId: "r" },
    });
    expect(toolResult).toEqual({ content: [{ type: "text", text: `searched with key=${MARK}` }] });

    const ws = fakeSocket();
    runtime!.backendGateway.connectApplicationWebSocket({
      applicationId: APP,
      request: { path: "/probe", query: {}, headers: {}, params: {} } as never,
      socket: ws.socket,
    });
    await waitFor(() => ws.received.length >= 2, "the WebSocket to open");
    ws.emit("message", Buffer.from("ping"), false);
    await waitFor(() => ws.received.some((frame) => frame.startsWith("echo:")), "the WebSocket echo");
    expect(ws.received.join("\n")).not.toContain(SECRET);
    expect(ws.received.join("\n")).toContain(MARK);
    ws.emit("close", 1000, "done");

    await runtime!.engineLauncher.stop(APP);
    const layout = storage.layoutOf(APP);
    const stdoutLog = await fs.readFile(layout.workerStdoutLogPath, "utf8");
    const stderrLog = await fs.readFile(layout.workerStderrLogPath, "utf8");
    expect(stdoutLog).toContain(MARK);
    expect(stderrLog).toContain(MARK);
    for (const text of [stdoutLog, stderrLog]) expect(text).not.toContain(SECRET);

    // AC-007: no occurrence anywhere under the data folder (platform.sqlite, app database, logs, runtime).
    for (const file of await walkFiles(tempRoot)) {
      const bytes = await fs.readFile(file);
      expect(bytes.includes(Buffer.from(SECRET)), file).toBe(false);
    }
    expect((await fs.readFile(path.join(vaultDir, "application.db"))).includes(Buffer.from(SECRET))).toBe(false);
  });

  it("QR-002: a handler error carrying the value is answered and reported with the marker only", async () => {
    await service.saveChanges(APP, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET }]);

    const refusal = await query("throwWithSecret").catch((error: unknown) => error);

    expect((refusal as Error).message).toContain(`upstream refused key=${MARK}`);
    expect((refusal as Error).message).not.toContain(SECRET);
    await runtime!.engineLauncher.stop(APP);
    const stderrLog = await fs.readFile(storage.layoutOf(APP).workerStderrLogPath, "utf8");
    expect(stderrLog).toContain(`Application backend request invokeApplicationQuery failed:\nError: upstream refused key=${MARK}`);
    expect(stderrLog).not.toContain(SECRET);
  });

  it.each(["1", "1234"])("a %s secret keeps every frame valid and routable: queries still answer, strings are redacted", async (secret) => {
    await service.saveChanges(APP, [{ key: "apiKey", action: "SET_SECRET", secret }]);

    const result = await query("leakEverywhere") as Record<string, unknown>;

    expect(result.leaked).toBe(MARK);
    expect(result.count).toBe(51234);
    expect(result.nested).toEqual({ list: [MARK, 1, true, null] });
    await expect(query("readConfiguration")).resolves.toMatchObject({ secrets: { apiKey: "SET" } });
    await expect(query("resolveOutcome", { key: "apiKey" })).resolves.toEqual({ resolved: true, length: secret.length });
  });
});
