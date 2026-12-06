import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ApplicationBundle } from "../../../src/application-bundles/domain/models.js";
import {
  ApplicationStorageNotMigratedError,
  configureApplicationStorageCapability,
} from "../../../src/application-storage/application-storage-capability.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

const createMockAppConfig = (rootDir: string) => ({
  getAppDataDir: () => rootDir,
});

const createBundle = (applicationRootPath: string, migrationsDirPath: string | null): ApplicationBundle => ({
  id: "built-in:applications__ticketing-app",
  localApplicationId: "ticketing-app",
  packageId: "built-in:applications",
  name: "Ticketing App",
  description: "Ticketing application",
  iconAssetPath: null,
  runtimeTarget: {
    kind: "AGENT_TEAM",
    localId: "ticket-team",
    definitionId: "ticket-team-def",
  },
  writable: true,
  applicationRootPath,
  packageRootPath: path.dirname(path.dirname(applicationRootPath)),
  localAgentIds: [],
  localTeamIds: ["ticket-team"],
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
    sdkCompatibility: {
      backendDefinitionContractVersion: "4",
      frontendSdkContractVersion: "4",
    },
    supportedExposures: {
      queries: true,
      commands: true,
      routes: true,
      graphql: true,
      notifications: true,
      eventHandlers: true,
      webSockets: false,
    },
    migrationsDirPath,
    migrationsDirRelativePath: migrationsDirPath ? "backend/migrations" : null,
    assetsDirPath: null,
    assetsDirRelativePath: null,
  },
});

