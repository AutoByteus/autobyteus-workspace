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

/**
 * `applicationRunOf` for the studio's run services, bound once the application platform exists (it is built after
 * them). Until then, and after release, no run is an application's.
 */
export const createLateApplicationRunOf = (): Readonly<{
  applicationRunOf: ApplicationRunOf;
  bind(applicationRunOf: ApplicationRunOf): () => void;
}> => {
  let bound: ApplicationRunOf | null = null;
  return Object.freeze({
    applicationRunOf: async (runId: string) => (bound ? bound(runId) : null),
    bind: (applicationRunOf: ApplicationRunOf) => {
      bound = applicationRunOf;
      return () => { if (bound === applicationRunOf) bound = null; };
    },
  });
};
