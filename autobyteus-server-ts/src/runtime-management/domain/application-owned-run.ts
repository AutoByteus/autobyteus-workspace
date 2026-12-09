/** A delete or stop the studio refuses because an installed application owns the run (autobyteus-732). */
export const RUN_OWNED_BY_APPLICATION = "RUN_OWNED_BY_APPLICATION" as const;

export class RunOwnedByApplicationError extends Error {
  readonly code = RUN_OWNED_BY_APPLICATION;

  constructor(readonly runId: string, message: string) {
    super(message);
    this.name = "RunOwnedByApplicationError";
  }
}

/**
 * A run an application started, as the studio's run services see it (SR-007):
 * - `binding_run`: the binding's own agent or team run; the studio stops it through the app's host, which records
 *   whether it was working (record D) before it ends it;
 * - `member_run`: a member of an app's team run; it is stopped with its team, so a stop naming it is refused.
 */
export type ApplicationOwnedRun =
  | Readonly<{ kind: "binding_run"; terminate(): Promise<boolean> }>
  | Readonly<{ kind: "member_run" }>;

/** The application run with this ID, or null for a run no application owns (or whose binding has ended). */
export type ApplicationRunOf = (runId: string) => Promise<ApplicationOwnedRun | null>;

/** The application binding a run's record names as its starter. */
export type ApplicationRunBindingProvenance = Readonly<{
  applicationId: string;
  bindingId: string;
}>;

export type ApplicationRunOwnershipInput = Readonly<{
  runId: string;
  applicationBinding?: ApplicationRunBindingProvenance | null;
}>;

/** Whether a live application binding still owns a run; the studio's run model config refuses changes to such runs. */
export type LiveApplicationRunOwnershipReader = Readonly<{
  hasLiveRunOwnership(input: ApplicationRunOwnershipInput): Promise<boolean>;
}>;

/** The installed application that owns a run or a folder (records G and H, autobyteus-732). */
export type RunOwnerApplication = Readonly<{ applicationId: string; name: string }>;

/** Which installed application owns a run or a folder; read by the run list's visibility rule (DS-007). */
export type ApplicationRunOwnersReader = Readonly<{
  /** The owner of each listed run an installed application owns; runs no installed app owns are absent. */
  ownersOfRuns(runIds: readonly string[]): Promise<ReadonlyMap<string, RunOwnerApplication>>;
  /** The installed application whose folder holds this path, or null (also while application storage is held). */
  folderOwner(rootPath: string): Promise<RunOwnerApplication | null>;
}>;