describe("ApplicationStorageLifecycleService", () => {
  let tempRoot: string;
  let applicationRootPath: string;
  let migrationsDirPath: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-app-storage-"));
    applicationRootPath = path.join(tempRoot, "bundle", "applications", "ticketing-app");
    migrationsDirPath = path.join(applicationRootPath, "backend", "migrations");
    await fs.mkdir(migrationsDirPath, { recursive: true });
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it("prepares only the working directories (runtime/ and workspace/) in the app's short folder for fresh-root provider readiness", async () => {
    const storage = createTestApplicationStorage({
      appConfig: createMockAppConfig(tempRoot) as never,
      applicationBundleService: {
        getApplicationById: async () => createBundle(applicationRootPath, migrationsDirPath),
      } as never,
    });
    const service = storage.storageLifecycleService;

    const layout = await service.ensureWorkingDirectoriesPrepared(
      "built-in:applications__ticketing-app",
    );

    expect(layout.rootPath).toBe(path.join(tempRoot, "applications", "ticketing-app"));
    expect((await fs.stat(layout.runtimeDir)).isDirectory()).toBe(true);
    expect((await fs.stat(layout.workspaceDir)).isDirectory()).toBe(true);
    await expect(fs.access(layout.platformDatabasePath)).rejects.toThrow();
    await expect(fs.access(layout.appDatabasePath)).rejects.toThrow();
  });

  it("creates app.sqlite and hidden platform.sqlite, then applies allowed app migrations", async () => {
    await fs.writeFile(
      path.join(migrationsDirPath, "001_create_tickets.sql"),
      "CREATE TABLE tickets (id TEXT PRIMARY KEY, title TEXT NOT NULL);\n",
      "utf-8",
    );

    const storage = createTestApplicationStorage({
      appConfig: createMockAppConfig(tempRoot) as never,
      applicationBundleService: {
        getApplicationById: async () => createBundle(applicationRootPath, migrationsDirPath),
      } as never,
    });
    const service = storage.storageLifecycleService;

    const layout = await service.ensureStoragePrepared("built-in:applications__ticketing-app");

    const appDb = new DatabaseSync(layout.appDatabasePath);
    const platformDb = new DatabaseSync(layout.platformDatabasePath);
    try {
      const ticketsTable = appDb
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'tickets'")
        .get() as { name: string } | undefined;
      expect(ticketsTable?.name).toBe("tickets");

      const reservedTable = platformDb
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = '__autobyteus_publication_journal'")
        .get() as { name: string } | undefined;
      expect(reservedTable?.name).toBe("__autobyteus_publication_journal");

      const appliedMigration = platformDb
        .prepare("SELECT migration_name FROM __autobyteus_app_migrations")
        .get() as { migration_name: string } | undefined;
      expect(appliedMigration?.migration_name).toBe("001_create_tickets.sql");
    } finally {
      platformDb.close();
      appDb.close();
    }
  });

  it("reapplies app migrations when app.sqlite is emptied after the platform migration ledger already exists", async () => {
    await fs.writeFile(
      path.join(migrationsDirPath, "001_create_briefs.sql"),
      "CREATE TABLE briefs (brief_id TEXT PRIMARY KEY, title TEXT NOT NULL);\n",
      "utf-8",
    );

    const storage = createTestApplicationStorage({
      appConfig: createMockAppConfig(tempRoot) as never,
      applicationBundleService: {
        getApplicationById: async () => createBundle(applicationRootPath, migrationsDirPath),
      } as never,
    });
    const service = storage.storageLifecycleService;

    const initialLayout = await service.ensureStoragePrepared("built-in:applications__ticketing-app");
    const initialPlatformDb = new DatabaseSync(initialLayout.platformDatabasePath);
    try {
      const initialLedgerCount = initialPlatformDb
        .prepare("SELECT COUNT(*) AS migrationCount FROM __autobyteus_app_migrations")
        .get() as { migrationCount?: number } | undefined;
      expect(initialLedgerCount?.migrationCount).toBe(1);
    } finally {
      initialPlatformDb.close();
    }
    await fs.writeFile(initialLayout.appDatabasePath, "");

    const repairedLayout = await service.ensureStoragePrepared("built-in:applications__ticketing-app");

    const appDb = new DatabaseSync(repairedLayout.appDatabasePath);
    const platformDb = new DatabaseSync(repairedLayout.platformDatabasePath);
    try {
      const briefsTable = appDb
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'briefs'")
        .get() as { name: string } | undefined;
      expect(briefsTable?.name).toBe("briefs");

      const ledgerRow = platformDb
        .prepare("SELECT migration_name, checksum FROM __autobyteus_app_migrations WHERE migration_name = ?")
        .get("001_create_briefs.sql") as { migration_name?: string; checksum?: string } | undefined;
      expect(ledgerRow?.migration_name).toBe("001_create_briefs.sql");
      expect(ledgerRow?.checksum).toBeTruthy();

      const repairedLedgerCount = platformDb
        .prepare("SELECT COUNT(*) AS migrationCount FROM __autobyteus_app_migrations")
        .get() as { migrationCount?: number } | undefined;
      expect(repairedLedgerCount?.migrationCount).toBe(1);
    } finally {
      platformDb.close();
      appDb.close();
    }
  });

  it("bootstraps hidden platform state without running app-authored migrations", async () => {
    await fs.writeFile(
      path.join(migrationsDirPath, "001_invalid.sql"),
      "ATTACH DATABASE 'platform.sqlite' AS platform;\nCREATE TABLE __autobyteus_bad (id TEXT);\n",
      "utf-8",
    );

    const storage = createTestApplicationStorage({
      appConfig: createMockAppConfig(tempRoot) as never,
      applicationBundleService: {
        getApplicationById: async () => createBundle(applicationRootPath, migrationsDirPath),
      } as never,
    });
    const service = storage.storageLifecycleService;

    const layout = await service.ensurePlatformStatePrepared("built-in:applications__ticketing-app");

    const platformDb = new DatabaseSync(layout.platformDatabasePath);
    try {
      const reservedTable = platformDb
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = '__autobyteus_session_index'")
        .get() as { name: string } | undefined;
      expect(reservedTable?.name).toBe("__autobyteus_session_index");
    } finally {
      platformDb.close();
    }

    await expect(service.ensureStoragePrepared("built-in:applications__ticketing-app")).rejects.toThrow(
      "ATTACH is not allowed in app migrations",
    );
  });

  it("rejects forbidden SQL so app-authored migrations cannot escape into platform-owned storage", async () => {
    await fs.writeFile(
      path.join(migrationsDirPath, "001_invalid.sql"),
      "ATTACH DATABASE 'platform.sqlite' AS platform;\nCREATE TABLE __autobyteus_bad (id TEXT);\n",
      "utf-8",
    );

    const storage = createTestApplicationStorage({
      appConfig: createMockAppConfig(tempRoot) as never,
      applicationBundleService: {
        getApplicationById: async () => createBundle(applicationRootPath, migrationsDirPath),
      } as never,
    });
    const service = storage.storageLifecycleService;

    await expect(service.ensureStoragePrepared("built-in:applications__ticketing-app")).rejects.toThrow(
      "ATTACH is not allowed in app migrations",
    );
  });

  it("allocates a free short name once: a name on disk or recorded is taken, and a second preparation finds the record", async () => {
    await fs.mkdir(path.join(tempRoot, "applications", "ticketing-app"), { recursive: true });
    const storage = createTestApplicationStorage({
      appConfig: createMockAppConfig(tempRoot) as never,
      applicationBundleService: {
        getApplicationById: async () => createBundle(applicationRootPath, migrationsDirPath),
      } as never,
    });

    const first = await storage.storageLifecycleService.ensureWorkingDirectoriesPrepared("built-in:applications__ticketing-app");
    const again = storage.storageLifecycleService.requireStorageLayout("built-in:applications__ticketing-app");

    expect(path.basename(first.rootPath)).toBe("ticketing-app-2");
    expect(again.rootPath).toBe(first.rootPath);
    expect(storage.folderStore.allocate("built-in:other__ticketing-app", "Ticketing-App")).toBe("ticketing-app-3");
    expect(storage.folderStore.allocate("built-in:odd", "Not a folder name!")).toBe("app");
  });

  it("refuses every read and write of a folder record while application storage is held", async () => {
    const storage = createTestApplicationStorage({
      appConfig: createMockAppConfig(tempRoot) as never,
      applicationBundleService: {
        getApplicationById: async () => createBundle(applicationRootPath, migrationsDirPath),
      } as never,
    });
    configureApplicationStorageCapability(false);
    try {
      expect(() => storage.folderStore.find("built-in:applications__ticketing-app")).toThrow(ApplicationStorageNotMigratedError);
      await expect(storage.storageLifecycleService.ensureWorkingDirectoriesPrepared("built-in:applications__ticketing-app"))
        .rejects.toMatchObject({ code: "APPLICATION_STORAGE_NOT_MIGRATED" });
      await expect(fs.access(path.join(tempRoot, "applications", "ticketing-app"))).rejects.toThrow();
      // The one unguarded read, for the devkit `config` readiness (SR-006): no folder waits for the move.
      expect(storage.folderStore.listUnrecordedFolderNames()).toEqual([]);
    } finally {
      configureApplicationStorageCapability(true);
    }
  });

  it("lists the folders under applications/ that have no record, never _global", async () => {
    const storage = createTestApplicationStorage({
      appConfig: createMockAppConfig(tempRoot) as never,
      applicationBundleService: {
        getApplicationById: async () => createBundle(applicationRootPath, migrationsDirPath),
      } as never,
    });
    await storage.storageLifecycleService.ensureWorkingDirectoriesPrepared("built-in:applications__ticketing-app");
    await fs.mkdir(path.join(tempRoot, "applications", "bundle-app__long-released-name"), { recursive: true });

    expect(storage.folderStore.listUnrecordedFolderNames()).toEqual(["bundle-app__long-released-name"]);
  });
});
