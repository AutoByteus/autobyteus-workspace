import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentConfig } from "autobyteus-ts/agent/context/agent-config.js";
import { AgentContext } from "autobyteus-ts/agent/context/agent-context.js";
import { AgentRuntimeState } from "autobyteus-ts/agent/context/agent-runtime-state.js";
import { AgentTurn } from "autobyteus-ts/agent/agent-turn.js";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { MemoryIngestInputProcessor } from "autobyteus-ts/agent/input-processor/memory-ingest-input-processor.js";
import { platformInputPrefaceMetadata } from "autobyteus-ts/agent/message/platform-input-preface-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { BaseLLM } from "autobyteus-ts/llm/base.js";
import { LLMModel } from "autobyteus-ts/llm/models.js";
import { LLMProvider } from "autobyteus-ts/llm/providers.js";
import { LLMConfig } from "autobyteus-ts/llm/utils/llm-config.js";
import type { Message } from "autobyteus-ts/llm/utils/messages.js";
import { ChunkResponse, CompleteResponse } from "autobyteus-ts/llm/utils/response-types.js";
import { MemoryManager } from "autobyteus-ts/memory/memory-manager.js";
import { FileMemoryStore } from "autobyteus-ts/memory/store/file-store.js";
import { AgentMemoryService } from "../../../src/agent-memory/services/agent-memory-service.js";
import { MemoryFileStore } from "../../../src/agent-memory/store/memory-file-store.js";
import { SKILL_UPDATE_NOTICE_SENDER_ID } from "../../../src/agent-execution/domain/system-task-notification-senders.js";
import { buildHistoricalReplayEvents } from "../../../src/run-history/projection/transformers/raw-trace-to-historical-replay-events.js";
import { historyEntries } from "../../helpers/history-entries.js";
import { buildRestartNotice } from "../../../src/restart-resume/restart-notice.js";
import { combinePrefaces } from "../../../src/agent-execution/domain/agent-run-input-preface-dispatch.js";
import { inputRowEvents } from "../../../src/agent-execution/input/agent-run-input-rows.js";
import { buildSkillUpdateNoticeMessage } from "../../../src/skill-update-notices/services/skill-update-notice-builder.js";

// REQ-011 for the native AutoByteus runtime: the notice is its own system notice in the run's
// history (combined with an input, or posted alone to a busy run), and the user's message is
// replayed as the user sent it.

class DummyLLM extends BaseLLM {
  protected async _sendMessagesToLLM(_messages: Message[]): Promise<CompleteResponse> {
    return new CompleteResponse({ content: "ok" });
  }
  protected async *_streamMessagesToLLM(_messages: Message[]): AsyncGenerator<ChunkResponse, void, unknown> {
    yield new ChunkResponse({ content: "ok", is_complete: true });
  }
}

const NOTICE = "[Platform notice — skill updated]\n\nYour skill package `code-review` has been updated (/s/code-review).\n\nChanged files:\n- SKILL.md (changed)";
const tempDirs: string[] = [];
afterEach(async () => {
  vi.useRealTimers();
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

/** One native run writing to a run memory folder, ingesting inputs as its input pipeline does. */
const createNativeRun = async () => {
  const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "native-skill-notice-"));
  tempDirs.push(memoryDir);
  const memoryManager = new MemoryManager({ store: new FileMemoryStore(memoryDir, "run-native", { agentRootSubdir: "" }) });
  const model = new LLMModel({ name: "dummy", value: "dummy", canonicalName: "dummy", provider: LLMProvider.OPENAI });
  const context = new AgentContext("run-native", new AgentConfig("name", "role", "desc", new DummyLLM(model, new LLMConfig())),
    new AgentRuntimeState("run-native"));
  context.state.memoryManager = memoryManager;
  const ingest = async (message: AgentInputUserMessage, turnId: string) => {
    context.state.activeTurn = new AgentTurn(turnId);
    await new MemoryIngestInputProcessor().process(message, context, { agentInputUserMessage: message } as never);
  };
  const conversation = () => {
    const traces = new AgentMemoryService(new MemoryFileStore(path.dirname(memoryDir), { runRootSubdir: "" }))
      .getRunMemoryView(path.basename(memoryDir), {
        includeRawTraces: true, includeArchive: false,
      }).rawTraces ?? [];
    return historyEntries("run-native", buildHistoricalReplayEvents(traces));
  };
  return { ingest, conversation };
};

describe("native AutoByteus skill update notice history", () => {
  // Inputs queued during a tool call are ingested back to back at the next request.
  it.each(["message", "wake"])("keeps notices with their %s when another message joins in the same millisecond", async (kind) => {
    vi.useFakeTimers({ toFake: ["Date"], now: 1_798_793_833_962 });
    const run = await createNativeRun();
    const message = kind === "message" ? new AgentInputUserMessage("Go on.", SenderType.USER, [], { message_id: "one" })
      : buildRestartNotice({ agentRunId: "run-native", resumedDelegated: [],
        facts: { cause: "restart", version: null, restartedAt: "2027-01-01T07:00:00.000Z", interruptedTurn: false } });
    const prefaces = ["tools", "skills"].map((id) => ({ id, text: id, presentation: { senderId: "system." + id, content: id } }));
    const turnId = "turn_0001";
    const next = new AgentInputUserMessage("One more.", SenderType.USER, [], { message_id: "two" });
    await run.ingest(combinePrefaces({ kind: "start_turn", message }, prefaces).message, turnId);
    await run.ingest(next, turnId);

    const live = [
      ...inputRowEvents("run-native", { message, turnId, prefaces }),
      ...inputRowEvents("run-native", { message: next, turnId, prefaces: [] }),
    ];
    expect(live.map((e) => e.payload.content)).toEqual([message.content, "tools", "skills", next.content]);
    expect(run.conversation()).toEqual(live.map(({ payload }) => expect.objectContaining({
      content: payload.content, messageId: payload.message_id,
      ...(payload.sender_id ? { kind: "system_task_notification", senderId: payload.sender_id } : { role: "user" }),
    })));
  });

  // autobyteus-628 D-2 (REQ-002): the notice delivered with the message reads back right after it, as it shows live.
  it("replays a notice combined into the user's input as the message as sent, then the system notice", async () => {
    const run = await createNativeRun();
    const combined = new AgentInputUserMessage(`${NOTICE}\n\nReview PR 12.`, SenderType.USER, null, {
      ...platformInputPrefaceMetadata({ originalContent: "Review PR 12.", notices: [{ content: NOTICE, senderId: SKILL_UPDATE_NOTICE_SENDER_ID, noticeId: "notice-1" }] }),
    });

    await run.ingest(combined, "turn_0001");

    expect(run.conversation()).toEqual([
      expect.objectContaining({ role: "user", content: "Review PR 12." }),
      // autobyteus-526: the stored notice keeps its one id, so the conversation shows it once beside its live copy.
      expect.objectContaining({ kind: "system_task_notification", senderId: SKILL_UPDATE_NOTICE_SENDER_ID, content: NOTICE, messageId: "notice-1" }),
    ]);
  });

  it("replays a notice posted alone to a busy run as one system notice and no user message", async () => {
    const run = await createNativeRun();

    await run.ingest(buildSkillUpdateNoticeMessage(NOTICE, "notice-2"), "turn_0002");

    expect(run.conversation()).toEqual([
      expect.objectContaining({ kind: "system_task_notification", senderId: SKILL_UPDATE_NOTICE_SENDER_ID, content: NOTICE, messageId: "notice-2" }),
    ]);
  });
});
