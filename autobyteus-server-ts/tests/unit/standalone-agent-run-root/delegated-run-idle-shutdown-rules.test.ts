import { describe, expect, it, vi } from "vitest";
import { AgentRunEventType } from "../../../src/agent-execution/domain/agent-run-event.js";
import { DelegatedRunIdleShutdown } from "../../../src/standalone-agent-run-root/services/delegated-run-idle-shutdown.js";

/**
 * The idle rules of a delegated agent copy (autobyteus-725 Round C, DEC-C1, a DRAFT until RC-12's run; 709 / 701 FU-003).
 * The same four rules hold for the Team owner (`tests/unit/agent-team-execution/delegated-team-idle-shutdown-rules.test.ts`):
 *   1. a status arms only on a change INTO quiet (idle, offline, error) or at the start; quiet after quiet never restarts
 *      the grace period; running or initializing cancels;
 *   2. a background task's end arms (one grace period after the task's end, AC-004);
 *   3. a fire that finds the copy NOT quiet arms one more grace period;
 *   4. a fire whose shutdown was attempted and failed does not arm.
 * The two red cases are marked `it.fails` (expected red until C1 is built; rule 3 is the candidate RC-12 cause, not
 * proven: DEC-C8). Written red first: rules 1 and 3 differ from today's code (quiet after quiet re-arms; a not-quiet fire does nothing).
 * Phase C-2 makes them green. The clock is the owner's injectable timer seam with a time-aware fake.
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

/** How a fire's shutdown attempt ends: the copy is not quiet, it shuts down, the commit is refused, or preparing throws. */
type FireAnswer = "not_quiet" | "shut_down" | "refused" | "throws";

const setup = (answers: FireAnswer[] = []) => {
  const clock = fakeClock();
  let listener: Listener | null = null;
  const run = {
    isActive: () => true,
    subscribeToEvents: (callback: Listener) => { listener = callback; return () => { listener = null; }; },
  };
  const finish = vi.fn(async () => ({ accepted: true }));
  const tryPrepare = vi.fn(async () => {
    const answer = answers.shift() ?? "shut_down";
    if (answer === "not_quiet") return null;
    if (answer === "throws") throw new Error("prepare failed");
    return { commit: () => ({ finish: answer === "refused" ? async () => ({ accepted: false, code: "REFUSED" }) : finish }) };
  });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const shutdown = new DelegatedRunIdleShutdown({
    agentRunId: "copy-run",
    agentRunManager: { tryPrepareAgentRunTerminationIfQuiescent: tryPrepare } as never,
    runInGate: (operation) => operation(),
    gracePeriodMs: () => GRACE_MS,
    timers: clock.timers,
  });
  shutdown.watch(run as never);
  const emit = (eventType: AgentRunEventType, payload: Record<string, unknown>) => listener?.({ eventType, payload });
  return {
    clock, tryPrepare, finish,
    status: (status: string) => emit(AgentRunEventType.AGENT_STATUS, { status }),
    taskEnded: () => emit(AgentRunEventType.BACKGROUND_TASK_UPDATED, backgroundTask("completed")),
    taskRunning: () => emit(AgentRunEventType.BACKGROUND_TASK_UPDATED, backgroundTask("running")),
  };
};

/** A `BACKGROUND_TASK_UPDATED` payload as the runtimes publish it. */
const backgroundTask = (status: "running" | "completed") => ({
  task_id: "task-1", kind: "shell", description: "sleep 90", command: "sleep 90", status, summary: null,
  end_reason: null, exit_code: status === "running" ? null : 0, started_at: "2026-12-03T20:00:00.000Z",
});

const settle = () => new Promise((resolve) => setImmediate(resolve));

describe("DelegatedRunIdleShutdown rules (autobyteus-725 DEC-C1, draft)", () => {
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

  // Expected red until C1 is built (autobyteus-725 Round C, DEC-C1/DEC-C8): `it.fails` keeps it running and the suite green;
  // it turns red the moment the owner follows the rule. Then C-2 changes `it.fails` back to `it`.
  it.fails("rule 1: quiet after quiet does not restart the grace period (the canonical idle before every backend event)", () => {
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

  // Expected red until C1 is built (autobyteus-725 Round C, DEC-C1/DEC-C8): `it.fails` keeps it running and the suite green;
  // it turns red the moment the owner follows the rule. Then C-2 changes `it.fails` back to `it`.
  it.fails("rule 3: a fire that finds the copy not quiet arms one more grace period, and a later fire shuts it down", async () => {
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

  it("a shut-down copy is not armed again", async () => {
    const { clock, finish } = setup(["shut_down"]);
    clock.advance(GRACE_MS);
    await settle();
    expect(finish).toHaveBeenCalledTimes(1);
    expect(clock.deadlines()).toEqual([]);
  });
});
