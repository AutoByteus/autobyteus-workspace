import { readShowApplicationRuns } from "../../config/show-application-runs-setting.js";
import {
  RunOwnedByApplicationError,
  type ApplicationRunOwnersReader,
  type RunOwnerApplication,
} from "../../runtime-management/domain/application-owned-run.js";

/** One list's answer for its runs: whether each is listed, and the app that owns it (record G). */
export type ApplicationRunListView = Readonly<{
  isListed(runId: string): boolean;
  ownerOf(runId: string): RunOwnerApplication | null;
}>;

/**
 * What the user's run list and Workspaces show of installed applications' runs and folders (autobyteus-732, DS-007),
 * by one rule: while "Show application runs" (setting I) is off they are left out; while it is on they are listed,
 * labelled with their app; a removed app's runs and folders are ordinary. Delete of an installed app's run is refused.
 */
export class ApplicationRunVisibility {
  constructor(private readonly dependencies: Readonly<{
    owners: ApplicationRunOwnersReader;
    readShowApplicationRuns?: () => boolean;
  }>) {}

  async viewOfRuns(runIds: readonly string[]): Promise<ApplicationRunListView> {
    const show = this.showApplicationRuns();
    const owners = await this.dependencies.owners.ownersOfRuns(runIds);
    return Object.freeze({
      isListed: (runId: string) => show || !owners.has(runId),
      ownerOf: (runId: string) => owners.get(runId) ?? null,
    });
  }

  /** The owner shown on a run's view (G), whatever the setting: an opened app run is read-only. */
  async ownerOfRun(runId: string): Promise<RunOwnerApplication | null> {
    return (await this.dependencies.owners.ownersOfRuns([runId])).get(runId) ?? null;
  }

  /** The owner of a folder (H), whatever the setting. */
  folderOwner(rootPath: string): Promise<RunOwnerApplication | null> {
    return this.dependencies.owners.folderOwner(rootPath);
  }

  /** Whether Workspaces lists this folder: an installed app's folder only while the setting is on. */
  async isFolderListed(rootPath: string): Promise<boolean> {
    return this.showApplicationRuns() || !(await this.folderOwner(rootPath));
  }

  /** Refuses the delete of a run an installed application owns: its bindings and Agent activity point at it. */
  async requireDeletable(runId: string): Promise<void> {
    const owner = await this.ownerOfRun(runId);
    if (owner) {
      throw new RunOwnedByApplicationError(runId, `This run belongs to ${owner.name}. Delete it in ${owner.name}, or remove the application to delete its runs.`);
    }
  }

  private showApplicationRuns(): boolean {
    return (this.dependencies.readShowApplicationRuns ?? readShowApplicationRuns)();
  }
}
