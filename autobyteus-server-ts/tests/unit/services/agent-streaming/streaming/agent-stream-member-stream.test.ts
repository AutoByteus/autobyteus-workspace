import { NO_APPLICATION_RUN_VISIBILITY, NO_CONTINUE_TURN } from "../../../../helpers/run-routing-fakes.js";
import { describe, expect, it, vi } from "vitest";
import { isAgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { buildReplayTurnGroupId } from "../../../../../src/run-history/projection/historical-replay-event-identity.js";
import { AgentStreamHandler } from "../../../../../src/services/agent-streaming/agent-stream-handler.js";
import { memberRootOf, type AgentStreamMembers } from "../../../../../src/services/agent-streaming/agent-stream-members.js";
import { AgentStreamSequence } from "../../../../../src/services/agent-streaming/agent-stream-sequence.js";
import { getAgentRunEventMessageMapper } from "../../../../../src/services/agent-streaming/agent-run-event-message-mapper.js";
import { AgentSessionManager } from "../../../../../src/services/agent-streaming/agent-session-manager.js";
import { ClientMessageType, ServerMessageType } from "../../../../../src/services/agent-streaming/models.js";
import { TeamRunEventSourceType } from "../../../../../src/agent-team-execution/domain/team-run-event.js";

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
    readWindow: memberWindow, offlineStatus: { status: "offline", agent_id: agentRunId, background_tasks_running: 0, last_turn_failed: false },
    host: { kind: "team" as const, teamRunId: root.runId } }) };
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
    commandCoordinator as never, statusProjection as never, null, sequences as never, vi.fn(), members, NO_APPLICATION_RUN_VISIBILITY, NO_CONTINUE_TURN);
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

/**
 * autobyteus-688 F-API-3 (UC-3) and DEC-018: a Team member's stream follows the member through its Team root. It binds
 * when the member's run is published, whoever started it; while no run is bound, the member's failed start shows its
 * error card, unnumbered; once a run is bound, the run is its only source.
 */
