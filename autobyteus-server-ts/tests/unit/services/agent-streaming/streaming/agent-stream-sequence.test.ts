import { AgentRunPresentationAdapter } from "../../../../../src/agent-collaboration/execution/events/collaboration-agent-presentation-adapter.js";
import { projectAgentPresentationMessage } from "../../../../../src/agent-collaboration/execution/events/agent-presentation-message-projector.js";
import { describe, expect, it } from "vitest";
import { AgentRunEventType, type AgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { AgentStreamSequence } from "../../../../../src/services/agent-streaming/agent-stream-sequence.js";
import { activeRunSnapshot, storedRunSnapshot } from "../../../../../src/services/agent-streaming/agent-stream-snapshot.js";
import { getAgentRunEventMessageMapper } from "../../../../../src/services/agent-streaming/agent-run-event-message-mapper.js";
import { buildReplayTurnGroupId } from "../../../../../src/run-history/projection/historical-replay-event-identity.js";
import type { HistoricalReplayEvent } from "../../../../../src/run-history/projection/historical-replay-event-types.js";

const RUN = "run-1";
const event = (eventType: AgentRunEventType, payload: Record<string, unknown>): AgentRunEvent =>
  ({ runId: RUN, eventType, payload, statusHint: null, occurredAt: 1795452909697 });
const segment = (turnId: string, id: string, segmentType = "text") => [
  event(AgentRunEventType.SEGMENT_START, { id, turn_id: turnId, segment_type: segmentType }),
  event(AgentRunEventType.SEGMENT_CONTENT, { id, turn_id: turnId, segment_type: segmentType, delta: `${id}-text` }),
  event(AgentRunEventType.SEGMENT_END, { id, turn_id: turnId }),
];
const completed = (turnId: string) => event(AgentRunEventType.TURN_COMPLETED, { turn_id: turnId });
/** A stored record of the run's memory, as its replay reads it (autobyteus-688 C-1: the snapshot's history frames). */
const stored = (turnId: string | null, content: string, kind: "message" | "reasoning" = "message"): HistoricalReplayEvent => {
  const eventId = `stored:${content}`;
  return kind === "message"
    ? { eventId, turnGroupId: buildReplayTurnGroupId(turnId, eventId), kind, role: "assistant", content, media: null, ts: 1 }
    : { eventId, turnGroupId: buildReplayTurnGroupId(turnId, eventId), kind, content, media: null, ts: 1 };
};
const window = (replay: HistoricalReplayEvent[]) => ({ replay, earlier: null });
type Frame = { type: string; payload: { turn_id?: string | null; delta?: string }; sequence?: number };
/** The snapshot's history frames (unnumbered) and its unconfirmed turns' frames (numbered). */
const storedFrames = (result: { frames: readonly unknown[] }) => (result.frames as Frame[]).filter((frame) => frame.sequence === undefined);
const turnFrames = (result: { frames: readonly unknown[] }) => (result.frames as Frame[]).filter((frame) => frame.sequence !== undefined);
/** The texts the history frames carry, in order. */
const storedTexts = (result: { frames: readonly unknown[] }) =>
  storedFrames(result).filter((frame) => frame.type === "SEGMENT_CONTENT").map((frame) => frame.payload.delta);

const deferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
};

/**
 * A run with its memory (the stored entries as the projection reads them), its sequence and its writer's queue. A turn's
 * records are written when the test says, as the native settle or the external recorder's queue would write them.
 */
