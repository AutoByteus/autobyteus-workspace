/**
 * An application's tools after an error (autobyteus-97 AC-001 to AC-005, AC-008), for a team and for a single agent: the
 * real lifecycle reporters, binding observer and tool gate over an in-memory binding. Only the runs and the stores are
 * stand-ins.
 */
import { describe, expect, it, vi } from "vitest";
import { AgentRunEventType as Type } from "../../../src/agent-execution/domain/agent-run-event.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { createBoundRun as setUp, OTHER } from "../../helpers/observed-application-run.js";

const attached = { status: "ATTACHED", lastErrorMessage: null };

describe.each(["team", "agent"] as const)("application tools after an error, %s", (subject) => {
  const start = async (runtimeKind = RuntimeKind.CODEX_APP_SERVER) => {
    const run = await setUp(subject);
    await run.attach();
    const agent = run.sources.agentOf(subject, runtimeKind);
    const turn = (id: string) => agent.emit(Type.TURN_STARTED, { turn_id: id, origin: "input" });
    const error = (id: string, effect: "terminal" | "diagnostic", message: string) =>
      agent.emit(Type.ERROR, { turn_id: id, error_scope: "turn", error_effect: effect, code: "CODEX", message });
    return { run, agent, turn, error };
  };

  it("keeps the tool through errors the runtime mends, and tells no failure", async () => {
    const { run, turn, error } = await start();
    await turn("t1");
    await error("t1", "diagnostic", "Reconnecting... 1/5");
    await error("t1", "diagnostic", "Reconnecting... 2/5");

    expect(await run.callTool()).toBe("allowed");
    expect(run.state()).toEqual(attached);
    expect(run.journal).toEqual([]);
    await run.stop();
  });

  it("keeps the tool after a failed turn, and is attached again, with no RUN_STARTED, once the run works", async () => {
    const { run, turn, error } = await start();
    await turn("t1");
    await error("t1", "terminal", "stream closed");
    await vi.waitFor(() => expect(run.state()).toEqual({ status: "FAILED", lastErrorMessage: "stream closed" }));
    expect(await run.callTool(), "FAILED says what happened last, not that the run ended").toBe("allowed");

    await turn("t2");
    await vi.waitFor(() => expect(run.state()).toEqual(attached));
    expect(await run.callTool()).toBe("allowed");

    await error("t2", "terminal", "stream closed again");
    await vi.waitFor(() => expect(run.state()).toEqual({ status: "FAILED", lastErrorMessage: "stream closed again" }));
    expect(run.journal).toEqual(["RUN_FAILED", "RUN_FAILED"]);
    await run.stop();
  });

  it("admits the first tool call of a run whose binding an earlier version stored FAILED, and attaches it", async () => {
    const run = await setUp(subject, { status: "FAILED", lastErrorMessage: "an old error" });
    expect(await run.callTool()).toBe("allowed");

    await run.attach();

    expect(run.state()).toEqual(attached);
    expect(run.journal).toEqual([]);
    await run.stop();
  });
});

describe("application tools after one team member failed while another works (UC-005)", () => {
  it("keeps the other member's tool and counts the run as attached again, with one RUN_FAILED", async () => {
    const run = await setUp("team", {}, { otherMemberStatus: "running" });
    await run.attach();
    const failing = run.sources.agentOf("team", RuntimeKind.CODEX_APP_SERVER);
    const working = run.sources.agentOf("team", RuntimeKind.CODEX_APP_SERVER, OTHER);
    await working.emit(Type.TURN_STARTED, { turn_id: "b1", origin: "input" });
    await failing.emit(Type.TURN_STARTED, { turn_id: "a1", origin: "input" });

    await failing.emit(Type.ERROR, { turn_id: "a1", error_scope: "turn", error_effect: "terminal", code: "CODEX", message: "stream closed" });
    expect(await run.callTool(OTHER)).toBe("allowed");
    await working.emit(Type.TOOL_LOG, { tool_invocation_id: "1", tool_name: "run_bash", log_entry: "still working", turn_id: "b1" });

    await vi.waitFor(() => expect(run.state()).toEqual(attached));
    expect(await run.callTool(OTHER)).toBe("allowed");
    expect(run.journal).toEqual(["RUN_FAILED"]);
    await run.stop();
  });
});