describe("a Team member's stream follows the member through its Team (F-API-3, DEC-018)", () => {
  const followHarness = () => {
    let published: Record<string, any> | null = null;
    let teamActive = true;
    const registration: Array<(registered: boolean) => void> = [];
    const rootListeners = new Set<(event: unknown) => void>();
    const runListeners = new Set<(event: unknown) => void>();
    const mapper = getAgentRunEventMessageMapper();
    const sequence = new AgentStreamSequence(MEMBER, { storedTurnIds: () => new Set(["t1"]), whenPersisted: async () => undefined, map: (event) => mapper.map(event) });
    sequence.recordPredating();
    const run = { runId: MEMBER, getStatusSnapshot: () => ({ status: "running", agent_id: MEMBER }),
      subscribeToEvents: (listener: (event: unknown) => void) => { runListeners.add(listener); return () => runListeners.delete(listener); },
      getInputStateSnapshot: () => ({ run_instance_id: "i", revision: 0, entries: [], recoverableBlock: null }) };
    run.subscribeToEvents((event) => { if (isAgentRunEvent(event)) sequence.accept(event); });
    const follow = {
      registrations: { onRegistrationChanged: (_identity: unknown, listener: (registered: boolean) => void) => { registration.push(listener); return () => undefined; } },
      roots: { getActive: () => null },
      teams: { getActive: () => teamActive ? { subscribeToEvents: (listener: (event: unknown) => void) => {
        rootListeners.add(listener); return () => rootListeners.delete(listener); } } : null },
      runs: { getActive: () => published },
    };
    const sequences = { of: () => published ? sequence : null, follow: (_id: string, listener: (value: AgentStreamSequence | null) => void) => {
      listener(null); return () => undefined; } };
    const members: AgentStreamMembers = { locate: vi.fn(async (root, agentRunId) => ({ readWindow: memberWindow,
      offlineStatus: { status: "offline", agent_id: agentRunId, background_tasks_running: 0, last_turn_failed: false }, host: { kind: "team" as const, teamRunId: root.runId } })) };
    const handler = new AgentStreamHandler(new AgentSessionManager(), { getAgentRun: () => published } as never, undefined,
      { postUserMessage: vi.fn() } as never, {} as never, follow as never, sequences as never, vi.fn(), members, NO_APPLICATION_RUN_VISIBILITY, NO_CONTINUE_TURN);
    const connection = { send: vi.fn(), close: vi.fn() };
    /** One of the Team root's events for the member, as its root publishes it. */
    const rootEvent = (eventType: string, details: Record<string, unknown> = {}, agentRunId = MEMBER) => [...rootListeners].forEach((listener) => listener({
      eventSourceType: TeamRunEventSourceType.AGENT, execution: { agentRunId, memberAddress: "/worker" },
      payload: { eventType, details, statusHint: null, occurredAt: Date.parse("2026-12-02T05:00:00.000Z") } }));
    return {
      handler, connection, rootEvent,
      publish: () => { published = run; },
      teamEnds: () => { teamActive = false; published = null; registration.forEach((listener) => listener(false)); },
      teamRestores: () => { teamActive = true; registration.forEach((listener) => listener(true)); },
    };
  };
  const cards = (connection: { send: { mock: { calls: unknown[][] } } }) => sent(connection)
    .filter((message) => message.type === "ERROR" && message.payload.code === "COLLABORATION_AGENT_ACTIVATION_FAILED");
  const failure = { code: "COLLABORATION_AGENT_ACTIVATION_FAILED", message: "The member's runtime did not start." };

  it("a stream opened before the member's start binds when its run is published: an in-band snapshot", async () => {
    const h = followHarness();
    await h.handler.connect(h.connection as never, MEMBER, ROOT);
    await flush();
    const before = sent(h.connection).filter((message) => message.type === ServerMessageType.AGENT_STREAM_SNAPSHOT).length;
    h.publish();
    h.rootEvent("AGENT_STATUS", { status: "running" });
    await flush();
    const snapshots = sent(h.connection).filter((message) => message.type === ServerMessageType.AGENT_STREAM_SNAPSHOT);
    expect(snapshots.length).toBe(before + 1);
    expect(snapshots.at(-1)!.payload).toMatchObject({ input_state: { revision: 0 } });
  });

  it("a failed start shows its error card, unnumbered; a later successful start's snapshot follows (N-4)", async () => {
    const h = followHarness();
    await h.handler.connect(h.connection as never, MEMBER, ROOT);
    await flush();
    h.rootEvent("ERROR", failure);
    await flush();
    expect(cards(h.connection)).toHaveLength(1);
    const card = sent(h.connection).find((message) => message.type === "ERROR" && message.payload.code === failure.code) as Record<string, any>;
    expect(card.sequence).toBeUndefined();
    expect(card.payload).toMatchObject({ message: failure.message, error_scope: "runtime", error_effect: "terminal", turn_id: null,
      occurred_at: "2026-12-02T05:00:00.000Z" });
    h.publish();
    h.rootEvent("AGENT_STATUS", { status: "running" });
    await flush();
    expect(sent(h.connection).at(-1)?.type).toBe(ServerMessageType.AGENT_STREAM_SNAPSHOT);
  });

  it("once a run is bound it is the only source: a root ERROR for the member is not relayed", async () => {
    const h = followHarness();
    await h.handler.connect(h.connection as never, MEMBER, ROOT);
    h.publish();
    h.rootEvent("AGENT_STATUS", { status: "running" });
    await flush();
    h.rootEvent("ERROR", failure);
    await flush();
    expect(cards(h.connection)).toHaveLength(0);
  });

  it("a member whose Team stopped, then was restored and failed to start, shows the card (N-4)", async () => {
    const h = followHarness();
    await h.handler.connect(h.connection as never, MEMBER, ROOT);
    h.publish();
    h.rootEvent("AGENT_STATUS", { status: "running" });
    await flush();
    h.teamEnds();
    await flush();
    h.teamRestores();
    h.rootEvent("ERROR", failure);
    await flush();
    expect(cards(h.connection)).toHaveLength(1);
  });

  it("another member's events are not this member's", async () => {
    const h = followHarness();
    await h.handler.connect(h.connection as never, MEMBER, ROOT);
    await flush();
    // Another member of the same Team fails to start: not this member's card.
    h.rootEvent("ERROR", failure, "other-member");
    await flush();
    expect(cards(h.connection)).toHaveLength(0);
  });
});
