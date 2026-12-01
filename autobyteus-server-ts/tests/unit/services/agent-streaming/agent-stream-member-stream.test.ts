import { describe, expect, it, vi } from "vitest";
import { isAgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { buildReplayTurnGroupId } from "../../../../src/run-history/projection/historical-replay-event-identity.js";
import { AgentStreamHandler } from "../../../../src/services/agent-streaming/agent-stream-handler.js";
import { memberRootOf, type AgentStreamMembers } from "../../../../src/services/agent-streaming/agent-stream-members.js";
import { AgentStreamSequence } from "../../../../src/services/agent-streaming/agent-stream-sequence.js";
import { getAgentRunEventMessageMapper } from "../../../../src/services/agent-streaming/agent-run-event-message-mapper.js";
import { AgentSessionManager } from "../../../../src/services/agent-streaming/agent-session-manager.js";
import { ClientMessageType, ServerMessageType } from "../../../../src/services/agent-streaming/models.js";

/**
 * autobyteus-688 C-6: a Team or Org member's own stream on `/ws/agent/:agentRunId`, named with its root. The node finds
 * the member through its root, reads its status and stored window at its location, and takes no command on it.
 */

const ROOT = { kind: "agent_team" as const, runId: "team-1" };
const MEMBER = "member-run";
const flush = async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve(); };
const sent = (connection: { send: { mock: { calls: unknown[][] } } }) =>
  connection.send.mock.calls.map(([raw]) => JSON.parse(raw as string) as { type: string; payload: Record<string, any> });

/** The member's stored window: its input and its answer, in one stored turn. */
const memberWindow = async () => ({ earlier: null, replay: [
  { eventId: "u", turnGroupId: buildReplayTurnGroupId("t1", "u"), kind: "message" as const, role: "user" as const, content: "Review the PR.", media: null, ts: 1 },
  { eventId: "a", turnGroupId: buildReplayTurnGroupId("t1", "a"), kind: "message" as const, role: "assistant", content: "Reviewed.", media: null, ts: 2 },
] });

const harness = (input: { found?: boolean; activeRun?: Record<string, unknown> | null } = {}) => {
  const members: AgentStreamMembers = { locate: vi.fn(async (root, agentRunId) => input.found === false ? null : {
    readWindow: memberWindow, offlineStatus: { status: "offline", agent_id: agentRunId, background_tasks_running: 0 } }) };
  const statusProjection = { getRunStatusProjection: vi.fn(async () => { throw new Error("a member's status is read at its location"); }) };
  const listeners = new Set<(event: unknown) => void>();
  const activeRun = input.activeRun === undefined ? null : { runId: MEMBER, getStatusSnapshot: () => ({ status: "idle", agent_id: MEMBER }),
    subscribeToEvents: (listener: (event: unknown) => void) => { listeners.add(listener); return () => listeners.delete(listener); },
    getInputStateSnapshot: () => ({ run_instance_id: "i", revision: 0, entries: [], recoverableBlock: null }), ...input.activeRun };
  const mapper = getAgentRunEventMessageMapper();
  const sequence = new AgentStreamSequence(MEMBER, { storedTurnIds: () => new Set(["t1"]), whenPersisted: async () => undefined, map: (event) => mapper.map(event) });
  sequence.recordPredating();
  if (activeRun) activeRun.subscribeToEvents((event) => { if (isAgentRunEvent(event)) sequence.accept(event); });
  const sequences = { of: () => activeRun ? sequence : null, follow: (_id: string, listener: (value: AgentStreamSequence | null) => void) => {
    listener(activeRun ? sequence : null); return () => undefined; } };
  const commandCoordinator = { postUserMessage: vi.fn() };
  const handler = new AgentStreamHandler(new AgentSessionManager(), { getAgentRun: () => activeRun } as never, undefined,
    commandCoordinator as never, statusProjection as never, null, sequences as never, vi.fn(), members);
  const connection = { send: vi.fn(), close: vi.fn() };
  return { handler, connection, members, commandCoordinator, statusProjection };
};

describe("a member's own agent stream (autobyteus-688 C-6)", () => {
  it("names the member by its root: none, a root, or invalid", () => {
    expect(memberRootOf({})).toBeNull();
    expect(memberRootOf({ root_kind: "agent_org", root_run_id: " org-1 " })).toEqual({ kind: "agent_org", runId: "org-1" });
    expect(memberRootOf({ root_kind: "agent_team" })).toBe("invalid");
    expect(memberRootOf({ root_kind: "agent", root_run_id: "x" })).toBe("invalid");
  });

  it("a stopped member: found through its root, its offline status, its stored window's history frames", async () => {
    const h = harness();
    const sessionId = await h.handler.connect(h.connection as never, MEMBER, ROOT);
    await flush();
    expect(sessionId).not.toBeNull();
    expect(h.members.locate).toHaveBeenCalledWith(ROOT, MEMBER);
    expect(h.statusProjection.getRunStatusProjection).not.toHaveBeenCalled();
    const messages = sent(h.connection);
    expect(messages.find((message) => message.type === ServerMessageType.AGENT_STATUS)?.payload).toMatchObject({ status: "offline", agent_id: MEMBER });
    const snapshot = messages.find((message) => message.type === ServerMessageType.AGENT_STREAM_SNAPSHOT)!;
    expect(snapshot.payload.frames.map((frame: { type: string }) => frame.type)).toEqual(["TURN_STARTED", "USER_MESSAGE", "SEGMENT_START",
      "SEGMENT_CONTENT", "SEGMENT_END", "TURN_COMPLETED"]);
  });

  it("a live member: its own status, its window, then its own numbered frames", async () => {
    const h = harness({ activeRun: {} });
    const sessionId = await h.handler.connect(h.connection as never, MEMBER, ROOT);
    await flush();
    expect(sessionId).not.toBeNull();
    const messages = sent(h.connection);
    expect(messages.find((message) => message.type === ServerMessageType.AGENT_STATUS)?.payload).toMatchObject({ status: "idle" });
    expect(messages.find((message) => message.type === ServerMessageType.AGENT_STREAM_SNAPSHOT)?.payload).toMatchObject({ base_sequence: 0,
      input_state: { revision: 0 } });
  });

  it("a run the root does not hold here is not found (4004)", async () => {
    const h = harness({ found: false });
    expect(await h.handler.connect(h.connection as never, MEMBER, ROOT)).toBeNull();
    expect(sent(h.connection)[0]).toMatchObject({ type: "ERROR", payload: { code: "AGENT_NOT_FOUND" } });
    expect(h.connection.close).toHaveBeenCalledWith(4004);
  });

  it("takes no command: a member's commands keep its root's route", async () => {
    const h = harness({ activeRun: {} });
    const sessionId = (await h.handler.connect(h.connection as never, MEMBER, ROOT))!;
    await flush();
    await h.handler.handleMessage(sessionId, JSON.stringify({ type: ClientMessageType.SEND_MESSAGE, payload: { content: "hi" } }));
    await flush();
    expect(h.commandCoordinator.postUserMessage).not.toHaveBeenCalled();
    expect(sent(h.connection).at(-1)).toMatchObject({ type: "ERROR", payload: { code: "COMMAND_NOT_ON_MEMBER_STREAM" } });
  });
});


