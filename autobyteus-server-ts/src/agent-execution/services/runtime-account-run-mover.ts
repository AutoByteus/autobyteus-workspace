type ProcessRun = { readonly runtimeKind: string; readonly processAccountId: string | null; readonly runId: string };
type BackgroundWork = "none" | "running" | "streamed" | "unknown";

/** A move never activates a run: its input owner already does that after a quiet end. */
export class RuntimeAccountRunMover<R extends ProcessRun = ProcessRun> {
  constructor(
    private readonly accounts: { isActive(kind: string, id: string): boolean },
    private readonly backgroundWorkOf: (run: R, budgetMs: number) => Promise<BackgroundWork>,
    private readonly liveRuns: () => readonly R[],
  ) {}

  async endIfOnInactiveAccount(run: R, tryEndQuietly: () => Promise<boolean>): Promise<"ended" | "kept"> {
    const id = run.processAccountId;
    if (!id || this.accounts.isActive(run.runtimeKind, id)) return "kept";
    const work = await this.backgroundWorkOf(run, 2000);
    if (work === "running" || work === "unknown" || this.accounts.isActive(run.runtimeKind, id)) return "kept";
    return await tryEndQuietly() ? "ended" : "kept";
  }

  async endIdleRunsOn(kind: string, id: string, endThroughOwner: (run: R) => Promise<boolean>): Promise<boolean> {
    const onAccount = (run: R) => run.runtimeKind === kind && run.processAccountId === id;
    for (const run of this.liveRuns().filter(onAccount)) {
      if (await this.endIfOnInactiveAccount(run, () => endThroughOwner(run)) !== "ended") return false;
    }
    return !this.liveRuns().some(onAccount);
  }
}

export type AccountMove = Pick<RuntimeAccountRunMover, "endIfOnInactiveAccount">;
