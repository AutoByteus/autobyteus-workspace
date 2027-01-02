export enum BuilderPage {
  AGENT_BUILDER = "AGENT_BUILDER",
  APP_BUILDER = "APP_BUILDER",
}

/** A top-level run that can be started in a builder page: an Agent run or a Team run. */
export type BuilderPageRunRoot = Readonly<{ kind: "agent" | "agent_team"; runId: string }>;

/**
 * Which top-level runs were started in a builder page (autobyteus-927). Run creation records a start through this
 * port, once per run and before the run's own records; run history asks it for each run it lists. It is bound by
 * `compositions/builder-page-runs-composition.ts` (`builder-pages/` owns the record).
 */
export interface BuilderPageRuns {
  recordStart(page: BuilderPage, run: BuilderPageRunRoot): Promise<void>;
  pageOf(runId: string): BuilderPage | null;
}

let configured: BuilderPageRuns | null = null;

/** Bound once per process by the composition; `close()` releases the binding. */
export const configureBuilderPageRuns = (runs: BuilderPageRuns): Readonly<{ close(): void }> => {
  configured = runs;
  return Object.freeze({ close: () => { if (configured === runs) configured = null; } });
};

/** Records a run started in a builder page; without one composed in this process, the start is refused. */
export const recordBuilderPageStart = async (page: BuilderPage, run: BuilderPageRunRoot): Promise<void> => {
  if (!configured) throw new Error("The builder page is not available in this process; a run cannot be started in it.");
  await configured.recordStart(page, run);
};

/** Null also where none is composed, which is right: nothing can be recorded there. */
export const builderPageOf = (runId: string): BuilderPage | null => configured?.pageOf(runId) ?? null;
