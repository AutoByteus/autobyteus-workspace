type ProcessAccount = { accountId: string; signInRevision: number };
type ProcessRun = { readonly runtimeKind: string; readonly processAccount: ProcessAccount | null; readonly runId: string };
type BackgroundWork = "none" | "running" | "streamed" | "unknown";

/** A move never activates a run: its input owner already does that after a quiet end. */
export class RuntimeAccountRunMover<R extends ProcessRun = ProcessRun> {
  constructor(
    private readonly accounts: { isCurrent(kind: string, account: ProcessAccount): boolean; activeEnvironment(kind: string): { accountId: string } },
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
    return this.liveRuns().filter(run => run.runtimeKind === kind && run.processAccount?.accountId === id);
  }

  async workingRunsOn(kind: string, id: string, runs = this.runsOn(kind, id)) {
    const working = await Promise.all(runs.map(run => this.working(run)));
    return working.filter(Boolean).length;
  }

  async endIfNotCurrent(run: R, tryEndQuietly: () => Promise<boolean>): Promise<"ended" | "kept"> {
    const process = run.processAccount;
    if (!process || this.accounts.isCurrent(run.runtimeKind, process)) return "kept";
    if (await this.working(run) || this.accounts.isCurrent(run.runtimeKind, process)) return "kept";
    return await tryEndQuietly() ? "ended" : "kept";
  }

  async endIdleRunsOn(kind: string, id: string, endThroughOwner: (run: R) => Promise<boolean>): Promise<boolean> {
    const runs = this.runsOn(kind, id);
    if (await this.workingRunsOn(kind, id, runs)) return false;
    for (const run of runs) {
      if (run.processAccount?.accountId !== id) continue;
      if (this.accounts.activeEnvironment(kind).accountId === id || !await endThroughOwner(run)) return false;
    }
    return this.runsOn(kind, id).length === 0;
  }
}

export type AccountMove = Pick<RuntimeAccountRunMover, "endIfNotCurrent">;
