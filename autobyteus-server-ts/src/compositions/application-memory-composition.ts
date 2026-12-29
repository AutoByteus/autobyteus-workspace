import { bindMemoryHomeRule, MemoryHomeRule } from "../agent-memory/services/memory-home-rule.js";
import { memoryHomesOf } from "../agent-memory/store/memory-homes.js";
import { parseCanonicalApplicationId } from "../application-bundles/utils/application-bundle-identity.js";
import { applicationIdOfDefinition } from "../application-bundles/utils/application-of-definition.js";
import { ApplicationFolderStore } from "../application-storage/stores/application-folder-store.js";
import { ApplicationGlobalPlatformStateStore } from "../application-storage/stores/application-global-platform-state-store.js";
import type { AppConfig } from "../config/app-config.js";
import { bindMemorySyncFolders, type MemorySyncFolders } from "../memory-sync/source/memory-sync-folders.js";

/**
 * Each host gives its process the rule of where a new run's memory goes, before it serves: an application's folder comes
 * from record A, which gives an application its folder when it has none, and a definition's application from its ID.
 */
export const bindApplicationMemory = (appConfig: AppConfig): void => {
  const folders = new ApplicationFolderStore({ appConfig, globalPlatformStateStore: new ApplicationGlobalPlatformStateStore(appConfig) });
  bindMemoryHomeRule(new MemoryHomeRule({
    folderOfApplication: (applicationId) => {
      const application = parseCanonicalApplicationId(applicationId);
      if (!application) throw new Error(`'${applicationId}' is not an application ID, so it has no memory folder.`);
      return folders.allocate(applicationId, application.localApplicationId);
    },
    applicationOfDefinition: applicationIdOfDefinition,
  }));
};

/** The run folders Memory Sync copies: those of every memory home, listed at each scan. */
export const memorySyncFoldersOf = (memoryDir: string): MemorySyncFolders => {
  const homes = memoryHomesOf(memoryDir);
  return () => homes.list().flatMap((home) => [
    { kind: "agents" as const, rootDir: home.runRootDir("agent") },
    { kind: "agent_teams" as const, rootDir: home.runRootDir("agent_team") },
  ]);
};

/** Studio gives its process the folders before it serves; the standalone host runs no Memory Sync. */
export const giveMemorySyncItsFolders = (appConfig: AppConfig): void => {
  bindMemorySyncFolders(memorySyncFoldersOf(appConfig.getMemoryDir()));
};
