import { describe, expect, it, vi } from "vitest";
import { AgentRunEventType } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { DelegatedRunIdleShutdown } from "../../../../src/standalone-agent-run-root/services/delegated-run-idle-shutdown.js";

/**
 * The idle rules of a delegated run (autobyteus-725 C1, DEC-C1; 709 / 701 FU-003). The same rules hold for the delegated
 * Team run (`tests/unit/agent-team-execution/teams/delegated-team-idle-shutdown-rules.test.ts`):
 *   1. a status arms only on a change INTO quiet (idle, offline, error) or at the start; quiet after quiet never restarts
 *      the grace period; running or initializing cancels;
 *   2. a background task's end arms (one grace period after the task's end, AC-004);
 *   3. a fire that finds the delegated run NOT quiet arms one more grace period, unless a signal arrived while the fire
 *      was in flight;
 *   4. a fire whose shutdown was attempted and failed (refused, or the fire threw) does not arm, nor does a fire on a run
 *      that is no longer active (`not_applicable`).
 * Written red first in Round C (rules 1 and 3 differed from the code then); C-2 built them. Rule 3 is the candidate cause
 * of RC-12, not proven (DEC-C8). The clock is the owner's injectable timer seam with a time-aware fake.
 */

type Listener = (event: { eventType: AgentRunEventType; payload: Record<string, unknown> }) => void;

const GRACE_MS = 1_000;

/** A fake clock: `advance` runs every timer that is due, in deadline order; `deadlines` are the pending fire times. */
const fakeClock = () => {
  let now = 0;
  let next = 0;
  const pending = new Map<number, { at: number; callback: () => void }>();
  return {
    timers: {
      setTimeout: (callback: () => void, delayMs: number) => { pending.set(++next, { at: now + delayMs, callback }); return next; },
      clearTimeout: (handle: unknown) => { pending.delete(handle as number); },
    },
    advance(ms: number) {
      const until = now + ms;
      for (;;) {
        const due = [...pending.entries()].filter(([, timer]) => timer.at <= until).sort(([, a], [, b]) => a.at - b.at)[0];
        if (!due) break;
        pending.delete(due[0]);
        now = due[1].at;
        due[1].callback();
      }
      now = until;
    },
    deadlines: () => [...pending.values()].map((timer) => timer.at).sort((a, b) => a - b),
  };
};

type Prepared = { commit: () => { finish: () => Promise<{ accepted: boolean; code?: string }> } } | null;

/**
 * How a fire's shutdown attempt ends: the run is not quiet, it shuts down, the commit is refused, preparing throws, or
 * a preparation the test resolves later.
 */
type FireAnswer = "not_quiet" | "shut_down" | "refused" | "throws" | Promise<Prepared>;

const fakeRun = () => {
  let listener: Listener | null = null;
  let active = true;
  const run = {
    isActive: () => active,
    subscribeToEvents: (callback: Listener) => { listener = callback; return () => { listener = null; }; },
  };
  return {
    run,
    stop: () => { active = false; },
    emit: (eventType: AgentRunEventType, payload: Record<string, unknown>) => listener?.({ eventType, payload }),
  };
};

const setup = (answers: FireAnswer[] = [], options: { gateClosed?: boolean } = {}) => {
  const clock = fakeClock();
  let host = fakeRun();
  const finish = vi.fn(async () => ({ accepted: true }));
  const tryPrepare = vi.fn(async (): Promise<Prepared> => {
    const answer = answers.shift() ?? "shut_down";
    if (typeof answer !== "string") return answer;
    if (answer === "not_quiet") return null;
    if (answer === "throws") throw new Error("prepare failed");
    return { commit: () => ({ finish: answer === "refused" ? async () => ({ accepted: false, code: "REFUSED" }) : finish }) };
  });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const shutdown = new DelegatedRunIdleShutdown({
    agentRunId: "delegated-run",
    agentRunManager: { tryPrepareAgentRunTerminationIfQuiescent: tryPrepare } as never,
    runInGate: <T>(operation: () => Promise<T>): Promise<T> =>
      options.gateClosed ? Promise.reject(new Error("Agent root 'delegated-run' is not accepting execution operations.")) : operation(),
    gracePeriodMs: () => GRACE_MS,
    timers: clock.timers,
  });
  shutdown.watch(host.run as never);
  return {
    clock, tryPrepare, finish, shutdown,
    stopRun: () => host.stop(),
    /** The next inbound message restored the run: a new run instance is watched. */
    restore: () => { host = fakeRun(); shutdown.watch(host.run as never); },
    status: (status: string) => host.emit(AgentRunEventType.AGENT_STATUS, { status }),
    taskEnded: () => host.emit(AgentRunEventType.BACKGROUND_TASK_UPDATED, backgroundTask("completed")),
    taskRunning: () => host.emit(AgentRunEventType.BACKGROUND_TASK_UPDATED, backgroundTask("running")),
  };
};

/** A `BACKGROUND_TASK_UPDATED` payload as the runtimes publish it. */
const backgroundTask = (status: "running" | "completed") => ({
  task_id: "task-1", kind: "shell", description: "sleep 90", command: "sleep 90", status, summary: null,
  end_reason: null, exit_code: status === "running" ? null : 0, started_at: "2026-12-03T20:00:00.000Z",
});

