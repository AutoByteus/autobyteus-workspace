/**
 * Secrets of gone applications (autobyteus-39 REQ-009, AC-010…AC-012), through the real
 * `ApplicationCatalogTransitionService` and the real `ApplicationConfigurationService` over the real vault
 * (`SecretManagementService` on a one-database vault) and the real per-application `platform.sqlite`. Stand-ins: the
 * package source and the catalog engine (staged candidates, commit, readiness, re-entry), so each transition can be made
 * to delete an application, make it invalid, or fail before or after its commit.
 *
 * Purpose:
 * - AC-010: a package reload where A was deleted removes A's vault entry and secret row, keeps A's value row, and leaves
 *   B's secret alone; so does a package update to a version without A (the `update` kind, autobyteus-46) and a
 *   single-application reload of a deleted A;
 * - AC-011: while A is invalid (a diagnostic in the candidate), its entry is kept; once fixed, its secret is Set again;
 * - AC-012: removing a package whose A is invalid in the live catalog removes A's and B's secrets;
 * - both rollback shapes remove nothing: staging throws before the commit (the source is rolled back), and readiness fails
 *   after the commit (the restoring commit runs; its plan is never used for the clean-up).
 * Command: env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" pnpm -C autobyteus-server-ts exec vitest run tests/integration/application-configuration
 * Values: dummy only.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { initializePrisma, shutdownPrisma } from "repository_prisma";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  parseApplicationConfigurationFields,
  type ApplicationConfigurationFieldDeclaration,
} from "@autobyteus/application-sdk-contracts";
import { ApplicationDatabaseLocation } from "../../../src/config/application-database-location.js";
import { SecretVaultBootstrap } from "../../../src/secret-management/bootstrap/secret-vault-bootstrap.js";
import { SecretVaultRepository } from "../../../src/secret-management/persistence/secret-vault-repository.js";
import { createVaultOwners, type VaultOwners } from "../../../src/secret-management/vault-owners.js";
import type { SecretManagementService } from "../../../src/secret-management/services/secret-management-service.js";
import type { ApplicationStorageLifecycleService } from "../../../src/application-storage/services/application-storage-lifecycle-service.js";
import { ApplicationConfigurationService } from "../../../src/application-platform/configuration/application-configuration-service.js";
import { ApplicationConfigurationSecrets } from "../../../src/application-platform/configuration/application-configuration-secrets.js";
import { ApplicationConfigurationValueStore } from "../../../src/application-platform/configuration/application-configuration-value-store.js";
import { ApplicationCatalogTransitionService } from "../../../src/application-orchestration/services/application-catalog-transition-service.js";
import { createTestApplicationStorage, type TestApplicationStorage } from "../../helpers/application-storage-composition.js";

const VAULT_TABLES = `
  CREATE TABLE secret_entries (secret_id TEXT NOT NULL PRIMARY KEY, nonce BLOB NOT NULL CHECK (length(nonce) = 12), ciphertext BLOB NOT NULL, authentication_tag BLOB NOT NULL CHECK (length(authentication_tag) = 16));
  CREATE TABLE secret_encryption_metadata (singleton_id INTEGER NOT NULL PRIMARY KEY CHECK (singleton_id = 1), encryption_domain_id BLOB NOT NULL UNIQUE CHECK (length(encryption_domain_id) = 16), encryption_format_version INTEGER NOT NULL, verifier_nonce BLOB NOT NULL CHECK (length(verifier_nonce) = 12), verifier_ciphertext BLOB NOT NULL, verifier_authentication_tag BLOB NOT NULL CHECK (length(verifier_authentication_tag) = 16));`;

const FIELDS = parseApplicationConfigurationFields([
  { key: "greeting", label: "Greeting", kind: "text", maxLength: 40 },
  { key: "apiKey", label: "API key", kind: "secret" },
]);
const PACKAGE = "pkg-gone";
const A = `${PACKAGE}::app-a`;
const B = `${PACKAGE}::app-b`;
const SECRET_A = "dummy-gone-a-4c1e";
const SECRET_B = "dummy-gone-b-9d2f";

type Application = Readonly<{ id: string; packageId: string; agentTools: never[]; configurationFields: readonly ApplicationConfigurationFieldDeclaration[] }>;
type Diagnostic = Readonly<{ applicationId: string; packageId: string }>;
type Catalog = { applications: Application[]; diagnostics: Diagnostic[] };

const app = (id: string): Application => ({ id, packageId: PACKAGE, agentTools: [], configurationFields: FIELDS });
const diagnostic = (applicationId: string): Diagnostic => ({ applicationId, packageId: PACKAGE });

describe("catalog transitions remove the secrets of gone applications only (real vault and platform.sqlite)", () => {
  let dir = "";
  let owners: VaultOwners;
  let vault: SecretManagementService;
  let lifecycle: ApplicationStorageLifecycleService;
  let storage: TestApplicationStorage;
  let configuration: ApplicationConfigurationService;
  /** The live catalog (what the server serves) and the package source (what the next staging reads). */
  let live: Catalog;
  let source: Catalog;
  let failure: { stage?: Error; readiness?: Error };
  let transitions: ApplicationCatalogTransitionService;

  const entryIds = (): string[] => {
    const db = new DatabaseSync(path.join(dir, "application.db"), { readOnly: true });
    try {
      return (db.prepare("SELECT secret_id FROM secret_entries ORDER BY secret_id").all() as { secret_id: string }[]).map((row) => row.secret_id);
    } finally { db.close(); }
  };
  const platformRows = (applicationId: string) => {
    const db = new DatabaseSync(storage.layoutOf(applicationId).platformDatabasePath, { readOnly: true });
    try {
      return db.prepare("SELECT field_key, value_json, vault_secret_id FROM __autobyteus_application_configuration_values ORDER BY field_key").all() as
        { field_key: string; value_json: string | null; vault_secret_id: string | null }[];
    } finally { db.close(); }
  };
  const secretRowOf = (applicationId: string) => platformRows(applicationId).find((row) => row.field_key === "apiKey");
  const secretStateOf = async (applicationId: string) =>
    (await configuration.getView(applicationId)).fields.find((entry) => entry.field.key === "apiKey")?.state;

  const candidateOf = (scope: { kind: "package" } | { kind: "application"; applicationId: string }) => {
    const pick = <T extends { packageId: string }>(items: T[], id: (item: T) => string) => items
      .filter((item) => item.packageId === PACKAGE && (scope.kind === "package" || id(item) === scope.applicationId));
    return {
      owner: {} as never,
      scope: scope.kind === "package" ? { kind: "package" as const, packageId: PACKAGE } : { kind: "application" as const, applicationId: scope.applicationId, packageId: PACKAGE },
      applications: pick(source.applications, (item) => item.id),
      diagnostics: pick(source.diagnostics, (item) => item.applicationId),
      refreshedAt: new Date().toISOString(),
    };
  };

  /** The catalog engine: staging reads the source; a commit replaces the candidate's slice of the live catalog. */
  const buildTransitions = () => new ApplicationCatalogTransitionService({
    configuration,
    bundleService: {
      getCatalogSnapshot: async () => ({ ...live, refreshedAt: "now" }),
      stagePackageCatalog: async () => {
        if (failure.stage) { const error = failure.stage; failure.stage = undefined; throw error; }
        return candidateOf({ kind: "package" });
      },
      stageApplicationCatalog: async (applicationId: string) => candidateOf({ kind: "application", applicationId }),
      prepareCatalogSlice: (candidate: ReturnType<typeof candidateOf>) => candidate,
      commitPreparedCatalogSlice: (candidate: ReturnType<typeof candidateOf>) => {
        const inSlice = (id: string, packageId: string) => packageId === PACKAGE
          && (candidate.scope.kind === "package" || id === candidate.scope.applicationId);
        live = {
          applications: [...live.applications.filter((item) => !inSlice(item.id, item.packageId)), ...candidate.applications],
          diagnostics: [...live.diagnostics.filter((item) => !inSlice(item.applicationId, item.packageId)), ...candidate.diagnostics],
        };
      },
    },
    applicationAgentToolCatalog: { prepareDelta: () => ({}), commitPreparedDelta: () => undefined },
    reentryService: {
      prepareParticipants: async (ids: string[]) => ({ owner: {}, participants: ids.map((applicationId) => ({ applicationId, priorAvailability: null })) }),
      recoverParticipants: async () => new Map(),
      quarantineParticipants: async () => undefined,
    },
    runControl: { stopBeforeReplacement: async () => undefined },
    catalogReconciliation: { reconcile: async () => undefined },
    definitionReadiness: {
      prepare: async () => {
        if (failure.readiness) { const error = failure.readiness; failure.readiness = undefined; throw error; }
      },
      getSetupRequiredDetail: () => null,
    },
    availabilityService: { getAvailability: async (applicationId: string) => ({ applicationId, state: "ACTIVE", detail: null, updatedAt: "now" }) },
    storageLifecycleService: { ensureWorkingDirectoriesPrepared: async () => ({}) },
    linkTrust: { forgetApplications: () => undefined },
    computers: { removeAll: async () => [] },
  } as never);

  /** A package transition as the package services run it; `edit` changes the source, `restore` puts it back. */
  const packageTransition = (kind: "reload" | "update" | "remove", edit: () => void = () => undefined) => {
    const before = structuredClone(source);
    return transitions.runPackageTransition({
      kind,
      packageId: PACKAGE,
      applyBeforeStage: async () => { edit(); return kind; },
      rollbackSource: async () => { source = before; },
    });
  };

  beforeAll(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "app-config-gone-"));
    const location = ApplicationDatabaseLocation.fromConfiguredFileUrl("file:application.db", dir);
    const db = new DatabaseSync(location.databasePath);
    db.exec(VAULT_TABLES);
    db.close();
    await initializePrisma({ datasourceUrl: location.databaseUrl });
    const repository = new SecretVaultRepository();
    const boot = await new SecretVaultBootstrap(location, repository).initializeOrVerify();
    owners = createVaultOwners(repository, boot);
    vault = owners.service;
  });

  afterAll(async () => {
    owners.entries.close();
    await shutdownPrisma();
    await fs.rm(dir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    // A fresh data dir per case: each case starts from A and B valid, each with a value and a secret saved.
    await fs.rm(path.join(dir, "applications"), { recursive: true, force: true });
    await new ApplicationConfigurationSecrets(() => vault).remove(entryIds());
    live = { applications: [app(A), app(B)], diagnostics: [] };
    source = structuredClone(live);
    failure = {};
    const applicationById = async (id: string) => live.applications.find((item) => item.id === id) ?? null;
    storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => dir },
      applicationBundleService: { getApplicationById: applicationById } as never,
    });
    lifecycle = storage.storageLifecycleService;
    configuration = new ApplicationConfigurationService({
      bundleService: { getApplicationById: applicationById } as never,
      store: new ApplicationConfigurationValueStore({
        platformStateStore: storage.platformStateStore,
      }),
      secrets: new ApplicationConfigurationSecrets(() => vault),
    });
    transitions = buildTransitions();
    for (const [id, secret] of [[A, SECRET_A], [B, SECRET_B]] as const) {
      await configuration.saveChanges(id, [
        { key: "greeting", action: "SET_VALUE", value: `hello from ${id}` },
        { key: "apiKey", action: "SET_SECRET", secret },
      ]);
    }
    expect(entryIds()).toHaveLength(2);
  });

  const entryOf = (applicationId: string) => secretRowOf(applicationId)?.vault_secret_id ?? null;

  it("AC-010 a package reload where A was deleted removes A's entry and secret row, keeps A's value row, and leaves B alone", async () => {
    const entryA = entryOf(A)!;
    const entryB = entryOf(B)!;
    await packageTransition("reload", () => { source.applications = [app(B)]; });

    expect(entryIds()).toEqual([entryB]);
    expect(entryIds()).not.toContain(entryA);
    expect(platformRows(A)).toEqual([{ field_key: "greeting", value_json: JSON.stringify(`hello from ${A}`), vault_secret_id: null }]);
    expect(entryOf(B)).toBe(entryB);
    expect(await configuration.resolveSecretForBackend(B, "apiKey")).toBe(SECRET_B);
  });

  it("AC-010 a package update to a version without A removes A's entry and secret row, keeps A's value row, and leaves B alone", async () => {
    const entryA = entryOf(A)!;
    const entryB = entryOf(B)!;
    await packageTransition("update", () => { source.applications = [app(B)]; });

    expect(entryIds()).toEqual([entryB]);
    expect(entryIds()).not.toContain(entryA);
    expect(platformRows(A)).toEqual([{ field_key: "greeting", value_json: JSON.stringify(`hello from ${A}`), vault_secret_id: null }]);
    expect(await configuration.resolveSecretForBackend(B, "apiKey")).toBe(SECRET_B);
  });

  it("AC-010 a single-application reload of a deleted A removes A's secrets only", async () => {
    const entryB = entryOf(B)!;
    source.applications = [app(B)];
    await transitions.reloadAndReenter(A);

    expect(entryIds()).toEqual([entryB]);
    expect(secretRowOf(A)).toBeUndefined();
    expect(platformRows(A).map((row) => row.field_key)).toEqual(["greeting"]);
  });

  it("AC-011 while A is invalid its entry is kept, through a package reload and a single-application reload; fixed, its secret is Set again", async () => {
    const entryA = entryOf(A)!;
    await packageTransition("reload", () => {
      source.applications = [app(B)];
      source.diagnostics = [diagnostic(A)];
    });
    expect(live.diagnostics).toEqual([diagnostic(A)]);
    expect(entryIds()).toContain(entryA);
    expect(entryOf(A)).toBe(entryA);

    await transitions.reloadAndReenter(A);
    expect(entryIds()).toContain(entryA);

    await packageTransition("reload", () => {
      source.applications = [app(A), app(B)];
      source.diagnostics = [];
    });
    expect(await secretStateOf(A)).toEqual({ kind: "SECRET", secretState: "SET" });
    expect(await configuration.resolveSecretForBackend(A, "apiKey")).toBe(SECRET_A);
  });

  it("AC-012 removing a package whose A is invalid in the live catalog removes A's and B's secrets", async () => {
    await packageTransition("reload", () => {
      source.applications = [app(B)];
      source.diagnostics = [diagnostic(A)];
    });
    expect(entryIds()).toHaveLength(2);

    await packageTransition("remove", () => { source = { applications: [], diagnostics: [] }; });
    expect(entryIds()).toEqual([]);
    expect(secretRowOf(A)).toBeUndefined();
    expect(secretRowOf(B)).toBeUndefined();
    expect(platformRows(A).map((row) => row.field_key)).toEqual(["greeting"]);
    expect(platformRows(B).map((row) => row.field_key)).toEqual(["greeting"]);
  });

  it("AC-012 a removal whose staging throws before the commit is rolled back and removes no secret", async () => {
    const entries = entryIds();
    failure.stage = new Error("staging failed");
    await expect(packageTransition("remove", () => { source = { applications: [], diagnostics: [] }; })).rejects.toThrow("staging failed");

    expect(entryIds()).toEqual(entries);
    expect(live.applications.map((item) => item.id)).toEqual([A, B]);
    expect(await secretStateOf(A)).toEqual({ kind: "SECRET", secretState: "SET" });
    expect(await secretStateOf(B)).toEqual({ kind: "SECRET", secretState: "SET" });
  });

  it("AC-012 a reload whose readiness fails after the commit is rolled back by the restoring commit and removes no secret", async () => {
    const entries = entryIds();
    failure.readiness = new Error("readiness failed");
    await expect(packageTransition("reload", () => { source.applications = [app(B)]; })).rejects.toThrow("readiness failed");

    expect(entryIds()).toEqual(entries);
    expect(live.applications.map((item) => item.id).sort()).toEqual([A, B]);
    expect(await configuration.resolveSecretForBackend(A, "apiKey")).toBe(SECRET_A);
  });

  it("AC-012 a single-application reload of a deleted A whose readiness fails is quarantined and removes no secret", async () => {
    const entries = entryIds();
    source.applications = [app(B)];
    failure.readiness = new Error("readiness failed");
    // A single-application reload does not throw: it quarantines its participant and returns its availability.
    await transitions.reloadAndReenter(A);
    expect(failure.readiness, "readiness ran and failed").toBeUndefined();

    expect(entryIds()).toEqual(entries);
    expect(entryOf(A)).not.toBeNull();
  });
});
