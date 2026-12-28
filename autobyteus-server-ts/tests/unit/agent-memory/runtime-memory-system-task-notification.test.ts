import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { RuntimeMemoryEventAccumulator } from "../../../src/agent-memory/services/runtime-memory-event-accumulator.js";
import { ExternalRuntimeMemoryWriter } from "../../../src/agent-memory/store/external-runtime-memory-writer.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import { AgentMemoryService } from "../../../src/agent-memory/services/agent-memory-service.js";
import { MemoryFileStore } from "../../../src/agent-memory/store/memory-file-store.js";
import { buildHistoricalReplayEvents } from "../../../src/run-history/projection/transformers/raw-trace-to-historical-replay-events.js";
import { historyEntries } from "../../helpers/history-entries.js";
import {
  ACCOUNT_CHANGE_NOTICE_SENDER_ID,
  CLAUDE_BACKGROUND_TASK_NOTICE_SENDER_ID,
  FAILED_TURN_CONTINUE_SENDER_ID,
  GROK_PROVIDER_TURN_NOTICE_SENDER_ID,
  SKILL_UPDATE_NOTICE_SENDER_ID,
} from "../../../src/agent-execution/domain/system-task-notification-senders.js";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { buildSkillUpdateNoticeMessage } from "../../../src/skill-update-notices/services/skill-update-notice-builder.js";
import { inputRowEvents, type AgentRunInputRow } from "../../../src/agent-execution/input/agent-run-input-rows.js";

const tempDirs = new Set<string>();
afterEach(async () => {
  await Promise.all([...tempDirs].map((dir) => fs.rm(dir, { recursive: true, force: true })));
  tempDirs.clear();
});

let deliveryTick = 0;
const event = (eventType: AgentRunEventType, payload: Record<string, unknown>): AgentRunEvent => ({
  eventType, runId: "run-1", payload, statusHint: null,
  // Strictly increasing, distinct delivery times, as AgentRun stamps them (autobyteus-628 SR-007): the recorder does not
  // read them, and no test here can pass because two events share a millisecond.
  occurredAt: 1_800_000_000_000 + (deliveryTick += 7),
});

const setup = async () => {
  const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "runtime-memory-notice-"));
  tempDirs.add(memoryDir);
  const writer = new ExternalRuntimeMemoryWriter({ memoryDir });
  const accumulator = new RuntimeMemoryEventAccumulator({
    runId: "run-1", writer, toolTraceLifecycleGroups: writer.readToolTraceLifecycleGroups(),
  });
  const readTraces = () => new AgentMemoryService(new MemoryFileStore(path.dirname(memoryDir), { runRootSubdir: "" }))
    .getRunMemoryView(path.basename(memoryDir), {
      includeRawTraces: true, includeArchive: false, 
    }).rawTraces ?? [];
  return { accumulator, readTraces };
};

describe("system task notification memory trace (REQ-003, ARCH-F-004)", () => {
  // Claude's background-task notice, and Grok's provider-started turn notice (autobyteus-517, REQ-004).
  it.each([
    ["a Claude background-task notice", CLAUDE_BACKGROUND_TASK_NOTICE_SENDER_ID, "Background task completed: Build app (completed)"],
    ["a Grok provider-started turn notice", GROK_PROVIDER_TURN_NOTICE_SENDER_ID,
      "Background task \"f60f2c3b\" completed (exit code: 0).\nUse get_command_or_subagent_output(\"f60f2c3b\") to see the full output."],
    // autobyteus-83: the user's Continue on a failed turn is a row of the run's history ("Continued after an error").
    ["the continue notice of a failed turn", FAILED_TURN_CONTINUE_SENDER_ID, "Continue the task where it was left off."],
    // autobyteus-959: the notice that continues a run after an account change ("Account change").
    ["the account change notice", ACCOUNT_CHANGE_NOTICE_SENDER_ID, "[Platform notice — account change]"],
  ])("records %s for its turn and replays it into the conversation", async (_label, senderId, content) => {
    const { accumulator, readTraces } = await setup();
    accumulator.recordRunEvent(event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-2", origin: "provider" }));
    accumulator.recordRunEvent(event(AgentRunEventType.SYSTEM_TASK_NOTIFICATION, { sender_id: senderId, content, turn_id: "turn-2" }));

    const traces = readTraces();
    expect(traces).toEqual([expect.objectContaining({ traceType: "system_task_notification", turnId: "turn-2", content, senderId })]);
    const replay = buildHistoricalReplayEvents(traces);
    expect(replay).toEqual([expect.objectContaining({ kind: "system_task_notification", senderId, content })]);
    expect(historyEntries("run-1", replay)).toEqual([expect.objectContaining({
      kind: "system_task_notification", role: null, senderId, content,
    })]);
  });

  it("does not record notices from other producers (history behavior unchanged)", async () => {
    const { accumulator, readTraces } = await setup();
    accumulator.recordRunEvent(event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-1", origin: "provider" }));
    accumulator.recordRunEvent(event(AgentRunEventType.SYSTEM_TASK_NOTIFICATION, {
      sender_id: "system.other_producer",
      content: "Another producer finished its work for this run.",
    }));

    expect(readTraces()).toEqual([]);
  });

  it("records a skill update notice combined into an input as one system notice beside the unchanged user message", async () => {
    const { accumulator, readTraces } = await setup();
    const notice = "[Platform notice — skill updated]\n\nYour skill package `code-review` has been updated (/s/code-review).\n\nChanged files:\n- SKILL.md (changed)";
    accumulator.recordRunEvent(event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-3", origin: "input" }));
    // The input's row, then the notice it carried (the combined provider message is never recorded).
    for (const row of rowEvents({ message: new AgentInputUserMessage("Please review PR 12."), turnId: "turn-3",
      preface: { id: "notice-3", text: notice, presentation: { senderId: SKILL_UPDATE_NOTICE_SENDER_ID, content: notice } } })) {
      accumulator.recordRunEvent(row);
    }

    const traces = readTraces();
    expect(traces.map((trace) => [trace.traceType, trace.content, trace.turnId])).toEqual([
      ["user", "Please review PR 12.", "turn-3"],
      ["system_task_notification", notice, "turn-3"],
    ]);
    expect(historyEntries("run-1", buildHistoricalReplayEvents(traces))
      .map((entry) => [entry.kind, entry.content])).toEqual([
      ["message", "Please review PR 12."],
      ["system_task_notification", notice],
    ]);
  });

  it("records a notice-only skill update message once, as a system notice and never as a user message", async () => {
    const { accumulator, readTraces } = await setup();
    const notice = "[Platform notice — skill updated]\n\nYour skill package `deep-research` is no longer available.\n\nDo not rely on a skill that is no longer available.";
    accumulator.recordRunEvent(event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-4", origin: "input" }));
    // A notice-only input: its row events are its notice only.
    for (const row of rowEvents({ message: buildSkillUpdateNoticeMessage(notice, "notice-4"), turnId: "turn-4", preface: null })) {
      accumulator.recordRunEvent(row);
    }

    // autobyteus-526: the recorded notice keeps the published notice's one id.
    expect(readTraces().map((trace) => [trace.traceType, trace.senderId, trace.messageId])).toEqual([
      ["system_task_notification", SKILL_UPDATE_NOTICE_SENDER_ID, "notice-4"],
    ]);
  });
});

/** The input entering its turn: its row events (autobyteus-688 C-3), recorded as the run delivers them. */
const rowEvents = (row: AgentRunInputRow): AgentRunEvent[] => inputRowEvents("run-1", row).map((event) => ({ ...event, occurredAt: Date.now() }));
