import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import { isApplicationStorageReady } from "../../application-storage/application-storage-capability.js";
import type { ApplicationFolderStore } from "../../application-storage/stores/application-folder-store.js";
import type {
  ApplicationRunOwnersReader,
  RunOwnerApplication,
} from "../../runtime-management/domain/application-owned-run.js";
import type { ApplicationRunLookupStore } from "../stores/application-run-lookup-store.js";

/**
 * Which installed application owns a run or a folder (autobyteus-732, DS-007): a run through the run lookup, which keeps
 * an app's runs as long as their binding record exists (SR-008); a folder through record A, by the folder prefix
 * `<appData>/applications/<folder_name>/`. A removed application owns nothing: its runs and folders are ordinary.
 */
export class ApplicationRunOwners implements ApplicationRunOwnersReader {
  constructor(private readonly dependencies: Readonly<{
    lookupStore: Pick<ApplicationRunLookupStore, "getLookupsByRunIds">;
    folderStore: Pick<ApplicationFolderStore, "applicationIdOfPath">;
    bundleService: Pick<ApplicationBundleService, "getApplicationById">;
    isStorageReady?: () => boolean;
  }>) {}

  async ownerOfRun(runId: string): Promise<RunOwnerApplication | null> {
    return (await this.ownersOfRuns([runId])).get(runId) ?? null;
  }

  async ownersOfRuns(runIds: readonly string[]): Promise<ReadonlyMap<string, RunOwnerApplication>> {
    const installed = new Map<string, Promise<RunOwnerApplication | null>>();
    const owners = new Map<string, RunOwnerApplication>();
    for (const [runId, lookup] of this.dependencies.lookupStore.getLookupsByRunIds(runIds)) {
      if (!installed.has(lookup.applicationId)) installed.set(lookup.applicationId, this.installedOwner(lookup.applicationId));
      const owner = await installed.get(lookup.applicationId)!;
      if (owner) owners.set(runId, owner);
    }
    return owners;
  }

  /** Null while application storage is held (SR-005): record A is not read, and app folders list as ordinary folders. */
  async folderOwner(rootPath: string): Promise<RunOwnerApplication | null> {
    if (!(this.dependencies.isStorageReady ?? isApplicationStorageReady)()) return null;
    const applicationId = this.dependencies.folderStore.applicationIdOfPath(rootPath);
    return applicationId ? this.installedOwner(applicationId) : null;
  }

  private async installedOwner(applicationId: string): Promise<RunOwnerApplication | null> {
    const bundle = await this.dependencies.bundleService.getApplicationById(applicationId);
    return bundle ? Object.freeze({ applicationId, name: bundle.name }) : null;
  }
}
