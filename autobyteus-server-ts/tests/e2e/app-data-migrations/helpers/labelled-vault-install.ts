import { DatabaseSync } from "node:sqlite";
import { expect } from "vitest";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { secretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import { executeGraphql, startBuiltTestServer, testRuntimeDatabase } from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { SecretVaultRuntime } from "../../../../src/secret-management/secret-vault-runtime.js";
import { useMigratedTestDatabase } from "../../../helpers/migrated-test-database.js";
import { faithfulUpgradeLedger, migrationsFrom } from "./faithful-upgrade-ledger.js";

export const conversion = "20270102_provider_organizations";
type Migration = { migrationId: string; status: string; attempts: number };
export const migrations = async (url: string) => (await executeGraphql<{ getAppDataMigrations: Migration[] }>(
  url, "{ getAppDataMigrations { migrationId status attempts } }")).getAppDataMigrations;

export function withDatabase<T>(root: string, run: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(testRuntimeDatabase(root).databasePath);
  try { return run(db); } finally { db.close(); }
}

/** Only on a stopped, test-owned node. Use the same encrypted store but freeze the v1.5.24-beta.7 record format here. */
export async function withVault<T>(root: string, run: (runtime: SecretVaultRuntime) => Promise<T>): Promise<T> {
  const location = testRuntimeDatabase(root);
  const restore = await useMigratedTestDatabase(location);
  const vault = new SecretVaultRuntime();
  try {
    await vault.initialize({ kind: "application", location });
    return await run(vault);
  } finally { await vault.close(); await restore(); }
}

export const entry = (id: string, text: string) => ({ id: secretId(id), value: SecretValue.fromString(text) });

export async function labelledInstall(root: string, records: ReturnType<typeof entry>[]) {
  const ledger = await faithfulUpgradeLedger({
    databaseFile: testRuntimeDatabase(root).databasePath,
    firstStart: async () => {
      const first = await startBuiltTestServer({ runtimeRoot: root });
      try {
        const rows = await migrations(first.serverUrl);
        expect(rows.find(row => row.migrationId === conversion)?.status).toBe("SUCCEEDED");
        // The Settings query need not sort its rows in registration order.
        return withDatabase(root, db => db.prepare("SELECT migration_id FROM app_data_migration_records ORDER BY id")
          .all().map(row => String(row.migration_id)));
      } finally { await first.stop(); }
    },
    neverRan: migrationsFrom(conversion), recordedRetired: [],
  });
  // This release's SQL and app-data ledgers end just before the two organization migrations.
  withDatabase(root, db => {
    db.exec("ALTER TABLE token_usage_run_runtime_models DROP COLUMN provider_organization_id;" +
      "ALTER TABLE token_usage_analytics_daily_facets DROP COLUMN provider_organization_id;");
    expect(db.prepare("DELETE FROM _prisma_migrations WHERE migration_name = ?")
      .run("20270102120000_provider_organization_usage").changes).toBe(1);
  });
  await withVault(root, vault => vault.requireOwners().entries.write({
    save: records, remove: [secretId("vault.provider-organizations")],
  }));
  return ledger;
}
