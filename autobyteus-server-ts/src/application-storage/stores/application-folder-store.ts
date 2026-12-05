import fs from "node:fs";
import path from "node:path";
import { requireApplicationStorageReady } from "../application-storage-capability.js";
import type { ApplicationStoragePathConfig } from "../utils/application-storage-paths.js";
import type { ApplicationGlobalPlatformStateStore } from "./application-global-platform-state-store.js";

/** A short folder name: the app's local ID when it is one, lower-cased (`lead-radar`). */
const SAFE_FOLDER_NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const FALLBACK_FOLDER_NAME = "app";
const GLOBAL_FOLDER_NAME = "_global";

/** The first name an app with this local ID asks for: its lower-cased local ID, or `app` when that is no safe name. */
export const preferredApplicationFolderName = (localApplicationId: string): string => {
  const lowerCased = localApplicationId.trim().toLowerCase();
  return SAFE_FOLDER_NAME.test(lowerCased) ? lowerCased : FALLBACK_FOLDER_NAME;
};

/**
 * Record A (autobyteus-732): the one stored fact of where an application's folder is, `applications/<folder_name>/`.
 * A row is created once, when an installed app's storage is first prepared (or by the folder migration), and never
 * renamed; uninstalling keeps it, so a reinstall finds its data. Every read and write first requires the
 * `application_storage` capability: nothing reads or allocates a folder before the folder migration is terminal.
 */
export class ApplicationFolderStore {
  constructor(
    private readonly dependencies: {
      appConfig: ApplicationStoragePathConfig;
      globalPlatformStateStore: ApplicationGlobalPlatformStateStore;
    },
  ) {}

  /** The folder name of this application, or `null` when it has none yet. */
  find(applicationId: string): string | null {
    requireApplicationStorageReady();
    return this.dependencies.globalPlatformStateStore.withDatabase((db) => {
      const row = db
        .prepare(`SELECT folder_name FROM __autobyteus_application_folders WHERE application_id = ? LIMIT 1`)
        .get(applicationId) as { folder_name: string } | undefined;
      return row?.folder_name ?? null;
    });
  }

  /**
   * The folder name of this application, allocating one when it has none: the preferred name, then `-2`, `-3`, … A
   * name already recorded or already on disk under `applications/` is taken. The transaction and the UNIQUE column make
   * two allocations of one name impossible.
   */
  allocate(applicationId: string, localApplicationId: string): string {
    requireApplicationStorageReady();
    const applicationsRoot = path.join(this.dependencies.appConfig.getAppDataDir(), "applications");
    return this.dependencies.globalPlatformStateStore.withTransaction((db) => {
      const existing = db
        .prepare(`SELECT folder_name FROM __autobyteus_application_folders WHERE application_id = ? LIMIT 1`)
        .get(applicationId) as { folder_name: string } | undefined;
      if (existing) {
        return existing.folder_name;
      }
      const recorded = new Set(
        (db.prepare(`SELECT folder_name FROM __autobyteus_application_folders`).all() as Array<{ folder_name: string }>)
          .map((row) => row.folder_name),
      );
      const isTaken = (name: string): boolean => recorded.has(name) || fs.existsSync(path.join(applicationsRoot, name));
      const preferred = preferredApplicationFolderName(localApplicationId);
      let folderName = preferred;
      for (let suffix = 2; isTaken(folderName); suffix += 1) {
        folderName = `${preferred}-${suffix}`;
      }
      db.prepare(`INSERT INTO __autobyteus_application_folders (application_id, folder_name) VALUES (?, ?)`)
        .run(applicationId, folderName);
      return folderName;
    });
  }

  /** Every application that has a folder, in ID order: the known applications. */
  listApplicationIds(): string[] {
    requireApplicationStorageReady();
    return this.dependencies.globalPlatformStateStore.withDatabase((db) =>
      (db.prepare(`SELECT application_id FROM __autobyteus_application_folders ORDER BY application_id`)
        .all() as Array<{ application_id: string }>).map((row) => row.application_id));
  }

  /**
   * The folders under `applications/` (other than `_global`) that have no row: folders still waiting for the folder
   * migration. The one read of record A without the capability guard, used only by the devkit `config` readiness
   * decision (SR-006): an empty answer means nothing waits for the move.
   */
  listUnrecordedFolderNames(): string[] {
    const applicationsRoot = path.join(this.dependencies.appConfig.getAppDataDir(), "applications");
    if (!fs.existsSync(applicationsRoot)) return [];
    const folderNames = fs.readdirSync(applicationsRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name !== GLOBAL_FOLDER_NAME)
      .map((entry) => entry.name);
    if (folderNames.length === 0) return [];
    const recorded = this.dependencies.globalPlatformStateStore.withDatabase((db) => new Set(
      (db.prepare(`SELECT folder_name FROM __autobyteus_application_folders`).all() as Array<{ folder_name: string }>)
        .map((row) => row.folder_name),
    ));
    return folderNames.filter((name) => !recorded.has(name)).sort();
  }

  /**
   * The application whose folder holds this path (`<appData>/applications/<folder_name>/…`), or `null`: the
   * folder-owner rule (record H).
   */
  applicationIdOfPath(rootPath: string): string | null {
    requireApplicationStorageReady();
    const applicationsRoot = path.resolve(this.dependencies.appConfig.getAppDataDir(), "applications");
    const relative = path.relative(applicationsRoot, path.resolve(rootPath));
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return null;
    const folderName = relative.split(path.sep)[0];
    return this.dependencies.globalPlatformStateStore.withDatabase((db) => {
      const row = db
        .prepare(`SELECT application_id FROM __autobyteus_application_folders WHERE folder_name = ? LIMIT 1`)
        .get(folderName) as { application_id: string } | undefined;
      return row?.application_id ?? null;
    });
  }
}
