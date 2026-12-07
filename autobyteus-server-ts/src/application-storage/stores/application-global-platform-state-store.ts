import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { openApplicationDatabase } from "../utils/open-application-database.js";
import type { ApplicationStoragePathConfig } from "../utils/application-storage-paths.js";

const ensureGlobalDatabasePrepared = (appConfig: ApplicationStoragePathConfig): string => {
  const databasePath = path.join(
    appConfig.getAppDataDir(),
    "applications",
    "_global",
    "db",
    "orchestration.sqlite",
  );
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const db = openApplicationDatabase(databasePath);
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS __autobyteus_application_run_lookup (
        run_id TEXT PRIMARY KEY,
        application_id TEXT NOT NULL,
        binding_id TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS __autobyteus_application_run_lookup_by_binding
        ON __autobyteus_application_run_lookup (application_id, binding_id);
      CREATE TABLE IF NOT EXISTS __autobyteus_application_folders (
        application_id TEXT PRIMARY KEY,
        folder_name TEXT NOT NULL UNIQUE
      );
      CREATE TABLE IF NOT EXISTS __autobyteus_user_stopped_applications (
        application_id TEXT PRIMARY KEY
      );
      CREATE TABLE IF NOT EXISTS __autobyteus_application_link_trust (
        application_id TEXT PRIMARY KEY
      );
    `);
  } finally {
    db.close();
  }
  return databasePath;
};

export class ApplicationGlobalPlatformStateStore {
  constructor(private readonly appConfig: ApplicationStoragePathConfig) {}

  withDatabase<T>(fn: (db: DatabaseSync) => T): T {
    const db = openApplicationDatabase(ensureGlobalDatabasePrepared(this.appConfig));
    try {
      return fn(db);
    } finally {
      db.close();
    }
  }

  withTransaction<T>(fn: (db: DatabaseSync) => T): T {
    return this.withDatabase((db) => {
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = fn(db);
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
    });
  }
}
