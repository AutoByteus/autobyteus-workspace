/**
 * What an application is told when turns fail (autobyteus-97 REQ-004, REQ-003): one `FAILED` for each failed turn, also
 * when the failure reaches the reporter more than once, for a single agent, a team, and a team with another member at
 * work. Real reporters, status transformer and presentation adapter; Codex's notifications go through its real thread
 * and converter.
 */
import { describe, expect, it } from "vitest";
import { AgentRunEventType as Type } from "../../../src/agent-execution/domain/agent-run-event.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { createObservedRunSources, observePhases, OTHER, type ObservedSubject } from "../../helpers/observed-application-run.js";

const KINDS = [
  ["a single agent", "agent", false],
  ["a team", "team", false],
  ["a team with another member at work", "team", true],
] as const;

const setUp = async (subject: ObservedSubject, otherWorks: boolean, runtimeKind: RuntimeKind) => {
  const sources = createObservedRunSources(otherWorks ? { otherMemberStatus: "running" } : {});
  const phases = await observePhases(sources, subject);
  const other = sources.agentOf(subject, runtimeKind, OTHER);
  if (otherWorks) await other.emit(Type.TURN_STARTED, { turn_id: "o1", origin: "input" });
  /** The member at work goes on after the failure: its next event is what attaches the run again. */
  const otherGoesOn = async () => {
    if (otherWorks) await other.emit(Type.TOOL_LOG, { tool_invocation_id: "1", tool_name: "run_bash", log_entry: "on", turn_id: "o1" });
  };
  return { phases, agent: sources.agentOf(subject, runtimeKind), otherGoesOn };
};
const failuresIn = (phases: string[]) => phases.filter((phase) => phase.startsWith("FAILED"));
/** With another member at work the run is attached again at once: each failure is followed by one `ATTACHED`. */
const expectAttachedAfterEachFailure = (phases: string[]) => {
  // The failed member's rest is told between the two (autobyteus-98).
  const run = phases.filter((phase) => phase !== "AGENT_AT_REST");
  const after = run.flatMap((phase, index) => phase.startsWith("FAILED") ? [run[index + 1]] : []);
  expect(after).toEqual(after.map(() => "ATTACHED"));
  expect(phases.filter((phase) => phase === "ATTACHED")).toHaveLength(after.length + 1);
};

describe.each(KINDS)("failed turns of %s", (_label, subject, otherWorks) => {
  it("tells each failed Codex turn once, though Codex sends more than one error for it", async () => {
    const run = await setUp(subject, otherWorks, RuntimeKind.CODEX_APP_SERVER);
    const error = { message: "limit reached", codexErrorInfo: "usageLimitExceeded" };
    const failTurn = async (id: string) => {
      const status = (type: string) => run.agent.codex("thread/status/changed", { threadId: "t", turnId: id, status: { type } });
      const delivered = [
        ...await run.agent.codex("turn/started", { threadId: "t", turn: { id, status: "inProgress" } }),
        ...await run.agent.codex("error", { threadId: "t", turnId: id, error, willRetry: false }),
        // An idle thread between the errors must not make the next one look like a new failure.
        ...await status("idle"),
        ...await status("error"),
        ...await run.agent.codex("turn/completed", { threadId: "t", turn: { id, status: "failed", error } }),
        ...await status("idle"),
      ];
      await run.otherGoesOn();
      return delivered.filter((event) => event.eventType === Type.ERROR && event.payload.error_effect === "terminal");
    };

    expect((await failTurn("t1")).length, "Codex gives this turn three terminal errors").toBe(3);
    await failTurn("t2");

    expect(failuresIn(run.phases)).toEqual(["FAILED(limit reached)", "FAILED(limit reached)"]);
    if (otherWorks) expectAttachedAfterEachFailure(run.phases);
    else expect(run.phases).toEqual([
      "ATTACHED", "WORKING", "WAITING", "FAILED(limit reached)", "AGENT_AT_REST",
      "ATTACHED", "WORKING", "WAITING", "FAILED(limit reached)", "AGENT_AT_REST",
    ]);
  });

  it("tells each failed turn of the native runtime once", async () => {
    const run = await setUp(subject, otherWorks, RuntimeKind.AUTOBYTEUS);
    for (const turn of ["n1", "n2"]) {
      await run.agent.emit(Type.TURN_STARTED, { turn_id: turn, origin: "input" });
      await run.agent.emit(Type.ERROR, { turn_id: turn, error_scope: "turn", error_effect: "diagnostic", code: "LLM_ERROR", message: "503" });
      await run.agent.emit(Type.ASSISTANT_COMPLETE, { is_error: true, content: "503" });
      await run.agent.emit(Type.TURN_COMPLETED, { turn_id: turn, reason: "completed" });
      await run.otherGoesOn();
    }

    // A team's failure carries the turn's text; a single native agent's is empty (follow-up FU-001).
    const told = subject === "team" ? "FAILED(503)" : "FAILED(null)";
    expect(failuresIn(run.phases)).toEqual([told, told]);
    if (otherWorks) expectAttachedAfterEachFailure(run.phases);
  });

  it("tells nothing more when a failed turn is classified late, after the next turn failed too", async () => {
    const run = await setUp(subject, otherWorks, RuntimeKind.CLAUDE_AGENT_SDK);
    for (const turn of ["c1", "c2"]) {
      await run.agent.emit(Type.TURN_STARTED, { turn_id: turn, origin: "input" });
      await run.agent.emit(Type.ERROR, { turn_id: turn, error_scope: "turn", error_effect: "terminal", code: "CLAUDE_RUNTIME_TURN_FAILED", message: `limit ${turn}` });
      await run.otherGoesOn();
    }
    const repeated: string[] = [];
    for (const turn of ["c1", "c2"]) {
      const delivered = await run.agent.emit(Type.ERROR_CLASSIFIED, { turn_id: turn, error_kind: "usage_limit" });
      repeated.push(...delivered.filter((event) => event.eventType === Type.TURN_FAILED).map((event) => String(event.payload.turn_id)));
    }

    expect(repeated, "the classification repeats each turn's TURN_FAILED").toEqual(["c1", "c2"]);
    expect(failuresIn(run.phases)).toEqual(["FAILED(limit c1)", "FAILED(limit c2)"]);
  });
});
