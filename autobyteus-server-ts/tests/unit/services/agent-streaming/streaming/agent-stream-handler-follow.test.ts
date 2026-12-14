import type { RunOwnerApplication } from "../../../../../src/runtime-management/domain/application-owned-run.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentRunEventType, isAgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { AgentStreamSequence } from "../../../../../src/services/agent-streaming/agent-stream-sequence.js";
import { AgentStreamHandler } from "../../../../../src/services/agent-streaming/agent-stream-handler.js";
import { NO_CONTINUE_TURN } from "../../../../helpers/run-routing-fakes.js";
import { getAgentRunEventMessageMapper } from "../../../../../src/services/agent-streaming/agent-run-event-message-mapper.js";
import { AgentSessionManager } from "../../../../../src/services/agent-streaming/agent-session-manager.js";
import { ClientMessageType, ServerMessageType } from "../../../../../src/services/agent-streaming/models.js";
import { ActiveCollaborationRootDirectory } from "../../../../../src/agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { createAgentRootExecutionIdentity } from "../../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";

/**
 * autobyteus-461 SR-064: a delegated agent's own stream (rule 2) follows its run by run ID. A delegator's Task message
 * restores the stopped child while the user watches it: its events arrive on the open session with no reconnect and
 * no send; after a stop the session stays open with the stopped status; an own send during the restore binds once.
 */
const RUN = "child-run";
const stopped = { status: "offline", isActive: false, shouldConnectStream: false, lastKnownStatus: "IDLE",
  statusSource: "HISTORICAL_METADATA", statusPayload: { status: "offline", agent_id: RUN } };
const boundary = { hasAgentExecution: () => true, remoteNodeOf: () => null, ownsAgentRun: () => true, deliverExactAgentMessage: async () => ({ accepted: true as const }), deliverToPeerRun: async () => ({ accepted: true as const }) };

const fakeRun = () => {
  const listeners = new Set<(event: unknown) => void>();
  return {
    runId: RUN, runtimeKind: "autobyteus",
    getStatusSnapshot: () => ({ status: "running" }),
    getInputStateSnapshot: () => ({ run_instance_id: `${RUN}-instance`, revision: 0, entries: [], recoverableBlock: null }),
    interrupt: vi.fn(async () => ({ accepted: true })),
    approveToolInvocation: vi.fn(async () => ({ accepted: true })),
    subscribeToEvents: vi.fn((listener: (event: unknown) => void) => { listeners.add(listener); return () => listeners.delete(listener); }),
    emit: (delta: string) => listeners.forEach((listener) => listener({ runId: RUN, eventType: AgentRunEventType.SEGMENT_CONTENT,
      payload: { id: "item-1", delta, segment_type: "text" }, statusHint: null, occurredAt: 1795452909697 })),
    status: (status: string) => listeners.forEach((listener) => listener({ runId: RUN, eventType: AgentRunEventType.AGENT_STATUS,
      payload: { status, agent_id: RUN }, statusHint: null, occurredAt: 1795452909697 })),
    listenerCount: () => listeners.size,
  };
};

