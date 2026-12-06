import type { ApplicationBundleService } from "../../src/application-bundles/services/application-bundle-service.js";
import { parseCanonicalApplicationId } from "../../src/application-bundles/utils/application-bundle-identity.js";
import { configureApplicationStorageCapability } from "../../src/application-storage/application-storage-capability.js";
import type { ApplicationStorageLayout } from "../../src/application-storage/domain/models.js";
import type { ApplicationMigrationService } from "../../src/application-storage/services/application-migration-service.js";
import { ApplicationStorageLifecycleService } from "../../src/application-storage/services/application-storage-lifecycle-service.js";
import { ApplicationFolderStore } from "../../src/application-storage/stores/application-folder-store.js";
import { ApplicationGlobalPlatformStateStore } from "../../src/application-storage/stores/application-global-platform-state-store.js";
import { ApplicationPlatformStateStore } from "../../src/application-storage/stores/application-platform-state-store.js";
import {
  buildApplicationStorageLayout,
  type ApplicationStoragePathConfig,
} from "../../src/application-storage/utils/application-storage-paths.js";

export type TestApplicationStorage = Readonly<{
  appConfig: ApplicationStoragePathConfig;
  globalPlatformStateStore: ApplicationGlobalPlatformStateStore;
  folderStore: ApplicationFolderStore;
  storageLifecycleService: ApplicationStorageLifecycleService;
  platformStateStore: ApplicationPlatformStateStore;
  /**
   * An application's layout, allocating its folder record when it has none (a row only: nothing is created on disk), so
   * a test can name a database path before the code under test prepares it.
   */
  layoutOf(applicationId: string): ApplicationStorageLayout;
}>;

/**
 * Application storage composed as both hosts compose it (`build-application-platform-runtime.ts`), with the
 * `application_storage` capability ready (the folder migration terminal), for tests on a synthesized data dir.
 */
export const createTestApplicationStorage = (input: {
  appConfig: ApplicationStoragePathConfig;
  applicationBundleService: Pick<ApplicationBundleService, "getApplicationById">;
  migrationService?: ApplicationMigrationService;
}): TestApplicationStorage => {
  configureApplicationStorageCapability(true);
  const localIdOf = (applicationId: string): string =>
    parseCanonicalApplicationId(applicationId)?.localApplicationId ?? applicationId;
  // Test bundles are often partial (`{ id }`); allocation names a folder by the local ID, so a missing one is derived.
  const applicationBundleService: Pick<ApplicationBundleService, "getApplicationById"> = {
    getApplicationById: async (applicationId) => {
      const bundle = await input.applicationBundleService.getApplicationById(applicationId);
      return bundle && !bundle.localApplicationId ? { ...bundle, localApplicationId: localIdOf(applicationId) } : bundle;
    },
  };
  const globalPlatformStateStore = new ApplicationGlobalPlatformStateStore(input.appConfig);
  const folderStore = new ApplicationFolderStore({ appConfig: input.appConfig, globalPlatformStateStore });
  const storageLifecycleService = new ApplicationStorageLifecycleService({
    appConfig: input.appConfig,
    applicationBundleService,
    folderStore,
    ...(input.migrationService ? { migrationService: input.migrationService } : {}),
  });
  return Object.freeze({
    appConfig: input.appConfig,
    globalPlatformStateStore,
    folderStore,
    storageLifecycleService,
    platformStateStore: new ApplicationPlatformStateStore({ storageLifecycleService }),
    layoutOf: (applicationId: string) => buildApplicationStorageLayout(
      input.appConfig,
      applicationId,
      folderStore.find(applicationId) ?? folderStore.allocate(applicationId, localIdOf(applicationId)),
    ),
  });
};
