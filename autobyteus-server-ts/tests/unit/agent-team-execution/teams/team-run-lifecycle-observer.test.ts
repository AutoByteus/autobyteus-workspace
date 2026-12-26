/**
 * What a team's lifecycle reporter takes for a member's failure (autobyteus-97): each kind of member event, made by the
 * real status transformer and presentation adapter. An error the runtime mends is none; each failed turn is told once.
 */
import { describe, expect, it } from "vitest";
import { AgentRunEventType as Type } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { createObservedRunSources, observePhases, OTHER } from "../../../helpers/observed-application-run.js";

const setUp = async (runtimeKind = RuntimeKind.CODEX_APP_SERVER, otherMemberStatus?: string) => {
  const sources = createObservedRunSources(otherMemberStatus ? { otherMemberStatus } : {});
  const phases = await observePhases(sources, "team");
  return { sources, phases, member: sources.agentOf("team", runtimeKind) };
};
type Member = Awaited<ReturnType<typeof setUp>>["member"];
const failuresIn = (phases: string[]) => phases.filter((phase) => phase.startsWith("FAILED"));

const start = (member: Member, turn: string) => member.emit(Type.TURN_STARTED, { turn_id: turn, origin: "input" });
const turnError = (member: Member, turn: string, effect: "terminal" | "diagnostic", message: string) =>
  member.emit(Type.ERROR, { turn_id: turn, error_scope: "turn", error_effect: effect, code: "CODE", message });
const runtimeError = (member: Member, message: string) =>
  member.emit(Type.ERROR, { error_scope: "runtime", error_effect: "terminal", code: "CODE", message });
/** The native runtime's failed turn up to its error answer: it declares `TURN_FAILED` and has only a passing `ERROR`. */
const failNativeTurnSoFar = async (member: Member, turn: string) => {
  await start(member, turn);
  await turnError(member, turn, "diagnostic", `503 of ${turn}`);
  await member.emit(Type.ASSISTANT_COMPLETE, { is_error: true, content: `503 of ${turn}` });
};

describe("a team run's lifecycle report: which member events are a failure", () => {
  it("takes no error the runtime mends for a failure, and no error without evidence", async () => {
    const { phases, member } = await setUp();
    await start(member, "t1");
    await turnError(member, "t1", "diagnostic", "Reconnecting... 1/5");
    await turnError(member, "t1", "diagnostic", "Reconnecting... 2/5");
    await member.emit(Type.ERROR, { code: "CODE", message: "an error that names no effect" });
    await member.emit(Type.TURN_COMPLETED, { turn_id: "t1", reason: "completed" });

    expect(phases).toEqual(["ATTACHED", "WORKING", "WAITING"]);
  });

  it("tells a terminal error once for its turn, and nothing for the error status after it", async () => {
    const { phases, member } = await setUp();
    await start(member, "t1");
    await turnError(member, "t1", "terminal", "stream closed");
    await turnError(member, "t1", "terminal", "stream closed again");

    expect(phases).toEqual(["ATTACHED", "WORKING", "WAITING", "FAILED(stream closed)"]);
  });

  it("tells a native turn's failure when the turn has ended, with its text", async () => {
    const { phases, member } = await setUp(RuntimeKind.AUTOBYTEUS);
    await failNativeTurnSoFar(member, "n1");
    expect(failuresIn(phases), "the turn still runs").toEqual([]);

    await member.emit(Type.TURN_COMPLETED, { turn_id: "n1", reason: "completed" });

    expect(phases).toEqual(["ATTACHED", "WORKING", "WAITING", "FAILED(503 of n1)"]);
  });

  it.each([
    ["the next turn starts", [[Type.TURN_STARTED, { turn_id: "n2", origin: "input" }], [Type.TURN_COMPLETED, { turn_id: "n2" }]]],
    ["the turn is interrupted", [[Type.TURN_INTERRUPTED, { turn_id: "n1", reason: "user" }]]],
  ] as const)("forgets a declared failure when %s", async (_label, events) => {
    const { phases, member } = await setUp(RuntimeKind.AUTOBYTEUS);
    await failNativeTurnSoFar(member, "n1");
    for (const [type, payload] of events) await member.emit(type, payload);

    const delivered = await member.emit(Type.AGENT_STATUS, { status: "error" });

    expect(delivered.map((event) => event.payload.status), "the run reads error").toEqual(["error"]);
    expect(failuresIn(phases)).toEqual([]);
  });

  it("tells nothing for an error status without a declared failure, then the error that follows it, with its text", async () => {
    const { phases, member } = await setUp();
    await member.emit(Type.AGENT_STATUS, { status: "error" });
    expect(failuresIn(phases)).toEqual([]);

    await runtimeError(member, "the CLI cannot start");

    expect(failuresIn(phases)).toEqual(["FAILED(the CLI cannot start)"]);
  });

  it("tells a terminal error without a turn every time", async () => {
    const { phases, member } = await setUp();
    await runtimeError(member, "cannot start");
    await runtimeError(member, "cannot start");

    expect(failuresIn(phases)).toEqual(["FAILED(cannot start)", "FAILED(cannot start)"]);
  });

  it("counts the active turn as told when a terminal error without a turn fails it", async () => {
    const { phases, member } = await setUp();
    await start(member, "t1");
    await runtimeError(member, "the process ended");
    await turnError(member, "t1", "terminal", "turn failed");

    expect(failuresIn(phases)).toEqual(["FAILED(the process ended)"]);
  });

  it("still remembers the oldest turn a classification can repeat: 32 failed turns, then the first one again", async () => {
    const { phases, member } = await setUp(RuntimeKind.CLAUDE_AGENT_SDK);
    for (let turn = 1; turn <= 32; turn += 1) {
      await start(member, `c${turn}`);
      await turnError(member, `c${turn}`, "terminal", "limit");
    }

    const delivered = await member.emit(Type.ERROR_CLASSIFIED, { turn_id: "c1", error_kind: "usage_limit" });

    expect(delivered.map((event) => event.eventType)).toContain(Type.TURN_FAILED);
    expect(failuresIn(phases)).toHaveLength(32);
  });

  it("keeps each member's turns apart, and works while any member works", async () => {
    const { sources, phases, member } = await setUp(RuntimeKind.CODEX_APP_SERVER, "running");
    const other = sources.agentOf("team", RuntimeKind.CODEX_APP_SERVER, OTHER);
    await start(member, "turn-1");
    await turnError(member, "turn-1", "terminal", "first member");
    await start(other, "turn-1");
    await turnError(other, "turn-1", "terminal", "second member");

    expect(failuresIn(phases)).toEqual(["FAILED(first member)", "FAILED(second member)"]);
    expect(phases.at(-2)).toBe("WAITING");
  });

  it("ends with the root's run", async () => {
    const { sources, phases, member } = await setUp();
    await start(member, "t1");
    await turnError(member, "t1", "terminal", "stream closed");

    sources.endRootRun();

    expect(phases.at(-1)).toBe("TERMINATED");
  });
});
