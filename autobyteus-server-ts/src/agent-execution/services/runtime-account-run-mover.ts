type ProcessRun = { readonly runtimeKind: string; readonly processAccountId: string | null; readonly runId: string };
type BackgroundWork = "none" | "running" | "streamed" | "unknown";

/** A move never activates a run: its input owner already does that after a quiet end. */
export class RuntimeAccountRunMover<R extends ProcessRun = ProcessRun> {
  constructor(
    private readonly accounts: { isActive(kind: string, id: string): boolean },
    private readonly backgroundWorkOf: (run: R, budgetMs: number) => Promise<BackgroundWork>,
    private readonly liveRuns: () => readonly R[],
    private readonly busyStatusOf: (run: R) => { busy: boolean },
  ) {}

  private async working(run: R) {
    if (this.busyStatusOf(run).busy) return true;
    const work = await this.backgroundWorkOf(run, 2000);
    return work === "running" || work === "unknown";
  }

  private runsOn(kind: string, id: string) {
    return this.liveRuns().filter(run => run.runtimeKind === kind && run.processAccountId === id);
  }

  async workingRunsOn(kind: string, id: string, runs = this.runsOn(kind, id)) {
    const working = await Promise.all(runs.map(run => this.working(run)));
    return working.filter(Boolean).length;
  }

  async endIfOnInactiveAccount(run: R, tryEndQuietly: () => Promise<boolean>): Promise<"ended" | "kept"> {
    const id = run.processAccountId;
    if (!id || this.accounts.isActive(run.runtimeKind, id)) return "kept";
    if (await this.working(run) || this.accounts.isActive(run.runtimeKind, id)) return "kept";
    return await tryEndQuietly() ? "ended" : "kept";
  }

  async endIdleRunsOn(kind: string, id: string, endThroughOwner: (run: R) => Promise<boolean>): Promise<boolean> {
    const runs = this.runsOn(kind, id);
    if (await this.workingRunsOn(kind, id, runs)) return false;
    for (const run of runs) {
      if (run.processAccountId !== id) continue;
      if (this.accounts.isActive(kind, id) || !await endThroughOwner(run)) return false;
    }
    return this.runsOn(kind, id).length === 0;
  }
}

export type AccountMove = Pick<RuntimeAccountRunMover, "endIfOnInactiveAccount">;