const harness = (options: { predating?: string[]; memory?: HistoricalReplayEvent[] } = {}) => {
  const memory = [...(options.memory ?? [])];
  const persisted: ReturnType<typeof deferred>[] = [];
  const mapper = getAgentRunEventMessageMapper();
  const sequence = new AgentStreamSequence(RUN, {
    storedTurnIds: () => new Set(options.predating ?? []),
    whenPersisted: () => { const next = deferred(); persisted.push(next); return next.promise; },
    map: (runEvent) => mapper.map(runEvent),
  });
  sequence.recordPredating();
  let duringRead: () => void = () => undefined;
  const readWindow = async () => {
    duringRead();
    return window([...memory]);
  };
  const snapshot = async () => {
    const connection = await sequence.connect((base) => activeRunSnapshot(sequence, base, readWindow, null));
    const after: unknown[] = [];
    connection.subscribe((frame) => after.push(frame.message.toJSON()));
    return { ...connection.snapshot, after };
  };
  /** How many sources carry the turn: its stored entries, its replayed frames, its frames after the base. */
  const sourcesOf = (result: Awaited<ReturnType<typeof snapshot>>, turnId: string) => [
    storedFrames(result).some((frame) => frame.payload.turn_id === turnId),
    turnFrames(result).some((frame) => frame.payload.turn_id === turnId),
    (result.after as { payload: { turn_id?: string } }[]).some((frame) => frame.payload.turn_id === turnId),
  ].filter(Boolean).length;
  return {
    sequence, memory, persisted, snapshot, sourcesOf,
    emit: (...events: AgentRunEvent[]) => events.forEach((runEvent) => sequence.accept(runEvent)),
    onRead: (work: () => void) => { duringRead = work; },
  };
};
const settle = async () => { for (let i = 0; i < 5; i += 1) await Promise.resolve(); };

