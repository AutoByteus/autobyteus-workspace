import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

/*
 * Frozen copy (autobyteus-732): the released rule that found which application a storage folder belongs to, from
 * `application-storage/stores/application-platform-state-store.ts` as released before short folders: the application
 * ID in `__autobyteus_storage_meta`, then the first ID a recovery query finds, then the decoded folder name (a hashed
 * name decodes to nothing).
 */

const BUSY_TIMEOUT_MS = 5000;

const storedId = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized ? normalized : null;
};

const decodeReadableStorageKey = (storageKey: string): string | null => {
  if (/^[^/]+__[^/]+__[a-f0-9]{64}$/i.test(storageKey)) return null;
  try {
    return storedId(decodeURIComponent(storageKey));
  } catch {
    return null;
  }
};

const RECOVERY_QUERIES: ReadonlyArray<[string, string]> = [
  ["__autobyteus_session_index", `SELECT application_id FROM __autobyteus_session_index WHERE application_id <> '' LIMIT 1`],
  ["__autobyteus_session_projection", `SELECT application_id FROM __autobyteus_session_projection WHERE application_id <> '' LIMIT 1`],
  ["__autobyteus_publication_journal", `SELECT application_id FROM __autobyteus_publication_journal WHERE application_id <> '' LIMIT 1`],
  ["__autobyteus_run_bindings", `SELECT json_extract(summary_json, '$.applicationId') AS application_id FROM __autobyteus_run_bindings WHERE json_extract(summary_json, '$.applicationId') IS NOT NULL AND json_extract(summary_json, '$.applicationId') <> '' LIMIT 1`],
  ["__autobyteus_execution_event_journal", `SELECT application_id FROM __autobyteus_execution_event_journal WHERE application_id <> '' LIMIT 1`],
];

/** The application ID a `db/platform.sqlite` names, or `null` (no file, unreadable, or naming none). */
export const readReleasedApplicationIdFromDatabase = (databasePath: string): string | null => {
  if (!fs.existsSync(databasePath) || !fs.statSync(databasePath).isFile()) return null;
  let db: DatabaseSync | null = null;
  try {
    db = new DatabaseSync(databasePath, { readOnly: true, timeout: BUSY_TIMEOUT_MS });
    const tables = new Set((db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all() as Array<{ name: string }>)
      .map((table) => table.name));
    if (tables.has("__autobyteus_storage_meta")) {
      const row = db.prepare(`SELECT meta_value FROM __autobyteus_storage_meta WHERE meta_key = 'application_id' LIMIT 1`)
        .get() as { meta_value: string | null } | undefined;
      const id = storedId(row?.meta_value ?? null);
      if (id) return id;
    }
    for (const [tableName, sql] of RECOVERY_QUERIES) {
      if (!tables.has(tableName)) continue;
      const row = db.prepare(sql).get() as { application_id: string | null } | undefined;
      const id = storedId(row?.application_id ?? null);
      if (id) return id;
    }
    return null;
  } catch {
    return null;
  } finally {
    db?.close();
  }
};

/**
 * The application a released storage folder belongs to, by the released rule: only a folder with a `db/platform.sqlite`
 * file was a storage folder. `null` when the rule finds none.
 */
export const releasedApplicationIdOfFolder = (folderPath: string): string | null => {
  const databasePath = path.join(folderPath, "db", "platform.sqlite");
  if (!fs.existsSync(databasePath) || !fs.statSync(databasePath).isFile()) return null;
  return readReleasedApplicationIdFromDatabase(databasePath) ?? decodeReadableStorageKey(path.basename(folderPath));
};
