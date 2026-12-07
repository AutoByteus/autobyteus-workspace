import type { DatabaseSync } from "node:sqlite";
import { openApplicationDatabase } from "../utils/open-application-database.js";
import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import type { ApplicationStorageLayout } from "../domain/models.js";
import type { ApplicationFolderStore } from "../stores/application-folder-store.js";
import {
  buildApplicationStorageLayout,
  ensureApplicationWorkingDirectories,
  ensureApplicationStorageDirectories,
  type ApplicationStoragePathConfig,
} from "../utils/application-storage-paths.js";
import { ApplicationMigrationService } from "./application-migration-service.js";

/**
 * The owner of application storage layouts (DS-009). An application's folder is a stored fact (record A, through the
 * folder store); preparing an installed app's storage allocates it once. Callers never compute a folder name.
 */
export class ApplicationStorageLifecycleService {
  private readonly platformPreparationPromiseByApplicationId = new Map<string, Promise<ApplicationStorageLayout>>();
  private readonly preparationPromiseByApplicationId = new Map<string, Promise<ApplicationStorageLayout>>();
  private readonly workingDirectoriesPreparationPromiseByApplicationId = new Map<string, Promise<ApplicationStorageLayout>>();

  constructor(
    private readonly dependencies: {
      appConfig: ApplicationStoragePathConfig;
      applicationBundleService: Pick<ApplicationBundleService, "getApplicationById">;
      folderStore: ApplicationFolderStore;
      migrationService?: ApplicationMigrationService;
    },
  ) {}

  private get migrationService(): ApplicationMigrationService {
    return this.dependencies.migrationService ?? new ApplicationMigrationService();
  }

  /** The layout of an application that has a folder, or `null` when it has none (it never had storage prepared). */
  findStorageLayout(applicationId: string): ApplicationStorageLayout | null {
    const folderName = this.dependencies.folderStore.find(applicationId);
    return folderName ? buildApplicationStorageLayout(this.dependencies.appConfig, applicationId, folderName) : null;
  }

  /** The layout of an application whose storage must exist (a ready engine, a running app starting a run). */
  requireStorageLayout(applicationId: string): ApplicationStorageLayout {
    const layout = this.findStorageLayout(applicationId);
    if (!layout) {
      throw new Error(`Application '${applicationId}' has no storage folder.`);
    }
    return layout;
  }

  /** The applications that have a folder: the known applications. */
  listApplicationIds(): string[] {
    return this.dependencies.folderStore.listApplicationIds();
  }

  async ensurePlatformStatePrepared(applicationId: string): Promise<ApplicationStorageLayout> {
    return this.cachePreparation(
      applicationId,
      this.platformPreparationPromiseByApplicationId,
      () => this.preparePlatformState(applicationId),
    );
  }

  /** Allocates the folder when needed and creates its `runtime/` and `workspace/` (startup and catalog preparation). */
  async ensureWorkingDirectoriesPrepared(applicationId: string): Promise<ApplicationStorageLayout> {
    return this.cachePreparation(
      applicationId,
      this.workingDirectoriesPreparationPromiseByApplicationId,
      () => this.prepareWorkingDirectories(applicationId),
    );
  }

  async ensureStoragePrepared(applicationId: string): Promise<ApplicationStorageLayout> {
    return this.cachePreparation(
      applicationId,
      this.preparationPromiseByApplicationId,
      () => this.prepareStorage(applicationId),
    );
  }

  private cachePreparation(
    applicationId: string,
    cache: Map<string, Promise<ApplicationStorageLayout>>,
    prepare: () => Promise<ApplicationStorageLayout>,
  ): Promise<ApplicationStorageLayout> {
    const cached = cache.get(applicationId);
    if (cached) {
      return cached;
    }

    const promise = prepare().finally(() => {
      cache.delete(applicationId);
    });
    cache.set(applicationId, promise);
    return promise;
  }

  private async preparePlatformState(applicationId: string): Promise<ApplicationStorageLayout> {
    const layout = this.allocateLayout(await this.requireApplicationBundle(applicationId));
    ensureApplicationStorageDirectories(layout);

    const platformDb = openApplicationDatabase(layout.platformDatabasePath);
    try {
      this.bootstrapPlatformTables(platformDb, applicationId);
    } finally {
      platformDb.close();
    }

    return layout;
  }

  private async prepareWorkingDirectories(applicationId: string): Promise<ApplicationStorageLayout> {
    const layout = this.allocateLayout(await this.requireApplicationBundle(applicationId));
    ensureApplicationWorkingDirectories(layout);
    return layout;
  }

  private allocateLayout(bundle: { id: string; localApplicationId: string }): ApplicationStorageLayout {
    const folderName = this.dependencies.folderStore.allocate(bundle.id, bundle.localApplicationId);
    return buildApplicationStorageLayout(this.dependencies.appConfig, bundle.id, folderName);
  }

