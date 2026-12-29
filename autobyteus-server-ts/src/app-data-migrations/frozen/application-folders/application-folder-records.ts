import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/*
 * Record A as the migrations write it (autobyteus-732, autobyteus-978): `__autobyteus_application_folders` in the global
 * application database, the schema current code creates (`application-global-platform-state-store.ts`), copied here so
 * a migration owns what it writes.
 */

const BUSY_TIMEOUT_MS = 5000;

export type ApplicationFolderRow = Readonly<{ applicationId: string; folderName: string }>;

export const applicationsRootOf = (appDataDir: string): string => path.join(appDataDir, "applications");

/** The global application folder, never an application's. */
export const GLOBAL_FOLDER_NAME = "_global";

export class ApplicationFolderRecords {
  private readonly db: DatabaseSync;

  private constructor(databasePath: string) {
    this.db = new DatabaseSync(databasePath, { timeout: BUSY_TIMEOUT_MS });
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS __autobyteus_application_folders (
        application_id TEXT PRIMARY KEY,
        folder_name TEXT NOT NULL UNIQUE
      );
    `);
  }

  static open(appDataDir: string): ApplicationFolderRecords {
    const databasePath = path.join(applicationsRootOf(appDataDir), GLOBAL_FOLDER_NAME, "db", "orchestration.sqlite");
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
    return new ApplicationFolderRecords(databasePath);
  }

  list(): ApplicationFolderRow[] {
    return (this.db.prepare(`SELECT application_id, folder_name FROM __autobyteus_application_folders ORDER BY application_id`)
      .all() as Array<{ application_id: string; folder_name: string }>)
      .map((row) => ({ applicationId: row.application_id, folderName: row.folder_name }));
  }

  insert(row: ApplicationFolderRow): void {
    this.db.prepare(`INSERT INTO __autobyteus_application_folders (application_id, folder_name) VALUES (?, ?)`)
      .run(row.applicationId, row.folderName);
  }

  close(): void {
    this.db.close();
  }
}
