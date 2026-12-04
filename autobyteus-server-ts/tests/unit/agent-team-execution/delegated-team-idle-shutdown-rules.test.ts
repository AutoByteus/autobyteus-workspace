import { describe, expect, it, vi } from "vitest";
import { DelegatedTeamIdleShutdown } from "../../../src/agent-team-execution/services/delegated-team-idle-shutdown.js";
import { TeamRunEventSourceType, type TeamRunEvent } from "../../../src/agent-team-execution/domain/team-run-event.js";

/**
 * The idle rules of a delegated Team copy (autobyteus-725 Round C, DEC-C1, a DRAFT until RC-12's run; 709 / 701 FU-003),
 * the same four as the agent owner's (`tests/unit/standalone-agent-run-root/delegated-run-idle-shutdown-rules.test.ts`),
 * with "a change into quiet" read per member:
 *   1. a member's status arms only on its change INTO quiet (idle, offline, error) or at the start; a member's quiet after
 *      its own quiet never restarts the grace period; a member running or initializing cancels;
 *   2. a background task's end arms (one grace period after the task's end, AC-004);
 *   3. a fire that finds the Team NOT quiet (`shutDownIfQuiet()` answers false) arms one more grace period;
 *   4. a fire whose shutdown was attempted and failed (`shutDownIfQuiet()` rejects) does not arm.
 * The two red cases are marked `it.fails` (expected red until C1 is built; rule 3 is the candidate RC-12 cause, not
 * proven: DEC-C8). Written red first: rules 1 and 3 differ from today's code (quiet after quiet re-arms; a not-quiet fire does nothing,
 * which leaves a quiet Team up until some later quiet signal: the candidate cause of RC-12). Phase C-2 makes them green.
 */

const GRACE_MS = 1_000;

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

/** How a fire's `shutDownIfQuiet()` ends: shut down (true), not quiet (false), or the attempt failed (rejects). */
type FireAnswer = "shut_down" | "not_quiet" | "fails";

const agentEvent = (agentRunId: string, payload: Record<string, unknown>): TeamRunEvent => ({
  eventSourceType: TeamRunEventSourceType.AGENT,
  execution: { root: { rootSubjectKind: "agent_team", rootRunId: "team-copy" }, memberAddress: `/${agentRunId}`, agentRunId },
  payload: { statusHint: null, occurredAt: 0, ...payload },
} as never);

const setup = (answers: FireAnswer[] = []) => {
  const clock = fakeClock();
  const shutDownIfQuiet = vi.fn(async () => {
    const answer = answers.shift() ?? "shut_down";
    if (answer === "fails") throw new Error("shutdown failed");
    return answer === "shut_down";
  });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const shutdown = new DelegatedTeamIdleShutdown({ teamRunId: "team-copy", shutDownIfQuiet, gracePeriodMs: () => GRACE_MS, timers: clock.timers });
  return {
    clock, shutDownIfQuiet,
    status: (member: string, status: string) => shutdown.onRootEvent(agentEvent(member, { eventType: "AGENT_STATUS", details: { status } })),
    taskEnded: (member: string) => shutdown.onRootEvent(agentEvent(member, { eventType: "BACKGROUND_TASK_UPDATED", details: { taskId: "task-1", status: "completed" } })),
    taskRunning: (member: string) => shutdown.onRootEvent(agentEvent(member, { eventType: "BACKGROUND_TASK_UPDATED", details: { taskId: "task-1", status: "running" } })),
  };
};

const settle = () => new Promise((resolve) => setImmediate(resolve));

describe("DelegatedTeamIdleShutdown rules (autobyteus-725 DEC-C1, draft)", () => {
  it("rule 1: the start arms one grace period, so a Team never given work stops", () => {
    const { clock } = setup();
    expect(clock.deadlines()).toEqual([GRACE_MS]);
  });

  it("rule 1: a member's change into quiet arms; a member running or initializing cancels", () => {
    const { clock, status } = setup();
    status("lead", "running");
    expect(clock.deadlines()).toEqual([]);
    clock.advance(300);
    status("lead", "idle");
    expect(clock.deadlines()).toEqual([300 + GRACE_MS]);
    status("worker", "initializing");
    expect(clock.deadlines()).toEqual([]);
    clock.advance(200);
    status("worker", "idle");
    expect(clock.deadlines()).toEqual([500 + GRACE_MS]);
  });

  // Expected red until C1 is built (autobyteus-725 Round C, DEC-C1/DEC-C8): `it.fails` keeps it running and the suite green;
  // it turns red the moment the owner follows the rule. Then C-2 changes `it.fails` back to `it`.
  it.fails("rule 1: a member's quiet after its own quiet does not restart the grace period", () => {
    const { clock, status } = setup();
    status("lead", "running");
    status("lead", "idle");
    clock.advance(600);
    status("lead", "idle");
    status("lead", "offline");
    expect(clock.deadlines()).toEqual([GRACE_MS]);
  });

  it("rule 1: another member's change into quiet still arms a fresh grace period", () => {
    const { clock, status } = setup();
    status("lead", "running");
    status("worker", "running");
    status("lead", "idle");
    clock.advance(600);
    status("worker", "idle");
    expect(clock.deadlines()).toEqual([600 + GRACE_MS]);
  });

  it("rule 2: a member's background task end arms one grace period from the end, also after the canonical idle before it", () => {
    const { clock, status, taskEnded, taskRunning } = setup();
    status("worker", "running");
    status("worker", "idle");
    taskRunning("worker");
    clock.advance(600);
    status("worker", "idle");
    taskEnded("worker");
    expect(clock.deadlines()).toEqual([600 + GRACE_MS]);
  });

  // Expected red until C1 is built (autobyteus-725 Round C, DEC-C1/DEC-C8): `it.fails` keeps it running and the suite green;
  // it turns red the moment the owner follows the rule. Then C-2 changes `it.fails` back to `it`.
  it.fails("rule 3: a fire that finds the Team not quiet arms one more grace period, and a later fire shuts it down", async () => {
    const { clock, shutDownIfQuiet } = setup(["not_quiet", "not_quiet", "shut_down"]);
    clock.advance(GRACE_MS);
    await settle();
    expect(shutDownIfQuiet).toHaveBeenCalledTimes(1);
    expect(clock.deadlines()).toEqual([2 * GRACE_MS]);
    clock.advance(GRACE_MS);
    await settle();
    expect(clock.deadlines()).toEqual([3 * GRACE_MS]);
    clock.advance(GRACE_MS);
    await settle();
    expect(shutDownIfQuiet).toHaveBeenCalledTimes(3);
    expect(clock.deadlines()).toEqual([]);
  });

  it("rule 4: a shutdown attempt that failed does not arm again", async () => {
    const { clock, shutDownIfQuiet } = setup(["fails"]);
    clock.advance(GRACE_MS);
    await settle();
    expect(shutDownIfQuiet).toHaveBeenCalledTimes(1);
    expect(clock.deadlines()).toEqual([]);
  });

  it("a shut-down Team is not armed again", async () => {
    const { clock, shutDownIfQuiet } = setup(["shut_down"]);
    clock.advance(GRACE_MS);
    await settle();
    expect(shutDownIfQuiet).toHaveBeenCalledTimes(1);
    expect(clock.deadlines()).toEqual([]);
  });
});
