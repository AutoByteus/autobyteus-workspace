import { KEYRING_IDS } from "../../../src/secret-management/catalog/provider-credential-catalog.js";
import { getSecretVaultRuntime } from "../../../src/secret-management/secret-vault-runtime.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { useMigratedTestDatabase } from "../../helpers/migrated-test-database.js";
import { closeLiveServerVault, initializeLiveServerVault } from "../../../../test-support/test-vault/live-server-vault.js";

/** Only for in-process fixtures that initialize the application DB but skip startup's label-saved-keys migration. */
export const initializeTestKeyrings = () =>
  getSecretVaultRuntime().requireOwners().ownKeyrings.labelSavedKeys(KEYRING_IDS, {});

/** A synthetic writer must not seed the database shared by the rest of the test process. */
export async function openFixtureKeyrings() {
  const config = appConfigProvider.config;
  if (!config.isInitialized()) config.initialize();
  const databaseLocation = config.getOperationalDatabaseLocation();
  const restore = await useMigratedTestDatabase(databaseLocation);
  const close = async () => {
    try { await closeLiveServerVault(); } finally { await restore(); }
  };
  try {
    const source = await initializeLiveServerVault({ databaseLocation, appDataDir: config.getAppDataDir() });
    if (source.testTarget) throw new Error("This fixture must use only its own synthetic keys");
    await initializeTestKeyrings();
    return close;
  } catch (error) {
    await close();
    throw error;
  }
}
