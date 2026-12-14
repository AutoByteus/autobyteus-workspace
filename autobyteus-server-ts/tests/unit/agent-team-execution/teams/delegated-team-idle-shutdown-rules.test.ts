import { describe, expect, it, vi } from "vitest";
import { DelegatedTeamIdleShutdown } from "../../../../src/agent-team-execution/services/delegated-team-idle-shutdown.js";
import { TeamRunEventSourceType, type TeamRunEvent } from "../../../../src/agent-team-execution/domain/team-run-event.js";
import type { IdleShutdownFireOutcome } from "../../../../src/agent-collaboration/execution/task/task-execution-idle-shutdown-schedule.js";

/**
 * The idle rules of a delegated Team run (autobyteus-725 C1, DEC-C1; 709 / 701 FU-003), the same as the delegated run's
 * (`tests/unit/standalone-agent-run-root/agent-runs/delegated-run-idle-shutdown-rules.test.ts`), with "a change into quiet" read per
 * member (each member by its run ID):
 *   1. a member's status arms only on its change INTO quiet (idle, offline, error) or at the start; a member's quiet after
 *      its own quiet never restarts the grace period; a member running or initializing cancels;
 *   2. a background task's end arms (one grace period after the task's end, AC-004);
 *   3. a fire that finds the Team NOT quiet (`shutDownIfQuiet()` answers `not_quiet`) arms one more grace period, unless
 *      a signal arrived while the fire was in flight;
 *   4. a fire whose shutdown was attempted and failed (`failed`, or `shutDownIfQuiet()` rejects) does not arm, nor does a
 *      fire on a Team that is already stopping (`not_applicable`).
 * Written red first in Round C (rules 1 and 3 differed from the code then); C-2 built them. Rule 3 is the candidate cause
 * of RC-12, not proven (DEC-C8).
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

/** How a fire's `shutDownIfQuiet()` ends: one of its outcomes, a rejection, or an answer the test resolves later. */
type FireAnswer = IdleShutdownFireOutcome | "throws" | Promise<IdleShutdownFireOutcome>;

const deferred = () => {
  let resolve!: (outcome: IdleShutdownFireOutcome) => void;
  const promise = new Promise<IdleShutdownFireOutcome>((done) => { resolve = done; });
  return { promise, resolve };
};

const agentEvent = (agentRunId: string, payload: Record<string, unknown>): TeamRunEvent => ({
  eventSourceType: TeamRunEventSourceType.AGENT,
  execution: { root: { rootSubjectKind: "agent_team", rootRunId: "delegated-team" }, memberAddress: `/${agentRunId}`, agentRunId },
  payload: { statusHint: null, occurredAt: 0, ...payload },
} as never);

const setup = (answers: FireAnswer[] = []) => {
  const clock = fakeClock();
  const shutDownIfQuiet = vi.fn(async (): Promise<IdleShutdownFireOutcome> => {
    const answer = answers.shift() ?? "shut_down";
    if (answer === "throws") throw new Error("shutdown failed");
    return answer;
  });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const shutdown = new DelegatedTeamIdleShutdown({ teamRunId: "delegated-team", shutDownIfQuiet, gracePeriodMs: () => GRACE_MS, timers: clock.timers });
  return {
    clock, shutDownIfQuiet, shutdown,
    status: (member: string, status: string) => shutdown.onRootEvent(agentEvent(member, { eventType: "AGENT_STATUS", details: { status } })),
    taskEnded: (member: string) => shutdown.onRootEvent(agentEvent(member, { eventType: "BACKGROUND_TASK_UPDATED", details: { taskId: "task-1", status: "completed" } })),
    taskRunning: (member: string) => shutdown.onRootEvent(agentEvent(member, { eventType: "BACKGROUND_TASK_UPDATED", details: { taskId: "task-1", status: "running" } })),
  };
};

const settle = () => new Promise((resolve) => setImmediate(resolve));

describe("DelegatedTeamIdleShutdown rules (autobyteus-725 C1, DEC-C1)", () => {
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

  it("rule 1: a member's quiet after its own quiet does not restart the grace period", () => {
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

  it("rule 3: a fire that finds the Team not quiet arms one more grace period, and a later fire shuts it down", async () => {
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

  it("rule 3: a member running while the not-quiet fire is in flight keeps the timer cancelled", async () => {
    const answer = deferred();
    const { clock, status } = setup([answer.promise]);
    clock.advance(GRACE_MS);
    status("lead", "running");
    answer.resolve("not_quiet");
    await settle();
    expect(clock.deadlines()).toEqual([]);
  });

  it("rule 3: a change into quiet while the not-quiet fire is in flight stands, with no second timer", async () => {
    const answer = deferred();
    const { clock, status } = setup([answer.promise]);
    clock.advance(GRACE_MS);
    clock.advance(200);
    status("worker", "idle");
    answer.resolve("not_quiet");
    await settle();
    expect(clock.deadlines()).toEqual([1_200 + GRACE_MS]);
  });

  it("rule 4: a shutdown that was attempted and not accepted does not arm again", async () => {
    const { clock, shutDownIfQuiet } = setup(["failed"]);
    clock.advance(GRACE_MS);
    await settle();
    expect(shutDownIfQuiet).toHaveBeenCalledTimes(1);
    expect(clock.deadlines()).toEqual([]);
  });

  it("rule 4: a shutdown attempt that rejects does not arm again", async () => {
    const { clock, shutDownIfQuiet } = setup(["throws"]);
    clock.advance(GRACE_MS);
    await settle();
    expect(shutDownIfQuiet).toHaveBeenCalledTimes(1);
    expect(clock.deadlines()).toEqual([]);
  });

  it("a fire on a Team that is already stopping (not_applicable) does not arm again", async () => {
    const { clock, shutDownIfQuiet } = setup(["not_applicable"]);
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

  it("a disposed schedule ignores every signal and a not-quiet answer that comes after", async () => {
    const answer = deferred();
    const { clock, shutdown, status, taskEnded } = setup([answer.promise]);
    clock.advance(GRACE_MS);
    shutdown.dispose();
    answer.resolve("not_quiet");
    await settle();
    status("lead", "running");
    status("lead", "idle");
    taskEnded("lead");
    expect(clock.deadlines()).toEqual([]);
  });
});