/** autobyteus-461 SR-087: each turn of an agent run's own stream comes from one source, never two, and is never lost. */
describe("AgentStreamSequence snapshot", () => {
  it("a segment closed before the base but not yet written appears once, from the turn's frames (native order)", async () => {
    const run = harness();
    run.emit(...segment("t1", "s1"));
    const result = await run.snapshot();
    expect(run.sourcesOf(result, "t1")).toBe(1);
    expect(turnFrames(result).map((frame) => frame.type)).toEqual(["SEGMENT_START", "SEGMENT_CONTENT", "SEGMENT_END"]);
    expect(result.base_sequence).toBe(3);
  });

  it("autobyteus-646 AR-012: ERROR_CLASSIFIED never reaches a client (no frame, no \"Unmapped AgentRunEvent\" error)", async () => {
    const run = harness();
    run.emit({ eventType: AgentRunEventType.ERROR_CLASSIFIED, runId: RUN, statusHint: null, occurredAt: 1795452909697,
      payload: { turn_id: "t9", error_kind: "usage_limit" } } as AgentRunEvent);
    const result = await run.snapshot();
    expect(turnFrames(result)).toEqual([]);
    expect(result.base_sequence).toBe(0);
  });

  it("a completed turn still in the external writer's queue appears once, from its frames", async () => {
    const run = harness();
    run.emit(...segment("t1", "s1"), completed("t1"));
    run.memory.push(stored("t1", "partly written"));
    const result = await run.snapshot();
    expect(run.sourcesOf(result, "t1")).toBe(1);
    expect(storedFrames(result)).toEqual([]);
  });

  it("a segment written during the read appears once: its turn is unconfirmed at the base", async () => {
    const run = harness();
    run.emit(...segment("t1", "s1"));
    run.onRead(() => run.memory.push(stored("t1", "s1-text")));
    const result = await run.snapshot();
    expect(run.sourcesOf(result, "t1")).toBe(1);
  });

  it("reasoning flushed while still open at a tool boundary appears once", async () => {
    const run = harness();
    run.emit(
      event(AgentRunEventType.SEGMENT_START, { id: "r1", turn_id: "t1", segment_type: "reasoning" }),
      event(AgentRunEventType.SEGMENT_CONTENT, { id: "r1", turn_id: "t1", segment_type: "reasoning", delta: "thinking" }),
      event(AgentRunEventType.SEGMENT_START, { id: "tool-1", turn_id: "t1", segment_type: "tool_call" }),
    );
    run.memory.push(stored("t1", "thinking", "reasoning"));
    const result = await run.snapshot();
    expect(run.sourcesOf(result, "t1")).toBe(1);
    expect(storedFrames(result)).toEqual([]);
  });

  it("a turn confirmed during the read appears once: it is not in the base's confirmed set", async () => {
    const run = harness();
    run.emit(...segment("t1", "s1"), completed("t1"));
    run.onRead(() => { run.memory.push(stored("t1", "s1-text")); run.persisted[0]!.resolve(); });
    const result = await run.snapshot();
    expect(run.sourcesOf(result, "t1")).toBe(1);
    expect(turnFrames(result)).toHaveLength(4);
  });

  it("a turn confirmed before the base comes from the stored read, and its frames are dropped", async () => {
    const run = harness();
    run.emit(...segment("t1", "s1"), completed("t1"));
    run.memory.push(stored("t1", "s1-text"));
    run.persisted[0]!.resolve();
    await settle();
    const result = await run.snapshot();
    expect(run.sourcesOf(result, "t1")).toBe(1);
    expect(storedTexts(result)).toEqual(["s1-text"]);
    expect(turnFrames(result)).toEqual([]);
  });

  it("a run restored after an idle shutdown or a restart keeps its whole earlier conversation", async () => {
    const run = harness({ predating: ["t0"], memory: [stored(null, "hello"), stored("t0", "earlier answer")] });
    run.emit(...segment("t1", "s1"));
    const result = await run.snapshot();
    expect(storedTexts(result)).toEqual(["hello", "earlier answer"]);
    expect(run.sourcesOf(result, "t1")).toBe(1);
  });

  it("an earlier turn interrupted without TURN_COMPLETED appears once, from the stored read", async () => {
    const run = harness({ predating: ["t0"], memory: [stored("t0", "cut off")] });
    const result = await run.snapshot();
    expect(run.sourcesOf(result, "t0")).toBe(1);
  });

  it("a turn written before its first frame reaches the sequence appears once: it is not among the predating turns", async () => {
    const run = harness();
    run.memory.push(stored("t2", "settled first"));
    const pending = run.snapshot();
    run.emit(...segment("t2", "s2"));
    const result = await pending;
    expect(storedFrames(result)).toEqual([]);
    expect(run.sourcesOf(result, "t2")).toBe(1);
  });

  it("frames after the base continue in order; entries with no turn are always kept", async () => {
    const run = harness({ memory: [stored(null, "user message")] });
    run.onRead(() => run.emit(...segment("t3", "s3")));
    const result = await run.snapshot();
    expect(storedTexts(result)).toEqual(["user message"]);
    expect((result.after as { sequence: number }[]).map((frame) => frame.sequence)).toEqual([1, 2, 3]);
  });

  it("an exact repeated status is not numbered", () => {
    const run = harness();
    run.emit(event(AgentRunEventType.AGENT_STATUS, { status: "running" }), event(AgentRunEventType.AGENT_STATUS, { status: "running" }));
    expect(run.sequence.base().baseSequence).toBe(1);
  });

  it("an active run's snapshot carries its input state, read after the stored part (autobyteus-540 D-8)", async () => {
    const run = harness();
    const order: string[] = [];
    const inputState = { run_instance_id: "instance-1", revision: 2, recoverableBlock: null, entries: [{ sequence: 1,
      message_id: "client_msg-2", dedupe_key: "client_msg-2", turn_id: null, state: "queued" as const, content: "next",
      sender_type: "user" as const, file_attachments: [], accepted_at: "2026-11-23T16:55:09.000Z" }] };
    const connection = await run.sequence.connect((base) => activeRunSnapshot(run.sequence, base,
      async () => { order.push("stored"); return window([]); },
      () => { order.push("input_state"); return inputState; }));
    expect(connection.snapshot.input_state).toEqual(inputState);
    expect(order).toEqual(["stored", "input_state"]);
    connection.close();
  });

  it("a stopped run's snapshot is its stored window's history frames, with no turn frames", async () => {
    const result = await storedRunSnapshot(RUN, async () => window([stored("t9", "all of it")]));
    expect(result).toMatchObject({ earlier: null, input_state: null, base_sequence: 0, live_sequence_id: null });
    expect(storedTexts(result)).toEqual(["all of it"]);
    expect(turnFrames(result)).toEqual([]);
  });

  it("a run whose stored turns could not be read refuses a snapshot instead of guessing", async () => {
    const sequence = new AgentStreamSequence(RUN, { storedTurnIds: () => { throw new Error("unreadable"); },
      whenPersisted: async () => undefined, map: (runEvent) => getAgentRunEventMessageMapper().map(runEvent) });
    sequence.recordPredating();
    await expect(sequence.connect((base) => activeRunSnapshot(sequence, base, async () => window([]), null)))
      .rejects.toThrow("no record of its stored turns");
  });

  it.each([
    ["interrupted", (turnId: string) => event(AgentRunEventType.TURN_INTERRUPTED, { turn_id: turnId })],
    ["ended by a turn-terminal error", (turnId: string) => event(AgentRunEventType.ERROR,
      { code: "X", message: "failed", error_scope: "turn", error_effect: "terminal", turn_id: turnId })],
  ] as const)("CR-461-100: a turn %s is confirmed once written, its frames dropped; a later snapshot reads it from the stored part once", async (_label, end) => {
    const run = harness();
    run.emit(...segment("t1", "s1"), end("t1"));
    run.memory.push(stored("t1", "s1-text"));
    run.persisted[0]!.resolve();
    await settle();
    const result = await run.snapshot();
    expect(turnFrames(result)).toEqual([]);
    expect(storedTexts(result)).toEqual(["s1-text"]);
    expect(run.sourcesOf(result, "t1")).toBe(1);
  });

  // CR-461-116 (F-91): after an agent runtime switch, the hand-over notice shows once live, at the marker's stored place,
  // as a reload shows it (base showed one): the marker is written before the sequence begins, so every snapshot carries it.
  it("CR-461-116: the runtime hand-over notice comes from the stored marker only, never also from its live echo", async () => {
    const marker = { eventId: "marker", turnGroupId: buildReplayTurnGroupId("runtime_switch", "marker"), kind: "system_task_notification",
      senderId: "system.runtime_handover", content: "Agent runtime changed", messageId: null, ts: 1 } as unknown as HistoricalReplayEvent;
    const run = harness({ predating: ["t0", "runtime_switch"], memory: [stored("t0", "earlier answer"), marker] });
    const echo = (turnId: string) => event(AgentRunEventType.SYSTEM_TASK_NOTIFICATION,
      { sender_id: "system.runtime_handover", content: "Agent runtime changed", turn_id: turnId });
    run.emit(echo("t1"), ...segment("t1", "s1"));
    const result = await run.snapshot();
    const notices = [
      ...storedFrames(result).filter((frame) => frame.type === "SYSTEM_TASK_NOTIFICATION"),
      ...turnFrames(result).filter((frame) => frame.type === "SYSTEM_TASK_NOTIFICATION"),
    ];
    expect(notices.map((frame) => frame.payload)).toEqual([expect.objectContaining({ sender_id: "system.runtime_handover",
      content: "Agent runtime changed", turn_id: "runtime_switch" })]);
    expect(turnFrames(result).some((frame) => frame.type === "SYSTEM_TASK_NOTIFICATION")).toBe(false);
    run.emit(echo("t2"));
    expect((result.after as { type: string }[]).filter((frame) => frame.type === "SYSTEM_TASK_NOTIFICATION")).toEqual([]);
    // Any other notice is a frame of its turn, as before.
    run.emit(event(AgentRunEventType.SYSTEM_TASK_NOTIFICATION, { sender_id: "system.skill_update_notifier", content: "skill changed", turn_id: "t2" }));
    expect((result.after as { type: string }[]).filter((frame) => frame.type === "SYSTEM_TASK_NOTIFICATION")).toHaveLength(1);
  });
});

it("maps the same transient switch suggestion for standalone and member streams without a row time", () => {
  const payload = {
    turn_id: "t1", revision: 1, status: "asking", ask_ms_left: 2400, reason: null, proposal: null, proposed_by: null, router_failure: null,
  };
  const update = event(AgentRunEventType.SWITCH_PROPOSAL_UPDATED, payload);
  const direct = getAgentRunEventMessageMapper().map(update);
  expect(direct.payload).toEqual(payload);
  const member = new AgentRunPresentationAdapter(() => null).adapt(update);
  if (member.kind !== "publish") throw new Error("Missing member update");
  expect(projectAgentPresentationMessage(member.event)).toEqual({ type: direct.type, payload });
});
