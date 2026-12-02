import { initializePrisma } from "repository_prisma";
import type {
  ApplicationConfigurationChange,
  ApplicationConfigurationView,
} from "@autobyteus/application-sdk-contracts";
import { validateStandaloneApplicationPackage } from "../application-platform/launch-configuration/application-standalone-package-validator.js";
import { ApplicationConfigurationSecrets } from "../application-platform/configuration/application-configuration-secrets.js";
import { ApplicationConfigurationService } from "../application-platform/configuration/application-configuration-service.js";
import { ApplicationConfigurationValueStore } from "../application-platform/configuration/application-configuration-value-store.js";
import { ApplicationStorageLifecycleService } from "../application-storage/services/application-storage-lifecycle-service.js";
import { ApplicationPlatformStateStore } from "../application-storage/stores/application-platform-state-store.js";
import { getSecretVaultRuntime } from "../secret-management/secret-vault-runtime.js";
import { resolveStandaloneApplicationHostConfig } from "./config/standalone-application-host-config.js";
import {
  closeStandaloneDataDir,
  loadStandaloneDataDirConfig,
  migrateStandaloneDatabase,
} from "./standalone-data-dir.js";

/** A write of a running host held the data dir's database; nothing changed. Fixed text: it never carries a value. */
export class StandaloneDataDirBusyError extends Error {
  constructor() {
    super("The standalone data dir is busy; run the command again.");
    this.name = "StandaloneDataDirBusyError";
  }
}

/** One standalone application's configuration, for an operator command in its own process (autobyteus-39 REQ-008). */
export type StandaloneApplicationConfiguration = Readonly<{
  applicationId: string;
  getView(): Promise<ApplicationConfigurationView>;
  saveChanges(changes: readonly ApplicationConfigurationChange[]): Promise<ApplicationConfigurationView>;
  close(): Promise<void>;
}>;

const isSqliteBusy = (error: unknown): boolean => {
  const candidate = error as { errcode?: unknown; code?: unknown; message?: unknown } | null;
  return candidate?.errcode === 5
    || candidate?.code === "SQLITE_BUSY"
    || (typeof candidate?.message === "string" && /\b(SQLITE_BUSY|database is locked)\b/.test(candidate.message));
};

/** Runs one step; a busy database becomes the fixed, value-free refusal. */
const busyAware = async <T>(step: () => Promise<T>): Promise<T> => {
  try {
    return await step();
  } catch (error) {
    if (isSqliteBusy(error)) throw new StandaloneDataDirBusyError();
    throw error;
  }
};

/**
 * Opens one standalone application's configuration in a standalone data dir: validates the package as the host does,
 * derives the application ID as the host does, opens the data dir with the host's own parts (Part 1, Part 2, Prisma,
 * the same vault), and composes `ApplicationConfigurationService`. It builds no platform runtime: no worker, no runs,
 * no server. The configuration rows and vault entries it writes are the ones a running host reads on its next read.
 */
export const openStandaloneApplicationConfiguration = async (input: {
  packageRoot: string;
  localApplicationId: string;
  appDataDir: string;
}): Promise<StandaloneApplicationConfiguration> => {
  // No host or port: the host's own defaults, so AUTOBYTEUS_SERVER_HOST is what a host of this data dir has by default.
  const config = resolveStandaloneApplicationHostConfig({
    packageRoot: input.packageRoot,
    localApplicationId: input.localApplicationId,
    appDataDir: input.appDataDir,
  });
  const { selection, bundleService } = await validateStandaloneApplicationPackage({
    packageRoot: config.packageRoot,
    localApplicationId: config.localApplicationId,
  });
  let prismaInitializationStarted = false;
  let vaultInitializationStarted = false;
  try {
    const appConfig = await loadStandaloneDataDirConfig(config);
    const { databaseLocation, vaultSource } = await busyAware(async () =>
      migrateStandaloneDatabase(appConfig, { migrationOutput: "stderr" }));
    prismaInitializationStarted = true;
    await initializePrisma({ datasourceUrl: databaseLocation.databaseUrl });
    vaultInitializationStarted = true;
    await busyAware(() => getSecretVaultRuntime().initialize(vaultSource));

    const storageLifecycleService = new ApplicationStorageLifecycleService({
      appConfig,
      applicationBundleService: bundleService,
    });
    const service = new ApplicationConfigurationService({
      bundleService,
      store: new ApplicationConfigurationValueStore({
        platformStateStore: new ApplicationPlatformStateStore({ appConfig, storageLifecycleService }),
      }),
      secrets: new ApplicationConfigurationSecrets(() => getSecretVaultRuntime().requireService()),
    });
    const applicationId = selection.applicationId;
    let closePromise: Promise<void> | null = null;
    return Object.freeze({
      applicationId,
      getView: () => busyAware(() => service.getView(applicationId)),
      saveChanges: (changes: readonly ApplicationConfigurationChange[]) =>
        busyAware(() => service.saveChanges(applicationId, changes)),
      close: () => {
        closePromise ??= closeStandaloneDataDir({ vaultInitializationStarted, prismaInitializationStarted });
        return closePromise;
      },
    });
  } catch (error) {
    await closeStandaloneDataDir({ vaultInitializationStarted, prismaInitializationStarted });
    throw error;
  }
};
