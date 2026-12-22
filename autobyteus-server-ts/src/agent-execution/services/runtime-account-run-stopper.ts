import { isOnOutdatedAccount } from "./outdated-account.js";

type StoppableRun = Parameters<typeof isOnOutdatedAccount>[0] & { readonly runId: string };
type StopThroughOwner = (runId: string) => Promise<boolean>;

/**
 * Stops the live runs of a runtime that are not on the present sign-in of the account in use, idle or working, each through
 * its owner. It starts nothing: a stopped run continues at its next message, on the account in use.
 */
export class RuntimeAccountRunStopper<R extends StoppableRun> {
  private stopThroughOwner: StopThroughOwner | null = null;

  constructor(private readonly dependencies: Readonly<{
    liveRuns(): readonly R[];
    busyStatusOf(run: R): { busy: boolean };
  }>) {}

  /** The owners exist only after the runs' supervisor is built. */
  bindStop(stopThroughOwner: StopThroughOwner): void {
    if (this.stopThroughOwner) throw new Error("The run stopper already has its owners.");
    this.stopThroughOwner = stopThroughOwner;
  }

  /** Settles after every stop did. The counts are the owners' answers: a stopped run's id may be live again by then. */
  async stopOutdatedRuns(kind: string): Promise<{ workingStopped: number; notStopped: number }> {
    const stopThroughOwner = this.stopThroughOwner;
    if (!stopThroughOwner) throw new Error("The run stopper was asked before its owners were bound.");
    const runs = this.dependencies.liveRuns().filter((run) => run.runtimeKind === kind && isOnOutdatedAccount(run));
    const stops = await Promise.all(runs.map(async (run) => {
      const { busy } = this.dependencies.busyStatusOf(run);
      let stopped = false;
      try { stopped = await stopThroughOwner(run.runId); }
      catch (error) { console.warn("RUNTIME_ACCOUNT_STOP_FAILED", { runId: run.runId, reason: error instanceof Error ? error.message : String(error) }); }
      return { busy, stopped };
    }));
    return {
      workingStopped: stops.filter(({ busy, stopped }) => busy && stopped).length,
      notStopped: stops.filter(({ stopped }) => !stopped).length,
    };
  }
}