/** `owner`: the installed application that owns the run (autobyteus-80 UC-004); none for a person's run. */
const setup = (owner: RunOwnerApplication | null = null) => {
  const registrations = new ActiveCollaborationRootDirectory();
  const hostReady = new Set<(run: never) => void>();
  let live: ReturnType<typeof fakeRun> | null = null;
  const root = {
    activeAgentRun: () => live as never,
    onAgentReady: (listener: (run: never) => void) => { hostReady.add(listener); return () => hostReady.delete(listener); },
  };
  let registered = false;
  const agentRunService = { getAgentRun: vi.fn(() => live), recordRunActivity: vi.fn() };
  let reservation: ReturnType<ActiveCollaborationRootDirectory["reserve"]> | null = null;
  /** Each run's own stream sequence (SR-087), attached at its activation and released with it, as its resources do. */
  const attached = new Map<object, Readonly<{ sequence: AgentStreamSequence; release: () => void }>>();
  const activate = (run: ReturnType<typeof fakeRun>) => {
    const mapper = getAgentRunEventMessageMapper();
    const sequence = new AgentStreamSequence(RUN, { storedTurnIds: () => new Set(), whenPersisted: async () => undefined, map: (event) => mapper.map(event) });
    sequence.recordPredating();
    const off = run.subscribeToEvents((event) => { if (isAgentRunEvent(event)) sequence.accept(event); });
    attached.set(run, { sequence, release: () => { off(); sequence.dispose(); followers.forEach((listener) => listener(null)); } });
    followers.forEach((listener) => listener(sequence));
  };
  const followers = new Set<(sequence: AgentStreamSequence | null) => void>();
  const sequences = {
    of: (id: string) => (live && id === RUN ? attached.get(live)?.sequence ?? null : null),
    follow: (id: string, listener: (sequence: AgentStreamSequence | null) => void) => {
      followers.add(listener);
      listener(sequences.of(id));
      return () => { followers.delete(listener); };
    },
  };
  /** The delegator's Task message restores the child: its root registers, then its host is made ready in its gate. */
  const restore = () => {
    reservation = registrations.reserve(createAgentRootExecutionIdentity(RUN), boundary);
    registered = true;
    reservation.commit();
    const run = fakeRun();
    activate(run);
    live = run;
    hostReady.forEach((listener) => listener(run as never));
    return run;
  };
  const stop = () => { if (live) attached.get(live)?.release(); live = null; registered = false; reservation?.release(); };
  /** The application activates its run (a binding's start or restore): no standalone root, only the run and its sequence. */
  const activateApplicationRun = () => {
    const run = fakeRun();
    activate(run);
    live = run;
    return run;
  };
  /** The run stops as the run manager stops it: it leaves the live runs, then its resources (its sequence) detach. */
  const stopApplicationRun = () => { const run = live!; live = null; attached.get(run)?.release(); };
  /**
   * A stop in the order the runtime takes it (CR-461-103): the root unregisters first, then the run reports its final
   * status, then its resources (its sequence) detach and it leaves the run manager.
   */
  const stopInOrder = async (beforeDetach: () => Promise<void>) => {
    const run = live!;
    registered = false;
    reservation?.release();
    await beforeDetach();
    run.status("offline");
    attached.get(run)?.release();
    live = null;
  };
  const coordinator = { postUserMessage: vi.fn(async (input: any) => {
    const run = live ?? restore();
    input.onActiveRunReady?.(run);
    return { ack: { command_type: "SEND_MESSAGE", run_id: RUN, message_id: input.messageId, dedupe_key: input.dedupeKey,
      state: "accepted", accepted: true, duplicate: false } };
  }) };
  const handler = new AgentStreamHandler(new AgentSessionManager(), agentRunService as never,
    // A run still in the run manager answers its live status; a stopped one its stored offline (as the projection does).
    undefined, coordinator as never, { getRunStatusProjection: vi.fn(async () => (live
      ? { ...stopped, status: "idle", statusPayload: { status: "idle", agent_id: RUN } } : stopped)) } as never,
    { registrations, roots: { getActive: (id: string) => (registered && id === RUN ? root : null) },
      teams: { getActive: () => null }, runs: { getActive: () => null } },
    sequences, async () => ({ replay: [], earlier: null }), undefined,
    { ownerOfRun: async (id: string) => (owner && id === RUN ? owner : null) }, NO_CONTINUE_TURN);
  const connection = { send: vi.fn(), close: vi.fn() };
  const wire = () => connection.send.mock.calls.map(([raw]) => JSON.parse(raw));
  // Coalesced content leaves as numbered batches (SR-087).
  const deltas = () => wire().filter((message) => message.type === ServerMessageType.SEGMENT_CONTENT_BATCH)
    .flatMap((message) => message.payload.items.map((item: { delta: string }) => item.delta));
  const snapshots = () => wire().filter((message) => message.type === ServerMessageType.AGENT_STREAM_SNAPSHOT);
  return { handler, connection, restore, stop, stopInOrder, wire, deltas, snapshots, coordinator, activateApplicationRun, stopApplicationRun };
};

const settle = async () => { for (let i = 0; i < 10; i += 1) await Promise.resolve(); vi.advanceTimersByTime(500); await Promise.resolve(); };

describe("AgentStreamHandler follows its run (SR-064)", () => {
  afterEach(() => vi.useRealTimers());

  it("a stopped child restored by its delegator's Task message streams on the open session, with no reconnect or send", async () => {
    vi.useFakeTimers();
    const { handler, connection, restore, deltas } = setup();
    expect(await handler.connect(connection, RUN)).toBeTruthy();
    const run = restore();
    run.emit("first");
    run.emit("output");
    await settle();
    expect(deltas().join("")).toBe("firstoutput");
    expect(connection.close).not.toHaveBeenCalled();
  });

  it("after a stop the session stays open with the stopped status, and binds again on the next restore", async () => {
    vi.useFakeTimers();
    const { handler, connection, restore, stop, wire, deltas } = setup();
    await handler.connect(connection, RUN);
    const first = restore();
    stop();
    await settle();
    expect(first.listenerCount()).toBe(0);
    expect(wire().at(-1)).toMatchObject({ type: ServerMessageType.AGENT_STATUS, payload: { status: "offline" } });
    expect(connection.close).not.toHaveBeenCalled();
    restore().emit("again");
    await settle();
    expect(deltas()).toEqual(["again"]);
  });

  it("an own send during the restore binds once and does not duplicate events", async () => {
    vi.useFakeTimers();
    const { handler, connection, deltas } = setup();
    const sessionId = (await handler.connect(connection, RUN))!;
    await handler.handleMessage(sessionId, JSON.stringify({ type: ClientMessageType.SEND_MESSAGE, payload: {
      content: "hello", message_id: "m1", dedupe_key: "d1" } }));
    const run = (handler as unknown as { subscribedRunsBySessionId: Map<string, ReturnType<typeof fakeRun>> }).subscribedRunsBySessionId.get(sessionId)!;
    expect(run.listenerCount()).toBe(1);
    run.emit("once");
    await settle();
    expect(deltas()).toEqual(["once"]);
  });

  it("CR-461-103: a run that unregisters before its final status shows that status, not the live one read at the unregistration", async () => {
    vi.useFakeTimers();
    const { handler, connection, restore, stopInOrder, wire } = setup();
    await handler.connect(connection, RUN);
    const run = restore();
    run.status("idle");
    await settle();
    await stopInOrder(settle);
    await settle();
    const statuses = wire().filter((message) => message.type === ServerMessageType.AGENT_STATUS).map((message) => message.payload.status);
    expect(statuses.at(-1), JSON.stringify(statuses)).toBe("offline");
    // The run's own idle, then only offline: no stale live status after the stop.
    expect(statuses.lastIndexOf("idle"), JSON.stringify(statuses)).toBe(statuses.indexOf("idle"));
    expect(run.listenerCount()).toBe(0);
    expect(connection.close).not.toHaveBeenCalled();
  });
});

