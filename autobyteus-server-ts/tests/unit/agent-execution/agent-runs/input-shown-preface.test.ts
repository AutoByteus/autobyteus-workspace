/**
 * autobyteus-83 REQ-011 (UC-015, AC-016): an input that carried the runtime hand-over shows it ("Show the full message").
 * One rule (`noticeTextShownWithInput`), written onto the row live (`inputRowEvents`), stored with the trace by the external
 * runtimes' recorder, replayed into the same row, and passed through the agent stream and the collaboration presentation.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { agentPresentationMessageSchema } from "@autobyteus/agent-presentation-contracts";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { presentAsNoticeMetadata } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRunPreface } from "../../../../src/agent-execution/domain/agent-run-input-preface.js";
import { inputRowEvents, type AgentRunInputRow } from "../../../../src/agent-execution/input/agent-run-input-rows.js";
import { FAILED_TURN_CONTINUE_SENDER_ID, USAGE_LIMIT_NOTICE_SENDER_ID, SKILL_UPDATE_NOTICE_SENDER_ID, TOOL_LIST_UPDATE_NOTICE_SENDER_ID } from "../../../../src/agent-execution/domain/system-task-notification-senders.js";
import { RuntimeMemoryEventAccumulator } from "../../../../src/agent-memory/services/runtime-memory-event-accumulator.js";
import { ExternalRuntimeMemoryWriter } from "../../../../src/agent-memory/store/external-runtime-memory-writer.js";
import { AgentMemoryService } from "../../../../src/agent-memory/services/agent-memory-service.js";
import { MemoryFileStore } from "../../../../src/agent-memory/store/memory-file-store.js";
import { buildHistoricalReplayEvents } from "../../../../src/run-history/projection/transformers/raw-trace-to-historical-replay-events.js";
import { getAgentRunEventMessageMapper } from "../../../../src/services/agent-streaming/agent-run-event-message-mapper.js";
import { projectAgentPresentationMessage } from "../../../../src/agent-collaboration/execution/events/agent-presentation-message-projector.js";
import { AgentRunPresentationAdapter } from "../../../../src/agent-collaboration/execution/events/collaboration-agent-presentation-adapter.js";
import { historyRunEvents } from "../../../../src/run-history/projection/history-run-events.js";
import { buildRestartNotice } from "../../../../src/restart-resume/restart-notice.js";
import { historyEntries } from "../../../helpers/history-entries.js";

const HANDOVER_TEXT = "[Platform notice — runtime changed]\n\nYour earlier work is in the journals under /memory/work_journal.";
const handover: AgentRunPreface = {
  id: "handover-1", text: HANDOVER_TEXT, recordAsNotice: false,
  presentation: { senderId: "system.runtime_handover", content: "Model changed from a to b." },
};
// A notice that is its own row (a skill update): shown as that row, never repeated on the input.
const skillUpdate: AgentRunPreface = {
  id: "skill-1", text: "[Platform notice — skill updated]", presentation: { senderId: SKILL_UPDATE_NOTICE_SENDER_ID, content: "[Platform notice — skill updated]" },
};

const tempDirs = new Set<string>();
afterEach(async () => {
  vi.useRealTimers();
  await Promise.all([...tempDirs].map((dir) => fs.rm(dir, { recursive: true, force: true })));
  tempDirs.clear();
});

const rowEvents = (row: AgentRunInputRow): AgentRunEvent[] => inputRowEvents("run-1", row).map((event, index) => ({ ...event, occurredAt: 1_800_000_000_000 + index }));
const payloadOf = (events: readonly AgentRunEvent[], type: AgentRunEventType) => events.find((event) => event.eventType === type)!.payload;

describe("the live row of an input that carried the hand-over", () => {
  it("shows the hand-over text on a person's message", () => {
    const events = rowEvents({ message: new AgentInputUserMessage("Carry on.", SenderType.USER, [], { message_id: "m1" }), turnId: "turn-1", prefaces: [handover] });
    expect(payloadOf(events, AgentRunEventType.USER_MESSAGE)).toMatchObject({ content: "Carry on.", preface: HANDOVER_TEXT });
  });

  it("shows it on an input presented as a notice (the continue row, Model Routing's continue row)", () => {
    const message = new AgentInputUserMessage("Continue the task where it was left off.", SenderType.SYSTEM, [],
      { message_id: "n1", ...presentAsNoticeMetadata({ senderId: FAILED_TURN_CONTINUE_SENDER_ID }) });
    const events = rowEvents({ message, turnId: "turn-2", prefaces: [handover] });
    expect(payloadOf(events, AgentRunEventType.SYSTEM_TASK_NOTIFICATION)).toMatchObject({
      sender_id: FAILED_TURN_CONTINUE_SENDER_ID, content: "Continue the task where it was left off.", preface: HANDOVER_TEXT,
    });
  });

  it("shows it on an agent's message", () => {
    const message = new AgentInputUserMessage("Please review.", SenderType.AGENT, [],
      { message_id: "a1", input_origin: "inter_agent_delivery", sender_agent_id: "agent-9" });
    expect(payloadOf(rowEvents({ message, turnId: "turn-3", prefaces: [handover] }), AgentRunEventType.INTER_AGENT_MESSAGE))
      .toMatchObject({ content: "Please review.", preface: HANDOVER_TEXT });
  });

  it("shows nothing on an input whose notice is its own row, or that carried no notice", () => {
    const user = new AgentInputUserMessage("Carry on.");
    expect(payloadOf(rowEvents({ message: user, turnId: "t", prefaces: [skillUpdate] }), AgentRunEventType.USER_MESSAGE)).not.toHaveProperty("preface");
    expect(payloadOf(rowEvents({ message: user, turnId: "t", prefaces: [] }), AgentRunEventType.USER_MESSAGE)).not.toHaveProperty("preface");
  });
});

describe("the stored row of an input that carried the hand-over (external runtimes)", () => {
  const setup = async () => {
    const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "shown-preface-"));
    tempDirs.add(memoryDir);
    const writer = new ExternalRuntimeMemoryWriter({ memoryDir });
    const accumulator = new RuntimeMemoryEventAccumulator({ runId: "run-1", writer, toolTraceLifecycleGroups: writer.readToolTraceLifecycleGroups() });
    const readTraces = () => new AgentMemoryService(new MemoryFileStore(path.dirname(memoryDir), { runRootSubdir: "" }))
      .getRunMemoryView(path.basename(memoryDir), { includeRawTraces: true, includeArchive: false }).rawTraces ?? [];
    return { accumulator, readTraces };
  };
  const record = (accumulator: RuntimeMemoryEventAccumulator, turnId: string, row: AgentRunInputRow) => {
    accumulator.recordRunEvent({ eventType: AgentRunEventType.TURN_STARTED, runId: "run-1", payload: { turn_id: turnId, origin: "input" }, statusHint: null, occurredAt: 1_800_000_000_000 });
    for (const event of rowEvents(row)) accumulator.recordRunEvent(event);
  };

  it.each(["message", "wake"])("keeps the %s and both notices before a second input at the same timestamp", async (kind) => {
    const { accumulator, readTraces } = await setup();
    const at = 1_798_793_833_962;
    vi.useFakeTimers({ toFake: ["Date"], now: at });
    const turnId = "turn-1";
    const message = kind === "message" ? new AgentInputUserMessage("Go on.", SenderType.USER, [], { message_id: "one" })
      : buildRestartNotice({ agentRunId: "run-1", resumedDelegated: [],
        facts: { cause: "restart", version: null, restartedAt: "2027-01-01T07:00:00.000Z", interruptedTurn: false } });
    const tools = { id: "tools", text: "New tools.", presentation: { senderId: TOOL_LIST_UPDATE_NOTICE_SENDER_ID, content: "New tools." } };
    const next = new AgentInputUserMessage("One more.", SenderType.USER, [], { message_id: "two" });
    const live = [
      ...inputRowEvents("run-1", { message, turnId, prefaces: [tools, skillUpdate] }),
      ...inputRowEvents("run-1", { message: next, turnId, prefaces: [] }),
    ];
    accumulator.recordRunEvent({ eventType: AgentRunEventType.TURN_STARTED, runId: "run-1", statusHint: null,
      payload: { turn_id: turnId, origin: "input" }, occurredAt: at });
    for (const event of live) accumulator.recordRunEvent({ ...event, occurredAt: at });
    expect(live.map((e) => e.payload.content)).toEqual([message.content, tools.text, skillUpdate.text, next.content]);
    const traces = readTraces();
    expect(new Set(traces.map((trace) => trace.ts)).size).toBe(1);
    expect(historyEntries("run-1", buildHistoricalReplayEvents(traces))).toEqual(live.map(({ payload }) => expect.objectContaining({
      content: payload.content, messageId: payload.message_id,
      ...(payload.sender_id ? { kind: "system_task_notification", senderId: payload.sender_id } : { role: "user" }),
    })));
  });

  it("keeps the hand-over on the user trace and replays it into the same row", async () => {
    const { accumulator, readTraces } = await setup();
    record(accumulator, "turn-1", { message: new AgentInputUserMessage("Carry on.", SenderType.USER, [], { message_id: "m1" }), turnId: "turn-1", prefaces: [handover] });
    const traces = readTraces();
    expect(traces.map((trace) => [trace.traceType, trace.content, trace.preface])).toEqual([["user", "Carry on.", HANDOVER_TEXT]]);
    expect(historyEntries("run-1", buildHistoricalReplayEvents(traces))).toEqual([
      expect.objectContaining({ kind: "message", role: "user", content: "Carry on.", preface: HANDOVER_TEXT }),
    ]);
  });

  it("preserves opaque switch details and preface on both the live and replayed notice and strict collaboration frame", async () => {
    const { accumulator, readTraces } = await setup();
    const details = { kind: "runtime_switch", from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt" },
      to: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: { reasoning_effort: "high" } },
      chosenBy: "model_router", reason: "Good at review.", resetAt: null };
    const message = new AgentInputUserMessage("Continue.", SenderType.SYSTEM, [], {
      message_id: "switch-1", ...presentAsNoticeMetadata({ senderId: USAGE_LIMIT_NOTICE_SENDER_ID, details }),
    });
    const row = { message, turnId: "turn-1", prefaces: [handover] };
    const live = rowEvents(row)[0]!;
    record(accumulator, row.turnId, row);
    const traces = readTraces();
    expect(traces[0]).toMatchObject({ traceType: "system_task_notification", details, preface: HANDOVER_TEXT });
    const replay = historyRunEvents("run-1", buildHistoricalReplayEvents(traces))
      .find(event => event.eventType === AgentRunEventType.SYSTEM_TASK_NOTIFICATION)!;
    expect(replay.payload).toEqual(live.payload);
    const adapter = new AgentRunPresentationAdapter(() => null);
    for (const event of [live, replay]) {
      const expected = { details, content: "Continue.", preface: HANDOVER_TEXT, message_id: "switch-1" };
      expect(getAgentRunEventMessageMapper().map(event).payload).toMatchObject(expected);
      const result = adapter.adapt(event);
      if (result.kind !== "publish") throw new Error(result.kind);
      const frame = projectAgentPresentationMessage(result.event);
      expect(agentPresentationMessageSchema.parse(frame)).toMatchObject({ payload: expected });
    }
  });

  it("keeps it on the continue notice trace and replays it into the same row", async () => {
    const { accumulator, readTraces } = await setup();
    const message = new AgentInputUserMessage("Continue the task where it was left off.", SenderType.SYSTEM, [],
      { message_id: "n1", ...presentAsNoticeMetadata({ senderId: FAILED_TURN_CONTINUE_SENDER_ID }) });
    record(accumulator, "turn-2", { message, turnId: "turn-2", prefaces: [handover] });
    const traces = readTraces();
    expect(traces.map((trace) => [trace.traceType, trace.senderId, trace.preface])).toEqual([["system_task_notification", FAILED_TURN_CONTINUE_SENDER_ID, HANDOVER_TEXT]]);
    expect(historyEntries("run-1", buildHistoricalReplayEvents(traces))).toEqual([
      expect.objectContaining({ kind: "system_task_notification", senderId: FAILED_TURN_CONTINUE_SENDER_ID, preface: HANDOVER_TEXT }),
    ]);
  });

  it("keeps it on an agent's message trace and replays it into the same row", async () => {
    const { accumulator, readTraces } = await setup();
    const message = new AgentInputUserMessage("Please review.", SenderType.AGENT, [],
      { message_id: "a1", input_origin: "inter_agent_delivery", sender_agent_id: "agent-9" });
    record(accumulator, "turn-3", { message, turnId: "turn-3", prefaces: [handover] });
    expect(historyEntries("run-1", buildHistoricalReplayEvents(readTraces()))).toEqual([
      expect.objectContaining({ kind: "inter_agent_message", senderAgentRunId: "agent-9", preface: HANDOVER_TEXT }),
    ]);
  });

  it("stores no preface for an input that carried none, and reads an old trace without one", async () => {
    const { accumulator, readTraces } = await setup();
    record(accumulator, "turn-4", { message: new AgentInputUserMessage("Plain."), turnId: "turn-4", prefaces: [] });
    const [trace] = readTraces();
    expect(trace).not.toHaveProperty("preface");
    expect(historyEntries("run-1", buildHistoricalReplayEvents([trace!]))[0]).not.toHaveProperty("preface");
  });
});

describe("the preface on the streams", () => {
  it("passes through the agent stream on each of the three rows", () => {
    const mapper = getAgentRunEventMessageMapper();
    const user = new AgentInputUserMessage("Carry on.");
    const asNotice = new AgentInputUserMessage("Continue.", SenderType.SYSTEM, [], presentAsNoticeMetadata({ senderId: FAILED_TURN_CONTINUE_SENDER_ID }));
    const agent = new AgentInputUserMessage("Review.", SenderType.AGENT, [], { input_origin: "inter_agent_delivery", sender_agent_id: "agent-9" });
    for (const message of [user, asNotice, agent]) {
      const [event] = rowEvents({ message, turnId: "t", prefaces: [handover] });
      expect(mapper.map(event!).payload).toMatchObject({ preface: HANDOVER_TEXT });
    }
  });

  it("passes through the collaboration presentation, which the contract accepts and keeps optional", () => {
    const details = { sender: { kind: "system", senderId: "system.failed_turn_continue" }, content: "Continue.", messageId: "n1" };
    const withPreface = projectAgentPresentationMessage({ eventType: "SYSTEM_TASK_NOTIFICATION", details: { ...details, preface: HANDOVER_TEXT },
      statusHint: null, occurredAt: 1795452909697 } as never);
    expect(agentPresentationMessageSchema.parse(withPreface)).toMatchObject({ payload: { preface: HANDOVER_TEXT } });
    const without = projectAgentPresentationMessage({ eventType: "SYSTEM_TASK_NOTIFICATION", details: { ...details, preface: null },
      statusHint: null, occurredAt: 1795452909697 } as never);
    expect(agentPresentationMessageSchema.parse(without).payload).not.toHaveProperty("preface");
  });
});
