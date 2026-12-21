/**
 * Application configuration (autobyteus-37), through `ApplicationConfigurationService` with the real vault
 * (`SecretManagementService` over a one-database vault), the real per-application `platform.sqlite` and the real
 * `ApplicationStorageLifecycleService`; only the catalog (`getApplicationById`) is a stand-in.
 *
 * Purpose (lifted from the contract prototype walks W2-W8):
 * - first visit: defaults, REQUIRED_MISSING for required fields, an optional secret does not block;
 * - save: invalid values, a plain value for a secret and an undeclared key are refused before anything is written;
 *   a secret is stored only as a vault reference (platform.sqlite and the app database hold no value);
 * - backend: read gives values + secret states, resolve gives the exact value; undeclared/non-secret keys are
 *   NOT_DECLARED; another application cannot reach the entry;
 * - rotate removes the old entry; clear makes the secret NOT_SET; a failed save leaves no new entry;
 * - a phone's save (autobyteus-781): setting or clearing a secret refuses the whole save and writes nothing; values save;
 * - package update: an option removed makes the saved value invalid (backend sees null); a dropped secret field is
 *   NOT_DECLARED;
 * - removal of an application that has left the catalog: entries and secret rows gone, value rows kept; a closed
 *   vault: the removal completes and the entry stays unreferenced.
 * Command: env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" pnpm -C autobyteus-server-ts exec vitest run tests/integration/application-configuration
 * Values: dummy only.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { initializePrisma, shutdownPrisma } from "repository_prisma";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { secretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import {
  ApplicationConfigurationError,
  parseApplicationConfigurationFields,
  type ApplicationConfigurationFieldDeclaration,
} from "@autobyteus/application-sdk-contracts";
import { ApplicationDatabaseLocation } from "../../../src/config/application-database-location.js";
import { SecretVaultBootstrap } from "../../../src/secret-management/bootstrap/secret-vault-bootstrap.js";
import { SecretVaultRepository } from "../../../src/secret-management/persistence/secret-vault-repository.js";
import { createVaultOwners, type VaultOwners } from "../../../src/secret-management/vault-owners.js";
import type { SecretManagementService } from "../../../src/secret-management/services/secret-management-service.js";
import type { ApplicationStorageLifecycleService } from "../../../src/application-storage/services/application-storage-lifecycle-service.js";
import {
  ApplicationConfigurationChangeError,
  ApplicationConfigurationService,
  ApplicationSecretOwnerOnlyError,
} from "../../../src/application-platform/configuration/application-configuration-service.js";
import { ApplicationConfigurationSecrets } from "../../../src/application-platform/configuration/application-configuration-secrets.js";
import { ApplicationConfigurationValueStore } from "../../../src/application-platform/configuration/application-configuration-value-store.js";
import { createTestApplicationStorage, type TestApplicationStorage } from "../../helpers/application-storage-composition.js";

const VAULT_TABLES = `
  CREATE TABLE secret_entries (secret_id TEXT NOT NULL PRIMARY KEY, nonce BLOB NOT NULL CHECK (length(nonce) = 12), ciphertext BLOB NOT NULL, authentication_tag BLOB NOT NULL CHECK (length(authentication_tag) = 16));
  CREATE TABLE secret_encryption_metadata (singleton_id INTEGER NOT NULL PRIMARY KEY CHECK (singleton_id = 1), encryption_domain_id BLOB NOT NULL UNIQUE CHECK (length(encryption_domain_id) = 16), encryption_format_version INTEGER NOT NULL, verifier_nonce BLOB NOT NULL CHECK (length(verifier_nonce) = 12), verifier_ciphertext BLOB NOT NULL, verifier_authentication_tag BLOB NOT NULL CHECK (length(verifier_authentication_tag) = 16));`;

const LEAD_RADAR = parseApplicationConfigurationFields([
  { key: "disclosureName", label: "Your name", kind: "text", required: true, maxLength: 80 },
  { key: "disclosureRole", label: "Your role", kind: "text", required: true, maxLength: 80 },
  { key: "draftTone", label: "Draft tone", kind: "choice", default: "friendly", options: [{ value: "friendly", label: "Friendly" }, { value: "direct", label: "Direct" }] },
  { key: "platforms", label: "Platforms", kind: "multiChoice", default: ["reddit"], options: [{ value: "reddit", label: "Reddit" }, { value: "hackernews", label: "Hacker News" }, { value: "x", label: "X" }] },
  { key: "maxLeads", label: "Maximum leads", kind: "number", integer: true, min: 1, max: 50, default: 10 },
  { key: "tavilyApiKey", label: "Tavily API key", kind: "secret" },
]);
const REQUIRED_SECRET = parseApplicationConfigurationFields([{ key: "crmKey", label: "CRM key", kind: "secret", required: true }]);

const APP = "pkg::lead-radar";
const OTHER_APP = "pkg::other-app";
const SECRET = 'tvly-dummy-"quoted"\\slash-7f3a9c';
const SECRET_2 = "tvly-dummy-rotated-0b8e44";

describe("ApplicationConfigurationService (real vault and platform.sqlite)", () => {
  let dir = "";
  let repository: SecretVaultRepository;
  let owners: VaultOwners;
  let vault: SecretManagementService;
  let catalog: Map<string, readonly ApplicationConfigurationFieldDeclaration[]>;
  let lifecycle: ApplicationStorageLifecycleService;
  let storage: TestApplicationStorage;
  let service: ApplicationConfigurationService;
  const buildService = (management: () => SecretManagementService) => new ApplicationConfigurationService({
    bundleService: {
      getApplicationById: async (id: string) => (catalog.has(id) ? { id, configurationFields: catalog.get(id) } : null),
    } as never,
    store: new ApplicationConfigurationValueStore({
      platformStateStore: storage.platformStateStore,
    }),
    secrets: new ApplicationConfigurationSecrets(management),
  });
  const platformRows = (applicationId: string) => {
    const db = new DatabaseSync(storage.layoutOf(applicationId).platformDatabasePath, { readOnly: true });
    try {
      return db.prepare("SELECT field_key, value_json, vault_secret_id FROM __autobyteus_application_configuration_values ORDER BY field_key").all() as
        { field_key: string; value_json: string | null; vault_secret_id: string | null }[];
    } finally { db.close(); }
  };
  const entryCount = () => {
    const db = new DatabaseSync(path.join(dir, "application.db"), { readOnly: true });
    try { return (db.prepare("SELECT count(*) AS n FROM secret_entries").get() as { n: number }).n; } finally { db.close(); }
  };

  beforeAll(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "app-config-service-"));
    const location = ApplicationDatabaseLocation.fromConfiguredFileUrl("file:application.db", dir);
    const db = new DatabaseSync(location.databasePath);
    db.exec(VAULT_TABLES);
    db.close();
    await initializePrisma({ datasourceUrl: location.databaseUrl });
    repository = new SecretVaultRepository();
    const boot = await new SecretVaultBootstrap(location, repository).initializeOrVerify();
    owners = createVaultOwners(repository, boot);
    vault = owners.service;
    storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => dir },
      applicationBundleService: { getApplicationById: async (id: string) => (catalog.has(id) ? { id } : null) } as never,
    });
    lifecycle = storage.storageLifecycleService;
  });

  afterAll(async () => {
    owners.entries.close();
    await shutdownPrisma();
    await fs.rm(dir, { recursive: true, force: true });
  });

  beforeEach(() => {
    catalog = new Map([[APP, LEAD_RADAR], [OTHER_APP, LEAD_RADAR]]);
    service = buildService(() => vault);
  });

  it("W2 first visit: defaults apply, required fields block, an optional secret Not set does not", async () => {
    const view = await service.getView(APP);
    expect(view.readiness.status).toBe("INCOMPLETE");
    expect(view.readiness.issues.map((issue) => [issue.fieldKey, issue.code])).toEqual([
      ["disclosureName", "REQUIRED_MISSING"], ["disclosureRole", "REQUIRED_MISSING"],
    ]);
    expect(view.fields.find((entry) => entry.field.key === "maxLeads")?.state).toEqual({ kind: "VALUE", source: "DEFAULT", value: 10, issue: null });
    expect(view.fields.find((entry) => entry.field.key === "tavilyApiKey")?.state).toEqual({ kind: "SECRET", secretState: "NOT_SET" });
    await expect(fs.stat(storage.layoutOf(APP).platformDatabasePath)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("an unknown application is not found", async () => {
    await expect(service.getView("pkg::nope")).rejects.toThrow("was not found");
  });

  it("W3 save: refusals write nothing; a valid save is READY and keeps the secret out of platform.sqlite and the app database", async () => {
    const refusals: [Parameters<typeof service.saveChanges>[1], RegExp][] = [
      [[{ key: "maxLeads", action: "SET_VALUE", value: 500 }], /at most 50/],
      [[{ key: "tavilyApiKey", action: "SET_VALUE", value: "plain" }], /is a secret/],
      [[{ key: "disclosureName", action: "SET_SECRET", secret: "x" }], /not a secret field/],
      [[{ key: "undeclared", action: "CLEAR" }], /not a declared/],
      [[{ key: "disclosureName", action: "SET_VALUE", value: "a" }, { key: "disclosureName", action: "CLEAR" }], /more than once/],
    ];
    for (const [changes, message] of refusals) {
      await expect(service.saveChanges(APP, changes)).rejects.toSatisfy((error) => error instanceof ApplicationConfigurationChangeError && message.test(error.message));
    }
    expect(entryCount()).toBe(0);
    await expect(fs.stat(storage.layoutOf(APP).platformDatabasePath)).rejects.toMatchObject({ code: "ENOENT" });

    const view = await service.saveChanges(APP, [
      { key: "disclosureName", action: "SET_VALUE", value: "Ryan" },
      { key: "disclosureRole", action: "SET_VALUE", value: "Founder" },
      { key: "platforms", action: "SET_VALUE", value: ["reddit", "hackernews"] },
      { key: "tavilyApiKey", action: "SET_SECRET", secret: SECRET },
    ]);
    expect(view.readiness).toEqual({ status: "READY", issues: [] });
    expect(JSON.stringify(view)).not.toContain("tvly-dummy");
    const rows = platformRows(APP);
    expect(rows.find((row) => row.field_key === "tavilyApiKey")).toMatchObject({ value_json: null, vault_secret_id: expect.stringMatching(/^app-config\./) });
    expect((await fs.readFile(storage.layoutOf(APP).platformDatabasePath)).includes(Buffer.from("tvly-dummy"))).toBe(false);
    expect((await fs.readFile(path.join(dir, "application.db"))).includes(Buffer.from("tvly-dummy"))).toBe(false);
    expect(entryCount()).toBe(1);
  });

  it("W4 backend: read gives values and secret state; resolve gives the exact value; refusals are typed and value-free", async () => {
    expect(await service.readForBackend(APP)).toEqual({
      values: { disclosureName: "Ryan", disclosureRole: "Founder", draftTone: "friendly", platforms: ["reddit", "hackernews"], maxLeads: 10 },
      secrets: { tavilyApiKey: "SET" },
    });
    expect(await service.resolveSecretForBackend(APP, "tavilyApiKey")).toBe(SECRET);
    for (const key of ["disclosureName", "nope"]) {
      await expect(service.resolveSecretForBackend(APP, key)).rejects.toMatchObject({ code: "NOT_DECLARED" });
    }
    await expect(service.resolveSecretForBackend(OTHER_APP, "tavilyApiKey")).rejects.toMatchObject({ code: "NOT_SET" });
    await expect(service.resolveSecretForBackend(OTHER_APP, "tavilyApiKey")).rejects.toBeInstanceOf(ApplicationConfigurationError);
  });

  it("W5 rotate removes the old entry; clear makes the secret Not set; a failed save leaves no new entry", async () => {
    const oldReference = platformRows(APP).find((row) => row.field_key === "tavilyApiKey")!.vault_secret_id!;
    await service.saveChanges(APP, [{ key: "tavilyApiKey", action: "SET_SECRET", secret: SECRET_2 }]);
    expect(await vault.getStatusForConsumer({ kind: "applicationConfiguration", vaultSecretId: secretId(oldReference) })).toBe("MISSING");
    expect(await service.resolveSecretForBackend(APP, "tavilyApiKey")).toBe(SECRET_2);
    expect(entryCount()).toBe(1);

    const lockedVault = createVaultOwners(repository, { rootKey: null, metadata: null, health: { state: "LOCKED", instructionCode: "SECRET_VAULT_LOCKED" } }).service;
    await expect(buildService(() => lockedVault).saveChanges(APP, [{ key: "tavilyApiKey", action: "SET_SECRET", secret: SECRET }]))
      .rejects.toMatchObject({ code: "VAULT_UNAVAILABLE" });
    expect(await service.resolveSecretForBackend(APP, "tavilyApiKey")).toBe(SECRET_2);

    await service.saveChanges(APP, [{ key: "tavilyApiKey", action: "CLEAR" }]);
    expect((await service.readForBackend(APP)).secrets).toEqual({ tavilyApiKey: "NOT_SET" });
    await expect(service.resolveSecretForBackend(APP, "tavilyApiKey")).rejects.toMatchObject({ code: "NOT_SET" });
    expect(entryCount()).toBe(0);
    await service.saveChanges(APP, [{ key: "tavilyApiKey", action: "SET_SECRET", secret: SECRET }]);
  });

  it("autobyteus-781 a phone's save: a secret set or cleared refuses the whole save and writes nothing; values save", async () => {
    const rowsBefore = platformRows(APP);
    const entriesBefore = entryCount();
    for (const secretChange of [
      { key: "tavilyApiKey", action: "SET_SECRET", secret: SECRET_2 },
      { key: "tavilyApiKey", action: "CLEAR" },
    ] as const) {
      await expect(service.saveNonSecretChanges(APP, [{ key: "draftTone", action: "SET_VALUE", value: "direct" }, secretChange]))
        .rejects.toBeInstanceOf(ApplicationSecretOwnerOnlyError);
    }
    expect(platformRows(APP)).toEqual(rowsBefore);
    expect(entryCount()).toBe(entriesBefore);
    expect(await service.resolveSecretForBackend(APP, "tavilyApiKey")).toBe(SECRET);

    await service.saveNonSecretChanges(APP, [{ key: "draftTone", action: "SET_VALUE", value: "direct" }]);
    expect((await service.readForBackend(APP)).values.draftTone).toBe("direct");
    await service.saveNonSecretChanges(APP, [{ key: "draftTone", action: "CLEAR" }]);
    expect(await service.readForBackend(APP)).toMatchObject({ values: { draftTone: "friendly" }, secrets: { tavilyApiKey: "SET" } });
  });

  it("W6 package update: a removed option makes the saved value invalid; a dropped secret field is NOT_DECLARED", async () => {
    catalog.set(APP, parseApplicationConfigurationFields([
      { key: "disclosureName", label: "Your name", kind: "text", required: true, maxLength: 80 },
      { key: "platforms", label: "Platforms", kind: "multiChoice", default: ["reddit"], options: [{ value: "reddit", label: "Reddit" }] },
    ]));
    const view = await service.getView(APP);
    expect(view.readiness.issues.map((issue) => [issue.fieldKey, issue.code])).toEqual([["platforms", "INVALID_VALUE"]]);
    expect((await service.readForBackend(APP)).values.platforms).toBeNull();
    await expect(service.resolveSecretForBackend(APP, "tavilyApiKey")).rejects.toMatchObject({ code: "NOT_DECLARED" });
    await service.saveChanges(APP, [{ key: "platforms", action: "SET_VALUE", value: ["reddit"] }]);
    expect((await service.getView(APP)).readiness.status).toBe("READY");
  });

  it("a required secret blocks while Not set or when the vault cannot be read", async () => {
    catalog.set(OTHER_APP, REQUIRED_SECRET);
    expect((await service.getView(OTHER_APP)).readiness.issues.map((issue) => issue.code)).toEqual(["SECRET_NOT_SET"]);
    await service.saveChanges(OTHER_APP, [{ key: "crmKey", action: "SET_SECRET", secret: SECRET }]);
    expect((await service.getView(OTHER_APP)).readiness.status).toBe("READY");
    const lockedVault = createVaultOwners(repository, { rootKey: null, metadata: null, health: { state: "LOCKED", instructionCode: "SECRET_VAULT_LOCKED" } }).service;
    const locked = await buildService(() => lockedVault).getView(OTHER_APP);
    expect(locked.fields[0]?.state).toEqual({ kind: "SECRET", secretState: "UNAVAILABLE" });
    expect(locked.readiness.issues.map((issue) => issue.code)).toEqual(["SECRET_UNAVAILABLE"]);
    await service.saveChanges(OTHER_APP, [{ key: "crmKey", action: "CLEAR" }]);
  });

  it("W7 removal of an application that has left the catalog: entries and secret rows gone, value rows kept, re-import reads Not set", async () => {
    catalog.set(APP, LEAD_RADAR);
    expect(entryCount()).toBe(1);
    catalog.delete(APP);
    await service.removeSecretsOfGoneApplications([APP]);
    expect(entryCount()).toBe(0);
    expect(platformRows(APP).map((row) => row.field_key)).not.toContain("tavilyApiKey");
    catalog.set(APP, LEAD_RADAR);
    const reimported = await service.readForBackend(APP);
    expect(reimported.secrets).toEqual({ tavilyApiKey: "NOT_SET" });
    expect(reimported.values.disclosureName).toBe("Ryan");
  });

  it("removing an application without platform state is a no-op", async () => {
    await expect(service.removeSecretsOfGoneApplications(["pkg::never-configured"])).resolves.toBeUndefined();
  });

  it("W8 removal while the vault is closed: the removal completes and the entry stays unreferenced; no value is logged", async () => {
    await service.saveChanges(APP, [{ key: "tavilyApiKey", action: "SET_SECRET", secret: SECRET }]);
    const lockedVault = createVaultOwners(repository, { rootKey: null, metadata: null, health: { state: "LOCKED", instructionCode: "SECRET_VAULT_LOCKED" } }).service;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      catalog.delete(APP);
      await buildService(() => lockedVault).removeSecretsOfGoneApplications([APP]);
      expect(warn.mock.calls.flat().join(" ")).toContain("app-config.");
      expect(warn.mock.calls.flat().join(" ")).not.toContain("tvly-dummy");
    } finally {
      warn.mockRestore();
    }
    expect(entryCount()).toBe(1);
    expect(platformRows(APP).map((row) => row.field_key)).not.toContain("tavilyApiKey");
    catalog.set(APP, LEAD_RADAR);
    expect((await service.readForBackend(APP)).secrets).toEqual({ tavilyApiKey: "NOT_SET" });
  });
});
