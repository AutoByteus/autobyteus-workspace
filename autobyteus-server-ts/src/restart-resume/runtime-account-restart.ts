import type { RootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import type { ActiveCollaborationRootDirectory } from "../agent-collaboration/execution/services/active-collaboration-root-directory.js";
import type { RunningAgents } from "../agent-collaboration/running/running-agents.js";
import type { AgentRun } from "../agent-execution/domain/agent-run.js";
import { busyStatusOf, inspectBackgroundWork } from "../agent-execution/services/busy-runs.js";
import { isOnOutdatedAccount } from "../agent-execution/services/outdated-account.js";
import type { TurnFailureClaims } from "../agent-execution/turn-failures/turn-failure-claims.js";
import type { RuntimeKind } from "../runtime-management/runtime-kind-enum.js";
import { AccountChangeNotices, type AccountChangeTarget } from "./account-change-notice.js";
import type { LimitStoppedRuns } from "./limit-stopped-runs.js";
import type { RunWaker, WakeOutcome } from "./run-waker.js";

/** How long an idle run may take to say whether a background task of its own runs (Codex tells only when asked). */
const BACKGROUND_WORK_BUDGET_MS = 1000;

/** How long the agent that asked for a change of account may still work in its turn before it is stopped. */
export const ASKING_AGENT_TURN_LIMIT_MS = 60_000;

/** One outdated run's stop; `target` when it is to be continued afterwards. */
type Stopped = Readonly<{ target: AccountChangeTarget | null; stopped: boolean }>;

/**
 * Resolves when the run's turn has ended, read from its own events (the first of them, a snapshot, comes at once), and
 * at the latest after `ASKING_AGENT_TURN_LIMIT_MS`. The timer never keeps the process alive.
 */
const turnEndOf = (run: AgentRun): Promise<void> => new Promise((resolve) => {
  let ended = false;
  let unsubscribe: (() => void) | null = null;
  const end = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    unsubscribe?.();
    resolve();
  };
  const timer = setTimeout(end, ASKING_AGENT_TURN_LIMIT_MS);
  timer.unref();
  unsubscribe = run.subscribeToEvents(() => {
    const { status } = run.getStatusSnapshot();
    if (status !== "initializing" && status !== "running") end();
  });
  if (ended) unsubscribe();
});

/**
 * After a change of account, the runtime's runs go on on the one in use (autobyteus-498, autobyteus-959). Every live run
 * of the runtime on another account is stopped through its owner: a busy one at once, an idle one after it was asked for
 * background tasks. Once the stops ended, the runs that were working, and the runs that had stopped at the usage limit of
 * an account that is not in use, are continued in the background with the account change notice. An application's run is
 * not continued: its application does that. A run whose agent asked for the change goes last, so it gets its answer: it
 * is stopped when its turn has ended, or after `ASKING_AGENT_TURN_LIMIT_MS`. It is continued when it was still working,
 * or when that turn failed, whatever the runtime said about why (autobyteus-979).
 */
export class RuntimeAccountRestart {
  constructor(private readonly dependencies: Readonly<{
    /** The process's live agent runs. */
    liveRuns: () => readonly AgentRun[];
    /** Stops a run through its owner; `false` when it could not be stopped. */
    stop: (agentRunId: string) => Promise<boolean>;
    roots: Pick<ActiveCollaborationRootDirectory, "placeOf">;
    running: Pick<RunningAgents, "isOutsideCollaboration">;
    /** The Org run that holds a unit's root; `null` for a root outside any Org. */
    orgHolding: (root: RootExecutionIdentity) => Promise<RootExecutionIdentity | null>;
    limitStopped: Pick<LimitStoppedRuns, "find">;
    waker: Pick<RunWaker, "wake">;
    claims: Pick<TurnFailureClaims, "claim" | "markContinued" | "release">;
    now?: () => Date;
  }>) {}

  /**
   * Answers when the stops ended, with how many runs could not be stopped; the continuing goes on afterwards. `askedBy`:
   * the run whose agent asked for the change. Its stop is neither awaited nor counted.
   */
  async restartOutdatedRuns(kind: string, askedBy?: string): Promise<{ notStopped: number }> {
    const changedAt = (this.dependencies.now?.() ?? new Date()).toISOString();
    const outdated = this.dependencies.liveRuns().filter((run) => run.runtimeKind === kind && isOnOutdatedAccount(run));
    const asking = outdated.find((run) => run.runId === askedBy);
    const stops = await Promise.all(outdated.filter((run) => run !== asking).map((run) => this.stopNotingWork(run)));
    void this.continueRuns(kind as RuntimeKind, changedAt, stops.flatMap(({ target, stopped }) => stopped && target ? [target] : []));
    if (asking) void this.restartAfterItsTurn(asking, kind as RuntimeKind, changedAt);
    return { notStopped: stops.filter(({ stopped }) => !stopped).length };
  }

