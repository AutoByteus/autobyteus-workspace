import fs from "node:fs";
import type { DatabaseSync } from "node:sqlite";
import { openApplicationDatabase } from "../utils/open-application-database.js";
import type { ApplicationStorageLayout } from "../domain/models.js";
import type { ApplicationStorageLifecycleService } from "../services/application-storage-lifecycle-service.js";

export type ApplicationExistingStatePresence = "PRESENT" | "ABSENT";

export class ApplicationPlatformStateStore {
  constructor(
    private readonly dependencies: {
      storageLifecycleService: ApplicationStorageLifecycleService;
    },
  ) {}

  private get storageLifecycleService(): ApplicationStorageLifecycleService {
    return this.dependencies.storageLifecycleService;
  }

  /**
   * The applications with persisted platform state (autobyteus-732, SR-011): the folder rows (record A) whose
   * `db/platform.sqlite` exists. Not every A row: install writes one before the app has any platform state, and removal
   * keeps it so a reinstall gets the same folder. Recovery, reconciliation and event resume read this list.
   */
  async listApplicationIdsWithPlatformState(): Promise<string[]> {
    return this.storageLifecycleService.listApplicationIds()
      .filter((applicationId) => this.hasPlatformState(applicationId));
  }

  async getExistingStatePresence(applicationId: string): Promise<ApplicationExistingStatePresence> {
    return this.hasPlatformState(applicationId) ? "PRESENT" : "ABSENT";
  }

  /** The one test of "has persisted platform state": a folder record whose `db/platform.sqlite` exists. */
  private hasPlatformState(applicationId: string): boolean {
    const layout = this.storageLifecycleService.findStorageLayout(applicationId);
    return Boolean(layout && fs.existsSync(layout.platformDatabasePath));
  }

  async withDatabase<T>(
    applicationId: string,
    fn: (db: DatabaseSync, layout: ApplicationStorageLayout) => T,
  ): Promise<T> {
    const layout = await this.storageLifecycleService.ensurePlatformStatePrepared(applicationId);
    const db = openApplicationDatabase(layout.platformDatabasePath);
    try {
      return fn(db, layout);
    } finally {
      db.close();
    }
  }

  /** Opens only existing platform state and enforces a read-only SQLite handle. */
  async withExistingDatabase<T>(
    applicationId: string,
    fn: (db: DatabaseSync, layout: ApplicationStorageLayout) => T,
  ): Promise<T | null> {
    const layout = this.storageLifecycleService.findStorageLayout(applicationId);
    if (!layout || !fs.existsSync(layout.platformDatabasePath)) {
      return null;
    }

    const db = openApplicationDatabase(layout.platformDatabasePath, { readOnly: true });
    try {
      return fn(db, layout);
    } finally {
      db.close();
    }
  }

  async withTransaction<T>(
    applicationId: string,
    fn: (db: DatabaseSync, layout: ApplicationStorageLayout) => T,
  ): Promise<T> {
    return this.withDatabase(
      applicationId,
      (db, layout) => this.runTransaction(db, layout, fn),
    );
  }

  /** Runs an explicit mutation against existing platform state without preparing new storage. */
  async withExistingTransaction<T>(
    applicationId: string,
    fn: (db: DatabaseSync, layout: ApplicationStorageLayout) => T,
  ): Promise<T | null> {
    const layout = this.storageLifecycleService.findStorageLayout(applicationId);
    if (!layout || !fs.existsSync(layout.platformDatabasePath)) {
      return null;
    }

    const db = openApplicationDatabase(layout.platformDatabasePath);
    try {
      return this.runTransaction(db, layout, fn);
    } finally {
      db.close();
    }
  }

  private runTransaction<T>(
    db: DatabaseSync,
    layout: ApplicationStorageLayout,
    fn: (db: DatabaseSync, layout: ApplicationStorageLayout) => T,
  ): T {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn(db, layout);
      db.exec("COMMIT");
      return result;
    } catch (error) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // no-op
      }
      throw error;
    }
  }
}
