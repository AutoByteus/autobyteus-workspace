import { ApplicationRunVisibility } from "../run-history/services/application-run-visibility.js";
import type {
  ApplicationRunOf,
  ApplicationRunOwnersReader,
} from "../runtime-management/domain/application-owned-run.js";
import type { WorkspaceManager } from "../workspaces/workspace-manager.js";

/** What the studio's run services, run lists and Workspaces read of the application platform (autobyteus-732). */
export type LateApplicationHost = Readonly<{
  /** SR-007: the studio's stop of an app's run goes through the app's host. */
  applicationRunOf: ApplicationRunOf;
  /** DS-007: which runs and folders the user's lists show. */
  runVisibility: ApplicationRunVisibility;
  bind(host: Readonly<{ applicationRunOf: ApplicationRunOf; runOwners: ApplicationRunOwnersReader }>): () => void;
}>;

/**
 * The application platform's answers for the studio, bound once the platform exists: it is composed after the run
 * services and Workspaces. Until then, and after release, no run or folder is an application's. Workspaces (a process
 * singleton) gets the visibility here.
 */
export const createLateApplicationHost = (
  workspaces: Pick<WorkspaceManager, "useApplicationRunVisibility">,
): LateApplicationHost => {
  let bound: Readonly<{ applicationRunOf: ApplicationRunOf; runOwners: ApplicationRunOwnersReader }> | null = null;
  const runVisibility = new ApplicationRunVisibility({
    owners: {
      ownersOfRuns: async (runIds) => (bound ? bound.runOwners.ownersOfRuns(runIds) : new Map()),
      folderOwner: async (rootPath) => (bound ? bound.runOwners.folderOwner(rootPath) : null),
    },
  });
  workspaces.useApplicationRunVisibility(runVisibility);
  return Object.freeze({
    applicationRunOf: async (runId: string) => (bound ? bound.applicationRunOf(runId) : null),
    runVisibility,
    bind: (host) => {
      bound = host;
      return () => { if (bound === host) bound = null; };
    },
  });
};
