import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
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

import { vi } from "vitest";
import { buildRestartNotice } from "../../../src/restart-resume/restart-notice.js";
import { combinePrefaces } from "../../../src/agent-execution/domain/agent-run-input-preface-dispatch.js";
import { inputRowEvents } from "../../../src/agent-execution/input/agent-run-input-rows.js";
const preface = (id: string, recordAsNotice?: boolean) => ({ id, text: `text ${id}`, presentation: { senderId: `system.${id}`, content: `text ${id}` }, recordAsNotice });
const rows = (run: { conversation(): any[] }) => run.conversation().map((entry) => entry.kind === "system_task_notification" ? entry.content : `user:${entry.content}`);
const live = (message: AgentInputUserMessage, prefaces: any[]) => inputRowEvents("r", { message, turnId: "t", prefaces }).map((e) =>
  e.eventType === "SYSTEM_TASK_NOTIFICATION" ? e.payload.content : `user:${e.payload.content}`);
describe("autobyteus-1070 prototype: native history of several notices", () => {
  it("user input: input, then each notice, as live", async () => {
    const run = await createNativeRun();
    const input = new AgentInputUserMessage("Go on.", SenderType.USER, null, {});
    const prefaces = [preface("tools"), preface("skills")];
    await run.ingest(combinePrefaces({ kind: "start_turn", message: input }, prefaces).message, "turn_0001");
    expect(rows(run)).toEqual(["user:Go on.", "text tools", "text skills"]);
    expect(rows(run)).toEqual(live(input, prefaces));
  });
  // One clock reading for all records: the run takes inputs that waited together back to back (ARCH-REV-001 AR-001).
  it("wake, then a user message in the same turn and millisecond: the order stays as live", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: 1_798_793_833_962 });
    const run = await createNativeRun();
    const wake = buildRestartNotice({ agentRunId: "r", resumedDelegated: [], facts: { cause: "restart", version: null, restartedAt: "2027-01-01T07:00:00.000Z", interruptedTurn: false } });
    const prefaces = [preface("tools"), preface("skills")];
    await run.ingest(combinePrefaces({ kind: "start_turn", message: wake }, prefaces).message, "turn_0001");
    await run.ingest(new AgentInputUserMessage("One more.", SenderType.USER, null, {}), "turn_0001");
    expect(rows(run)).toEqual([...live(wake, prefaces), "user:One more."]);
    vi.useRealTimers();
  });
});
