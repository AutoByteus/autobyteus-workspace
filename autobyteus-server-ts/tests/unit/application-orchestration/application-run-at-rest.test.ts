/**
 * When an application is told that an agent of its run came to rest (autobyteus-98): the signal a waiting switch is applied
 * on. Real reporters, status transformer, presentation adapter and binding observer.
 */
import { describe, expect, it } from "vitest";
import { AgentRunEventType as Type } from "../../../src/agent-execution/domain/agent-run-event.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { createBoundRun, createObservedRunSources, observePhases, OTHER, type ObservedSubject } from "../../helpers/observed-application-run.js";

const SUBJECTS = [["a single agent", "agent"], ["a team member", "team"]] as const;
type Agent = ReturnType<ReturnType<typeof createObservedRunSources>["agentOf"]>;

const setUp = async (subject: ObservedSubject, runtimeKind = RuntimeKind.CLAUDE_AGENT_SDK) => {
  const sources = createObservedRunSources();
  const phases = await observePhases(sources, subject);
  return { sources, phases, agent: sources.agentOf(subject, runtimeKind) };
};
const start = (agent: Agent, turn: string) => agent.emit(Type.TURN_STARTED, { turn_id: turn, origin: "input" });
const end = (agent: Agent, turn: string) => agent.emit(Type.TURN_COMPLETED, { turn_id: turn, reason: "completed" });
const taskEvent = (agent: Agent, status: "running" | "completed") =>
  agent.emit(Type.BACKGROUND_TASK_UPDATED, { task_id: "task", kind: "shell", description: "build", status });

describe.each(SUBJECTS)("the rest of %s", (_label, subject) => {
  it("is told when its turn ends", async () => {
    const { phases, agent } = await setUp(subject);
    await start(agent, "t1");
    expect(phases).toEqual(["ATTACHED", "WORKING"]);

    await end(agent, "t1");

    expect(phases).toEqual(["ATTACHED", "WORKING", "WAITING", "AGENT_AT_REST"]);
  });

  it("is told only when the background task that outlives its turn has ended", async () => {
    const { phases, agent } = await setUp(subject);
    await start(agent, "t1");
    agent.backgroundTasks(1);
    await taskEvent(agent, "running");
    await end(agent, "t1");
    expect(phases).toEqual(["ATTACHED", "WORKING", "WAITING"]);

    agent.backgroundTasks(0);
    await taskEvent(agent, "completed");

    expect(phases).toEqual(["ATTACHED", "WORKING", "WAITING", "AGENT_AT_REST"]);
  });

  it("is told after the failure of a failed turn, which the application's binding holds by then", async () => {
    const run = createBoundRun(subject);
    await run.attach();
    const agent = run.sources.agentOf(subject, RuntimeKind.CLAUDE_AGENT_SDK);
    await start(agent, "t1");
    await agent.emit(Type.ERROR, { turn_id: "t1", error_scope: "turn", error_effect: "terminal", code: "CODE", message: "limit reached" });

    await expect.poll(() => run.atRest).toEqual(["FAILED"]);
    expect(run.state()).toEqual({ status: "FAILED", lastErrorMessage: "limit reached" });
    run.stop();
  });
});

describe("the rest of one member of a team", () => {
  it("is told while another member still works", async () => {
    const { sources, phases, agent } = await setUp("team");
    const other = sources.agentOf("team", RuntimeKind.CLAUDE_AGENT_SDK, OTHER);
    await start(agent, "t1");
    await start(other, "o1");

    await end(agent, "t1");
    expect(phases).toEqual(["ATTACHED", "WORKING", "AGENT_AT_REST"]);

    await end(other, "o1");
    expect(phases.slice(3)).toEqual(["WAITING", "AGENT_AT_REST"]);
  });

  it("is told for a member that already worked when the report began", async () => {
    const sources = createObservedRunSources({ otherMemberStatus: "running" });
    const phases = await observePhases(sources, "team");
    const other = sources.agentOf("team", RuntimeKind.CLAUDE_AGENT_SDK, OTHER);
    await start(other, "o1");

    await end(other, "o1");

    expect(phases.filter((phase) => phase === "AGENT_AT_REST")).toHaveLength(1);
  });
});
