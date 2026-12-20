import { shutdownPrisma } from "repository_prisma";
import { readSavedKeyFacts } from "../secret-management/test-vault/saved-key-facts.js";
import { TEST_VAULT_SETTING_NAME } from "autobyteus-ts/secrets/test-vault-setting.js";
import { appConfigProvider } from "../config/app-config-provider.js";
import type { AppConfig } from "../config/app-config.js";
import type { ApplicationDatabaseLocation } from "../config/application-database-location.js";
import { getSecretVaultRuntime } from "../secret-management/secret-vault-runtime.js";
import { selectSecretVaultSource, type SecretVaultSource } from "../secret-management/secret-vault-source.js";
import { runMigrations, type MigrationOutput } from "../startup/migrations.js";
import type { StandaloneApplicationHostConfig } from "./config/standalone-application-host-config.js";
import { materializeStandaloneHostConfig } from "./config/standalone-host-config-materializer.js";

/**
 * The steps that open a standalone data dir, as named parts each composition root calls in its own order: the standalone
 * host (`start-standalone-application-host.ts`) and the operator's configuration command
 * (`standalone-application-configuration.ts`). There is no single opener: the host runs further steps between them.
 */

/**
 * Part 1: creates the data dir and its `.env`, sets `AUTOBYTEUS_SERVER_HOST` from `config` (in the process environment
 * only), and loads the data dir's app config. The database is the data dir's own: the app config derives its location
 * from the data dir and `APP_ENV` (autobyteus-623), so a host and a command of one data dir share it in one environment.
 */
export const loadStandaloneDataDirConfig = async (config: StandaloneApplicationHostConfig): Promise<AppConfig> => {
  await materializeStandaloneHostConfig(config);
  const appConfig = appConfigProvider.initialize({ appDataDir: config.appDataDir });
  appConfig.initialize();
  return appConfig;
};

/**
 * Part 2: migrates the operational database, then selects the vault from the same inputs as every standalone root:
 * `AUTOBYTEUS_TEST_VAULT` from the process environment, else from the data dir's `.env`. So the host and the command
 * always open the same vault for the same data dir and environment. `migrationOutput: "stderr"` keeps the Prisma CLI's
 * lines off stdout, for a command whose stdout carries only its own lines.
 */
export const migrateStandaloneDatabase = (
  appConfig: AppConfig,
  options: { migrationOutput?: MigrationOutput } = {},
): Readonly<{
  databaseLocation: ApplicationDatabaseLocation;
  vaultSource: SecretVaultSource;
}> => {
  runMigrations({
    appRoot: appConfig.getAppRootDir(),
    databaseUrl: appConfig.getOperationalDatabaseUrl(),
    output: options.migrationOutput,
  });
  const databaseLocation = appConfig.getOperationalDatabaseLocation();
  const vaultSource = selectSecretVaultSource({
    testVaultSetting: appConfig.get(TEST_VAULT_SETTING_NAME),
    // Standalone hosts never edit the test vault.
    testVaultEditSetting: undefined,
    savedKeyFacts: readSavedKeyFacts((setting) => appConfig.get(setting)),
    appDataDir: appConfig.getAppDataDir(),
    databaseLocation,
  });
  return { databaseLocation, vaultSource };
};

/** Closes what a root opened: the vault runtime, then Prisma. */
export const closeStandaloneDataDir = async (input: {
  vaultInitializationStarted: boolean;
  prismaInitializationStarted: boolean;
}): Promise<void> => {
  if (input.vaultInitializationStarted) {
    try {
      await getSecretVaultRuntime().close();
    } finally {
      if (input.prismaInitializationStarted) {
        await shutdownPrisma();
      }
    }
  } else if (input.prismaInitializationStarted) {
    await shutdownPrisma();
  }
};