describe("AgentStreamHandler: an installed application's run, read-only (autobyteus-80 UC-004)", () => {
  afterEach(() => vi.useRealTimers());
  const LEAD_RADAR: RunOwnerApplication = { applicationId: "lead-radar", name: "Lead Radar" };
  const send = (handler: AgentStreamHandler, sessionId: string, type: string, payload: Record<string, unknown>) =>
    handler.handleMessage(sessionId, JSON.stringify({ type, payload }));

  it("shows the working run's real status and its frames live, with no queued input; every command is refused and reaches nothing", async () => {
    vi.useFakeTimers();
    const { handler, connection, wire, deltas, snapshots, coordinator, activateApplicationRun } = setup(LEAD_RADAR);
    const run = activateApplicationRun();
    const sessionId = (await handler.connect(connection, RUN))!;
    await settle();
    expect(wire().slice(0, 2).map((message) => [message.type, message.payload.status])).toEqual([
      [ServerMessageType.CONNECTED, undefined], [ServerMessageType.AGENT_STATUS, "running"]]);
    expect(snapshots()).toHaveLength(1);
    expect(snapshots()[0].payload.input_state).toBeNull();
    run.emit("working");
    await settle();
    expect(deltas()).toEqual(["working"]);

    await send(handler, sessionId, ClientMessageType.SEND_MESSAGE, { content: "hi", message_id: "m1", dedupe_key: "d1" });
    await send(handler, sessionId, ClientMessageType.INTERRUPT_GENERATION, { command_id: "c1" });
    await send(handler, sessionId, ClientMessageType.APPROVE_TOOL, { invocation_id: "i1" });
    await settle();
    const refusals = wire().filter((message) => message.type === ServerMessageType.ERROR);
    expect(refusals.map((message) => message.payload)).toEqual(Array(3).fill(expect.objectContaining({
      code: "RUN_OWNED_BY_APPLICATION", message: "This run belongs to Lead Radar; it is read-only here." })));
    expect(coordinator.postUserMessage).not.toHaveBeenCalled();
    expect(run.interrupt).not.toHaveBeenCalled();
    expect(run.approveToolInvocation).not.toHaveBeenCalled();
    await handler.disconnect(sessionId);
    expect(run.listenerCount()).toBe(1); // only its own sequence's
  });

  it("follows the run across the app's restores: binds each new sequence on the open view, and shows the stop", async () => {
    vi.useFakeTimers();
    const { handler, connection, wire, deltas, snapshots, stopApplicationRun, activateApplicationRun } = setup(LEAD_RADAR);
    await handler.connect(connection, RUN);
    await settle();
    expect(snapshots()).toHaveLength(1); // its stored conversation
    activateApplicationRun().emit("first");
    await settle();
    expect(deltas()).toEqual(["first"]);
    expect(snapshots()).toHaveLength(2); // the run's live snapshot, in-band
    stopApplicationRun();
    await settle();
    expect(wire().at(-1)).toMatchObject({ type: ServerMessageType.AGENT_STATUS, payload: { status: "offline" } });
    activateApplicationRun().emit("again");
    await settle();
    expect(deltas()).toEqual(["first", "again"]);
    expect(connection.close).not.toHaveBeenCalled();
  });

  it("before: a session that follows the run by a root never sees an application's run start (it has none), and would command it", async () => {
    vi.useFakeTimers();
    const { handler, connection, deltas, coordinator, activateApplicationRun } = setup(null);
    const sessionId = (await handler.connect(connection, RUN))!;
    activateApplicationRun().emit("unseen");
    await settle();
    expect(deltas()).toEqual([]);
    await send(handler, sessionId, ClientMessageType.SEND_MESSAGE, { content: "hi", message_id: "m1", dedupe_key: "d1" });
    expect(coordinator.postUserMessage).toHaveBeenCalledOnce();
  });
});
