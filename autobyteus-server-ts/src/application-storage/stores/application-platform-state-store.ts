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

  /** The applications that have a folder (record A). */
  async listKnownApplicationIds(): Promise<string[]> {
    return this.storageLifecycleService.listApplicationIds();
  }

  async getExistingStatePresence(applicationId: string): Promise<ApplicationExistingStatePresence> {
    const layout = this.storageLifecycleService.findStorageLayout(applicationId);
    return layout && fs.existsSync(layout.platformDatabasePath) ? "PRESENT" : "ABSENT";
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