const deferred = () => {
  let resolve!: (prepared: Prepared) => void;
  const promise = new Promise<Prepared>((done) => { resolve = done; });
  return { promise, resolve };
};

const settle = () => new Promise((resolve) => setImmediate(resolve));

describe("DelegatedRunIdleShutdown rules (autobyteus-725 C1, DEC-C1)", () => {
  it("rule 1: the start arms one grace period", () => {
    const { clock } = setup();
    expect(clock.deadlines()).toEqual([GRACE_MS]);
  });

  it("rule 1: a change into quiet arms; running and initializing cancel", () => {
    const { clock, status } = setup();
    status("running");
    expect(clock.deadlines()).toEqual([]);
    clock.advance(300);
    status("idle");
    expect(clock.deadlines()).toEqual([300 + GRACE_MS]);
    status("initializing");
    expect(clock.deadlines()).toEqual([]);
    clock.advance(200);
    status("error");
    expect(clock.deadlines()).toEqual([500 + GRACE_MS]);
  });

  it("rule 1: quiet after quiet does not restart the grace period (the canonical idle before every backend event)", () => {
    const { clock, status } = setup();
    status("running");
    status("idle");
    clock.advance(600);
    status("idle");
    status("offline");
    expect(clock.deadlines()).toEqual([GRACE_MS]);
  });

  it("rule 2: a background task's end arms one grace period from the end, also after the canonical idle before it", () => {
    const { clock, status, taskEnded, taskRunning } = setup();
    status("running");
    status("idle");
    taskRunning();
    clock.advance(600);
    status("idle");
    taskEnded();
    expect(clock.deadlines()).toEqual([600 + GRACE_MS]);
  });

  it("rule 3: a fire that finds the delegated run not quiet arms one more grace period, and a later fire shuts it down", async () => {
    const { clock, tryPrepare, finish } = setup(["not_quiet", "not_quiet", "shut_down"]);
    clock.advance(GRACE_MS);
    await settle();
    expect(tryPrepare).toHaveBeenCalledTimes(1);
    expect(clock.deadlines()).toEqual([2 * GRACE_MS]);
    clock.advance(GRACE_MS);
    await settle();
    expect(clock.deadlines()).toEqual([3 * GRACE_MS]);
    clock.advance(GRACE_MS);
    await settle();
    expect(tryPrepare).toHaveBeenCalledTimes(3);
    expect(finish).toHaveBeenCalledTimes(1);
    expect(clock.deadlines()).toEqual([]);
  });

  it("rule 3: running while the not-quiet fire is in flight keeps the timer cancelled", async () => {
    const answer = deferred();
    const { clock, status } = setup([answer.promise]);
    clock.advance(GRACE_MS);
    status("running");
    answer.resolve(null);
    await settle();
    expect(clock.deadlines()).toEqual([]);
  });

  it("rule 3: a task end while the not-quiet fire is in flight stands, with no second timer", async () => {
    const answer = deferred();
    const { clock, taskEnded } = setup([answer.promise]);
    clock.advance(GRACE_MS);
    clock.advance(200);
    taskEnded();
    answer.resolve(null);
    await settle();
    expect(clock.deadlines()).toEqual([1_200 + GRACE_MS]);
  });

  it("rule 4: a shutdown that was attempted and refused does not arm again", async () => {
    const { clock, tryPrepare } = setup(["refused"]);
    clock.advance(GRACE_MS);
    await settle();
    expect(tryPrepare).toHaveBeenCalledTimes(1);
    expect(clock.deadlines()).toEqual([]);
  });

  it("rule 4: a shutdown attempt that throws does not arm again", async () => {
    const { clock, tryPrepare } = setup(["throws"]);
    clock.advance(GRACE_MS);
    await settle();
    expect(tryPrepare).toHaveBeenCalledTimes(1);
    expect(clock.deadlines()).toEqual([]);
  });

  it("rule 4: a fire the root's closed gate refuses does not arm again", async () => {
    const { clock, tryPrepare } = setup([], { gateClosed: true });
    clock.advance(GRACE_MS);
    await settle();
    expect(tryPrepare).not.toHaveBeenCalled();
    expect(clock.deadlines()).toEqual([]);
  });

  it("a fire on a run that is no longer active (not_applicable) does not arm again", async () => {
    const { clock, tryPrepare, stopRun } = setup();
    stopRun();
    clock.advance(GRACE_MS);
    await settle();
    expect(tryPrepare).not.toHaveBeenCalled();
    expect(clock.deadlines()).toEqual([]);
  });

  it("a shut-down delegated run is not armed again until its restored run is watched, which starts afresh", async () => {
    const { clock, finish, restore, status } = setup(["shut_down"]);
    status("running");
    status("idle");
    clock.advance(GRACE_MS);
    await settle();
    expect(finish).toHaveBeenCalledTimes(1);
    expect(clock.deadlines()).toEqual([]);
    clock.advance(5_000);
    restore();
    expect(clock.deadlines()).toEqual([6_000 + GRACE_MS]);
    clock.advance(100);
    status("idle");
    expect(clock.deadlines(), "the restored run's first status is seen afresh").toEqual([6_100 + GRACE_MS]);
  });
});
