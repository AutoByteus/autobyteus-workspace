import type { DatabaseSync } from "node:sqlite";
import { ApplicationPlatformStateStore } from "../../application-storage/stores/application-platform-state-store.js";

/** One saved field of an application: a JSON value, or a reference to a vault entry (exactly one of the two). */
export type ApplicationConfigurationRow =
  | Readonly<{ fieldKey: string; valueJson: string; vaultSecretId: null }>
  | Readonly<{ fieldKey: string; valueJson: null; vaultSecretId: string }>;

export type ApplicationConfigurationRowWrite =
  | Readonly<{ fieldKey: string; kind: "VALUE"; valueJson: string }>
  | Readonly<{ fieldKey: string; kind: "SECRET"; vaultSecretId: string }>
  | Readonly<{ fieldKey: string; kind: "CLEAR" }>;

const TABLE_NAME = "__autobyteus_application_configuration_values";

const hasTable = (db: DatabaseSync): boolean => Boolean(
  db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ? LIMIT 1").get(TABLE_NAME),
);

const ensureTableForWrite = (db: DatabaseSync): void => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
      field_key TEXT PRIMARY KEY,
      value_json TEXT,
      vault_secret_id TEXT,
      CHECK ((value_json IS NULL) <> (vault_secret_id IS NULL))
    );
  `);
};

const hydrate = (row: Record<string, unknown>): ApplicationConfigurationRow => (
  row.vault_secret_id === null || row.vault_secret_id === undefined
    ? { fieldKey: String(row.field_key), valueJson: String(row.value_json), vaultSecretId: null }
    : { fieldKey: String(row.field_key), valueJson: null, vaultSecretId: String(row.vault_secret_id) }
);

const listRowsOf = (db: DatabaseSync): ApplicationConfigurationRow[] => {
  if (!hasTable(db)) return [];
  return (db.prepare(`SELECT field_key, value_json, vault_secret_id FROM ${TABLE_NAME} ORDER BY field_key ASC`)
    .all() as Record<string, unknown>[]).map(hydrate);
};

/**
 * An application's configuration rows in its `platform.sqlite`. Storage only: no validation, no vault.
 * The `…Existing…` methods reach the storage of an application that has left the catalog.
 */
export class ApplicationConfigurationValueStore {
  constructor(
    private readonly dependencies: { platformStateStore?: ApplicationPlatformStateStore } = {},
  ) {}

  private get platformStateStore(): ApplicationPlatformStateStore {
    return this.dependencies.platformStateStore ?? new ApplicationPlatformStateStore();
  }

  /** Every saved row; empty when the application has no platform state or no table yet. */
  async listRows(applicationId: string): Promise<ApplicationConfigurationRow[]> {
    return (await this.platformStateStore.withExistingDatabase(applicationId, listRowsOf)) ?? [];
  }

  /**
   * Applies all writes in one transaction. Returns the vault references that the writes replaced or cleared
   * (read inside the transaction, so a concurrent save cannot hide one).
   */
  async applyWrites(applicationId: string, writes: readonly ApplicationConfigurationRowWrite[]): Promise<string[]> {
    return this.platformStateStore.withTransaction(applicationId, (db) => {
      ensureTableForWrite(db);
      const before = new Map(listRowsOf(db).map((row) => [row.fieldKey, row]));
      const upsert = db.prepare(
        `INSERT INTO ${TABLE_NAME} (field_key, value_json, vault_secret_id) VALUES (?, ?, ?)
         ON CONFLICT(field_key) DO UPDATE SET
           value_json = excluded.value_json, vault_secret_id = excluded.vault_secret_id`,
      );
      const remove = db.prepare(`DELETE FROM ${TABLE_NAME} WHERE field_key = ?`);
      const replaced: string[] = [];
      for (const write of writes) {
        const previous = before.get(write.fieldKey)?.vaultSecretId;
        if (previous) replaced.push(previous);
        if (write.kind === "CLEAR") remove.run(write.fieldKey);
        else if (write.kind === "VALUE") upsert.run(write.fieldKey, write.valueJson, null);
        else upsert.run(write.fieldKey, null, write.vaultSecretId);
      }
      return replaced;
    });
  }

  /** Vault references of every secret row of an application, declared or not. Empty when it has no platform state. */
  async listSecretReferencesOfExisting(applicationId: string): Promise<string[]> {
    const rows = await this.platformStateStore.withExistingDatabase(applicationId, listRowsOf);
    return (rows ?? []).flatMap((row) => (row.vaultSecretId ? [row.vaultSecretId] : []));
  }

  /** Deletes every secret row of an application; value rows stay. */
  async deleteSecretRowsOfExisting(applicationId: string): Promise<void> {
    await this.platformStateStore.withExistingTransaction(applicationId, (db) => {
      if (!hasTable(db)) return;
      db.prepare(`DELETE FROM ${TABLE_NAME} WHERE vault_secret_id IS NOT NULL`).run();
    });
  }
}
