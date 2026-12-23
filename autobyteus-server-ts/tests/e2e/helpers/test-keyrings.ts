import { disableEnvironmentProviderApiKeySource } from "autobyteus-ts/secrets/provider-api-key-resolver.js";
import { KEYRING_IDS } from "../../../src/secret-management/catalog/provider-credential-catalog.js";
import { getSecretVaultRuntime, resetSecretVaultRuntimeForTests } from "../../../src/secret-management/secret-vault-runtime.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { useMigratedTestDatabase } from "../../helpers/migrated-test-database.js";

/**
 * Opens the vault of this node's own data folder, as server startup does (autobyteus-623), and answers its close: a
 * migrated copy of the test database, with Prisma bound to it. Call it before the server starts.
 */
export const openOwnVault = async (): Promise<() => Promise<void>> => {
  const config = appConfigProvider.config;
  if (!config.isInitialized()) config.initialize();
  const location = config.getOperationalDatabaseLocation();
  const restore = await useMigratedTestDatabase(location);
  const close = async () => {
    try { await resetSecretVaultRuntimeForTests(); } finally { await restore(); }
  };
  try {
    disableEnvironmentProviderApiKeySource();
    await resetSecretVaultRuntimeForTests();
    await getSecretVaultRuntime().initialize({ kind: "application", location });
    return close;
  } catch (error) {
    await close();
    throw error;
  }
};

/**
 * The node's own vault with its keyring index, which the startup migration label-saved-keys makes on a real server: for
 * a suite that saves synthetic keys.
 */
export const openFixtureKeyrings = async (): Promise<() => Promise<void>> => {
  const close = await openOwnVault();
  try {
    await getSecretVaultRuntime().requireOwners().ownKeyrings.labelSavedKeys(KEYRING_IDS, {});
    return close;
  } catch (error) {
    await close();
    throw error;
  }
};
