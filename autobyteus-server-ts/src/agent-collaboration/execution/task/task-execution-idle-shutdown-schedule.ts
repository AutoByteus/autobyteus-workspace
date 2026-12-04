import type { TaskExecutionReference } from "./task-execution-reference.js";
import { taskExecutionReferenceKey } from "@autobyteus/collaboration-stream-contracts";
import type { AgentApiStatus } from "../../../agent-execution/domain/agent-status-payload.js";

/** Injectable timer seam so grace-period behavior is testable with a controllable clock. */
export type TaskExecutionIdleTimers = Readonly<{
  setTimeout(callback: () => void, delayMs: number): unknown;
  clearTimeout(handle: unknown): void;
}>;

/**
 * The owner's answer to a fire: it shut the delegated run (or delegated Team run) down; it was not quiet, so no
 * shutdown was attempted; there is no live run to shut down; or a shutdown was attempted and not accepted.
 * A fire that throws or rejects counts as `failed`.
 */
export type IdleShutdownFireOutcome = "shut_down" | "not_quiet" | "not_applicable" | "failed";

const nodeTimers: TaskExecutionIdleTimers = Object.freeze({
  setTimeout: (callback: () => void, delayMs: number) => {
    const handle = setTimeout(callback, delayMs);
    handle.unref?.();
    return handle;
  },
  clearTimeout: (handle: unknown) => clearTimeout(handle as ReturnType<typeof setTimeout>),
});

const isActiveStatus = (status: AgentApiStatus): boolean => status === "running" || status === "initializing";

type ReferenceState = {
  timer: unknown;
  /** The last status seen per agent: the delegated run's own ID, or a member's run ID for a delegated Team run. */
  readonly lastStatus: Map<string, AgentApiStatus>;
  /** Counts the signals that armed or cancelled; a fire's `not_quiet` re-arms only when none arrived during the fire. */
  signals: number;
};

/**
 * The one idle policy of delegated runs and delegated Team runs (autobyteus-725 C1, DEC-C1; idle-shutdown-background-tasks
 * SR-003). The owners map their events to `start`, `observeStatus` and `observeTaskEnded`, and answer each fire:
 *
 * - started (a run or Team watched): arm;
 * - a status change INTO quiet (idle, offline, error) from running, initializing or not yet seen, per agent: arm;
 *   quiet after quiet (the same agent): nothing, so an event that changes nothing never restarts the countdown;
 * - running or initializing: cancel;
 * - a background task ended: arm (one grace period after the task's end, AC-004);
 * - fire → `not_quiet`: arm again, unless a signal armed or cancelled while the fire was in flight (its effect stands);
 * - fire → `shut_down`, `not_applicable` or `failed` (a throw counts as failed): nothing.
 *
 * Arming replaces any pending timer with a fresh deadline (now + grace, read at arm time). The owners keep their event
 * reading and their quiet check; this schedule owns which signal arms, cancels or re-arms.
 */
export class TaskExecutionIdleShutdownSchedule {
  private readonly states = new Map<string, ReferenceState>();
  private disposed = false;

  constructor(private readonly options: Readonly<{
    gracePeriodMs(): number;
    onFire(reference: TaskExecutionReference): Promise<IdleShutdownFireOutcome>;
    timers?: TaskExecutionIdleTimers;
  }>) {}

  /** A fresh watch: forgets the statuses seen before and arms. */
  start(reference: TaskExecutionReference): void {
    if (this.disposed) return;
    this.state(reference).lastStatus.clear();
    this.arm(reference);
  }

  /** One agent's status: arms only on a change into quiet; running or initializing cancels. */
  observeStatus(reference: TaskExecutionReference, key: string, status: AgentApiStatus): void {
    if (this.disposed) return;
    const state = this.state(reference);
    const previous = state.lastStatus.get(key);
    state.lastStatus.set(key, status);
    if (isActiveStatus(status)) this.cancel(reference);
    else if (previous === undefined || isActiveStatus(previous)) this.arm(reference);
  }

  /** A background task ended: one grace period from now. */
  observeTaskEnded(reference: TaskExecutionReference): void {
    if (this.disposed) return;
    this.arm(reference);
  }

  dispose(): void {
    this.disposed = true;
    for (const state of this.states.values()) this.clearTimer(state);
    this.states.clear();
  }

  private arm(reference: TaskExecutionReference): void {
    const state = this.state(reference);
    state.signals += 1;
    this.setTimer(reference, state);
  }

  private cancel(reference: TaskExecutionReference): void {
    const state = this.state(reference);
    state.signals += 1;
    this.clearTimer(state);
  }

  private setTimer(reference: TaskExecutionReference, state: ReferenceState): void {
    this.clearTimer(state);
    const handle = this.timers.setTimeout(() => {
      if (state.timer !== handle) return;
      state.timer = undefined;
      if (!this.disposed) void this.fire(reference, state);
    }, this.options.gracePeriodMs());
    state.timer = handle;
  }

  private async fire(reference: TaskExecutionReference, state: ReferenceState): Promise<void> {
    const signalsAtFire = state.signals;
    let outcome: IdleShutdownFireOutcome;
    try {
      outcome = await this.options.onFire(reference);
    } catch (error) {
      console.error(`Idle shutdown of '${taskExecutionReferenceKey(reference)}' failed:`, error);
      outcome = "failed";
    }
    // Not quiet: one more grace period, so a missed quiet signal cannot keep a quiet run up while no timer is pending.
    // A signal that arrived during the fire already decided (a fresh timer, or a cancel while running).
    if (outcome === "not_quiet" && !this.disposed && state.signals === signalsAtFire) this.setTimer(reference, state);
  }

  private state(reference: TaskExecutionReference): ReferenceState {
    const key = taskExecutionReferenceKey(reference);
    let state = this.states.get(key);
    if (!state) {
      state = { timer: undefined, lastStatus: new Map(), signals: 0 };
      this.states.set(key, state);
    }
    return state;
  }

  private clearTimer(state: ReferenceState): void {
    if (state.timer === undefined) return;
    const handle = state.timer;
    state.timer = undefined;
    this.timers.clearTimeout(handle);
  }

  private get timers(): TaskExecutionIdleTimers { return this.options.timers ?? nodeTimers; }
}