  private async prepareStorage(applicationId: string): Promise<ApplicationStorageLayout> {
    const bundle = await this.requireApplicationBundle(applicationId);
    const layout = await this.ensurePlatformStatePrepared(applicationId);
    const appDb = openApplicationDatabase(layout.appDatabasePath);
    try {
      // Opening the database file is enough to materialize app.sqlite before migration execution.
    } finally {
      appDb.close();
    }

    this.resetAppliedMigrationLedgerWhenAppDatabaseEmpty(layout);

    await this.migrationService.applyPendingMigrations({
      applicationId,
      appDatabasePath: layout.appDatabasePath,
      platformDatabasePath: layout.platformDatabasePath,
      migrationsDirPath: bundle.backend.migrationsDirPath,
    });

    return layout;
  }

  private resetAppliedMigrationLedgerWhenAppDatabaseEmpty(layout: ApplicationStorageLayout): void {
    const appDb = openApplicationDatabase(layout.appDatabasePath);
    const platformDb = openApplicationDatabase(layout.platformDatabasePath);
    try {
      if (this.getUserTableCount(appDb) > 0) {
        return;
      }

      const row = platformDb
        .prepare(`SELECT COUNT(*) AS migrationCount FROM __autobyteus_app_migrations`)
        .get() as { migrationCount?: number } | undefined;
      if (Number(row?.migrationCount ?? 0) === 0) {
        return;
      }

      platformDb.exec(`DELETE FROM __autobyteus_app_migrations`);
    } finally {
      platformDb.close();
      appDb.close();
    }
  }

  private getUserTableCount(db: DatabaseSync): number {
    const row = db
      .prepare(
        `SELECT COUNT(*) AS tableCount
           FROM sqlite_master
          WHERE type = 'table'
            AND name NOT LIKE 'sqlite_%'`,
      )
      .get() as { tableCount?: number } | undefined;
    return Number(row?.tableCount ?? 0);
  }

  private async requireApplicationBundle(applicationId: string) {
    const bundle = await this.dependencies.applicationBundleService.getApplicationById(applicationId);
    if (!bundle) {
      throw new Error(`Application '${applicationId}' was not found.`);
    }
    return bundle;
  }

  private bootstrapPlatformTables(platformDb: DatabaseSync, applicationId: string): void {
    platformDb.exec(`
      CREATE TABLE IF NOT EXISTS __autobyteus_storage_meta (
        meta_key TEXT PRIMARY KEY,
        meta_value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS __autobyteus_app_migrations (
        migration_name TEXT PRIMARY KEY,
        checksum TEXT NOT NULL,
        applied_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS __autobyteus_session_index (
        application_session_id TEXT PRIMARY KEY,
        application_id TEXT NOT NULL,
        status TEXT NOT NULL,
        active INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        terminated_at TEXT,
        runtime_kind TEXT NOT NULL,
        runtime_run_id TEXT NOT NULL,
        runtime_definition_id TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS __autobyteus_active_session_by_app
        ON __autobyteus_session_index (application_id)
        WHERE active = 1;

      CREATE TABLE IF NOT EXISTS __autobyteus_session_projection (
        application_session_id TEXT PRIMARY KEY,
        application_id TEXT NOT NULL,
        snapshot_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS __autobyteus_publication_journal (
        journal_sequence INTEGER PRIMARY KEY AUTOINCREMENT,
        event_id TEXT NOT NULL UNIQUE,
        application_id TEXT NOT NULL,
        application_session_id TEXT NOT NULL,
        family TEXT NOT NULL,
        published_at TEXT NOT NULL,
        producer_json TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        acked_at TEXT,
        last_dispatch_attempt_number INTEGER NOT NULL DEFAULT 0,
        last_dispatched_at TEXT,
        last_error_kind TEXT,
        last_error_message TEXT,
        next_attempt_after TEXT
      );

      CREATE TABLE IF NOT EXISTS __autobyteus_publication_dispatch_cursor (
        singleton_id INTEGER PRIMARY KEY CHECK (singleton_id = 1),
        last_acked_journal_sequence INTEGER NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);

    const journalColumns = platformDb
      .prepare(`PRAGMA table_info(__autobyteus_publication_journal)`)
      .all() as Array<{ name: string }>;
    if (!journalColumns.some((column) => column.name === "application_id")) {
      platformDb.exec(`ALTER TABLE __autobyteus_publication_journal ADD COLUMN application_id TEXT NOT NULL DEFAULT ''`);
    }

    platformDb
      .prepare(
        `INSERT OR IGNORE INTO __autobyteus_publication_dispatch_cursor (
           singleton_id,
           last_acked_journal_sequence,
           updated_at
         ) VALUES (1, 0, ?)`,
      )
      .run(new Date().toISOString());
    const now = new Date().toISOString();
    platformDb
      .prepare(
        `INSERT OR IGNORE INTO __autobyteus_storage_meta (meta_key, meta_value, updated_at)
         VALUES ('schema_version', '1', ?)`,
      )
      .run(now);
    platformDb
      .prepare(
        `INSERT INTO __autobyteus_storage_meta (meta_key, meta_value, updated_at)
         VALUES ('application_id', ?, ?)
         ON CONFLICT(meta_key) DO UPDATE SET
           meta_value = excluded.meta_value,
           updated_at = excluded.updated_at`,
      )
      .run(applicationId, now);
  }
}