  /**
   * Never throws. The stop comes once the turn is over; the search for usage-limit runs then finds this run too when its
   * turn failed, which it could not while the run was live. It names this run to the search, which then takes any failure:
   * at the stop, only Codex has already said that a failure was the usage limit.
   */
  private async restartAfterItsTurn(run: AgentRun, kind: RuntimeKind, changedAt: string): Promise<void> {
    try {
      await turnEndOf(run);
      // Stopped meanwhile, or the account was switched back: nothing is left to restart.
      if (!this.dependencies.liveRuns().includes(run) || !isOnOutdatedAccount(run)) return;
      const { target, stopped } = await this.stopNotingWork(run);
      if (!stopped) console.warn("RUNTIME_ACCOUNT_ASKING_AGENT_NOT_STOPPED", { runId: run.runId });
      await this.continueRuns(kind, changedAt, stopped && target ? [target] : [], run.runId);
    } catch (error) {
      console.warn(`Account change of ${kind}: the asking agent's run could not be restarted: ${String(error)}`);
    }
  }

  private async stopNotingWork(run: AgentRun): Promise<Stopped> {
    const { runId } = run;
    try {
      // Read before the stop: a stopped run has neither a place nor a profile.
      const placed = this.dependencies.running.isOutsideCollaboration(runId) ? null : this.dependencies.roots.placeOf(runId);
      let state = busyStatusOf(run);
      let working = state.busy;
      if (!working) {
        const observed = await inspectBackgroundWork([run], BACKGROUND_WORK_BUDGET_MS);
        state = busyStatusOf(run);
        working = state.busy || observed.get(run) === "running";
      }
      const stopped = await this.dependencies.stop(runId);
      const target = working && placed ? Object.freeze({
        root: placed.root, agentRunId: runId, place: placed.place,
        interruptedTurn: state.status === "running" || state.status === "initializing", failure: null,
      }) : null;
      return { target, stopped };
    } catch (error) {
      console.warn("RUNTIME_ACCOUNT_STOP_FAILED", { runId, reason: error instanceof Error ? error.message : String(error) });
      return { target: null, stopped: false };
    }
  }

  /**
   * Never throws. One summary line per change that had runs to continue: ids and reasons only, never an account.
   * `askedBy`: the asking agent's run, only once it was stopped.
   */
  private async continueRuns(
    kind: RuntimeKind, changedAt: string, working: readonly AccountChangeTarget[], askedBy?: string,
  ): Promise<void> {
    try {
      const limited = await this.dependencies.limitStopped.find(kind, new Set(working.map((target) => target.agentRunId)), askedBy)
        .catch((error: unknown) => {
          console.warn(`Account change of ${kind}: the usage-limit runs could not be found: ${String(error)}`);
          return [] as const;
        });
      const targets = await Promise.all([...working, ...limited].map((target) => this.withOrg(target)));
      if (!targets.length) return;
      const notices = new AccountChangeNotices({ claims: this.dependencies.claims, changedAt });
      const outcomes = await this.dependencies.waker.wake(targets, notices, "Account change");
      const count = (outcome: WakeOutcome["kind"]) => outcomes.filter((one) => one.kind === outcome).length;
      console.info(`Account change of ${kind}: ${count("resumed")} continued, ${count("skipped")} skipped, ${count("failed")} failed`);
    } catch (error) {
      console.warn(`Account change of ${kind}: the stopped runs could not be continued: ${String(error)}`);
    }
  }

  /** A unit of an Org is woken through its Org. */
  private async withOrg(target: AccountChangeTarget): Promise<AccountChangeTarget> {
    try {
      const org = await this.dependencies.orgHolding(target.root);
      return org ? Object.freeze({ ...target, org }) : target;
    } catch (error) {
      console.warn(`Account change: the Org of ${target.root.rootSubjectKind} '${target.root.rootRunId}' could not be read: ${String(error)}`);
      return target;
    }
  }
}
