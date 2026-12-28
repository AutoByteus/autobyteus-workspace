import fs from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../../src/agent-execution/backends/antigravity/stream/agy-native-tool-arguments-reader.js", () => ({
  readAgyNativeToolArguments: vi.fn().mockResolvedValue(null),
}));
vi.mock("../../../../src/agent-execution/backends/antigravity/stream/agy-step-output-reader.js", () => ({ readAgyNativeImagePath: vi.fn() }));
vi.mock("../../../../src/agent-execution/backends/antigravity/stream/agy-task-exit-message-reader.js", () => ({
  scanAgyTaskExitMessages: vi.fn(() => ({ settledFiles: [], exits: [], problem: null })),
}));

import { AgentConfig, AgentFactory, BaseLLM, LLMModel, LLMProvider } from "autobyteus-ts";
import type { Message } from "autobyteus-ts/llm/utils/messages.js";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { LLMConfig } from "autobyteus-ts/llm/utils/llm-config.js";
import { ChunkResponse, CompleteResponse } from "autobyteus-ts/llm/utils/response-types.js";
import { AgentRun } from "../../../../src/agent-execution/domain/agent-run.js";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRunBackendInputDispatch } from "../../../../src/agent-execution/input/agent-run-input-contract.js";
import { AutoByteusAgentRunBackend } from "../../../../src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend.js";
import { AgyAgentRunBackend } from "../../../../src/agent-execution/backends/antigravity/backend/agy-agent-run-backend.js";
import type { AgyStreamMessage } from "../../../../src/agent-execution/backends/antigravity/stream/agy-stream-message.js";
import { ClaudeAgentRunBackend } from "../../../../src/agent-execution/backends/claude/backend/claude-agent-run-backend.js";
import { ClaudeAgentRunContext } from "../../../../src/agent-execution/backends/claude/backend/claude-agent-run-context.js";
import { ClaudeSession } from "../../../../src/agent-execution/backends/claude/session/claude-session.js";
import { buildClaudeSessionConfig } from "../../../../src/agent-execution/backends/claude/session/claude-session-config.js";
import { ClaudeSessionToolUseCoordinator } from "../../../../src/agent-execution/backends/claude/session/claude-session-tool-use-coordinator.js";
import { ClaudeProviderSessionLifecycle } from "../../../../src/agent-execution/backends/claude/session/claude-provider-session-lifecycle.js";
import { CodexAgentRunContext } from "../../../../src/agent-execution/backends/codex/backend/codex-agent-run-context.js";
import { CodexAgentRunBackend } from "../../../../src/agent-execution/backends/codex/backend/codex-agent-run-backend.js";
import { CodexThreadManager } from "../../../../src/agent-execution/backends/codex/thread/codex-thread-manager.js";
import { CodexClientThreadRouter } from "../../../../src/agent-execution/backends/codex/thread/codex-client-thread-router.js";
import { CodexAppServerClient } from "../../../../src/runtime-management/codex/client/codex-app-server-client.js";
import { CodexAppServerClientManager } from "../../../../src/runtime-management/codex/client/codex-app-server-client-manager.js";
import { buildRuntimeAgentToolExposure } from "../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { assertAgentTeamAddress } from "../../../../src/agent-collaboration/domain/agent-team-address.js";
import { buildInterAgentDeliveryInputMessage } from "../../../../src/agent-team-execution/services/inter-agent-message-runtime-builders.js";
import { createFakeClaudeSdkClient, flushClaudeSession } from "../../../helpers/fake-claude-streaming-sdk.js";
import {
  activatedAgentToolMcpRunSessionsStub,
  createAgentToolMcpRunSessionsStub,
  stubAgyAgentTools,
  stubAutoByteusRunTools,
} from "../../../helpers/agent-tool-mcp-run-sessions-stub.js";
import { createNoopWorkspaceSkillMaterializer, createTestRunWorkspaceSkills, stubAgyCapsuleSkills } from "../../../fixtures/run-workspace-skills-fixtures.js";
import { noAgyReopen } from "../../../helpers/agy-program-opener-stub.js";

/**
 * autobyteus-688 Part B, Step 1 order gate on each runtime's real backend (design-spec.md C-3 Gate, "Per-runtime walks"):
 * native with a scripted model, Antigravity with its scripted CLI process, Claude through its fake SDK session, Codex
 * through a scripted app-server, its turn start before and after its dispatch result. For a person's message and an
 * agent's message, the run publishes the input's one row right after its turn's start, before the turn's output; an
 * input appended to the running turn (Claude, Codex) publishes its row with that turn's id. Invented content only.
 */

const ROW_TYPES = new Set<string>([AgentRunEventType.USER_MESSAGE, AgentRunEventType.INTER_AGENT_MESSAGE]);
const NOT_THE_TURN = new Set<string>([AgentRunEventType.AGENT_STATUS, AgentRunEventType.AGENT_INPUT_STATE, AgentRunEventType.TOKEN_USAGE_UPDATED]);
const TEAM_TEXT = "The delegated analysis is complete.";

const person = (text: string, id: string) => new AgentInputUserMessage(text, SenderType.USER, null, { message_id: id, dedupe_key: `input:${id}` });
const teammate = (receiverRunId: string) => {
  const identity = (address: string, agentRunId: string) => ({ rootTeamRunId: "team-root", memberAddress: assertAgentTeamAddress(address), agentRunId });
  return buildInterAgentDeliveryInputMessage({
    rootTeamRunId: "team-root", senderIdentity: identity("/Classroom/StudentTwo", "student-two-run"),
    receiverIdentity: identity("/Classroom/StudentOne", receiverRunId), recipientAddress: assertAgentTeamAddress("/Classroom/StudentOne"),
    sender: { participant: { kind: "agent", identity: identity("/Classroom/StudentTwo", "student-two-run"), displayName: "Student Two" } },
    recipient: { participant: { kind: "agent", identity: identity("/Classroom/StudentOne", receiverRunId), displayName: "Student One" } },
    content: TEAM_TEXT, messageType: "agent_message", referenceFiles: [],
  } as never);
};

const watch = (run: AgentRun) => {
  const published: AgentRunEvent[] = [];
  run.subscribeToEvents((value) => { published.push(value); });
  return published;
};
const turnIdOf = (value: AgentRunEvent) => String(value.payload.turn_id ?? value.payload.turnId ?? "");

/**
 * The input's one row (by its content), right after its turn's start and before any output of that turn; or, for an
 * appended input, inside the running turn with that turn's id.
 */
const expectRow = (published: readonly AgentRunEvent[], type: AgentRunEventType, content: string, placement: "turn start" | "appended") => {
  const visible = published.filter((value) => !NOT_THE_TURN.has(value.eventType));
  const rows = visible.filter((value) => value.eventType === type && value.payload.content === content);
  expect(rows, `${type} "${content}" in ${visible.map((value) => value.eventType).join(", ")}`).toHaveLength(1);
  const index = visible.indexOf(rows[0]!);
  const turnId = turnIdOf(rows[0]!);
  const start = visible.findIndex((value) => value.eventType === AgentRunEventType.TURN_STARTED && turnIdOf(value) === turnId);
  expect(start, `TURN_STARTED(${turnId})`).toBeGreaterThanOrEqual(0);
  if (placement === "turn start") expect(index).toBe(start + 1);
  else expect(index).toBeGreaterThan(start);
  const end = visible.findIndex((value) => (value.eventType === AgentRunEventType.TURN_COMPLETED) && turnIdOf(value) === turnId);
  if (end >= 0) expect(index).toBeLessThan(end);
  // The turn's output follows its rows.
  const after = visible.slice(index + 1).find((value) => !ROW_TYPES.has(value.eventType));
  expect(after?.eventType).not.toBe(AgentRunEventType.TURN_STARTED);
  return turnId;
};
const expectOneRowPerInput = (published: readonly AgentRunEvent[], inputs: number) =>
  expect(published.filter((value) => ROW_TYPES.has(value.eventType))).toHaveLength(inputs);

class ScriptedModel extends BaseLLM {
  constructor() {
    super(new LLMModel({ name: "scripted", value: "scripted", provider: LLMProvider.OPENAI, maxContextTokens: 12000, activeContextTokens: 12000 } as never),
      new LLMConfig({ maxTokens: 200 }));
  }
  protected async _sendMessagesToLLM(_messages: Message[]) { return new CompleteResponse({ content: "Done." }); }
  protected async *_streamMessagesToLLM(_messages: Message[]) { yield new ChunkResponse({ content: "Done.", is_complete: true }); }
}

describe("Step 1 order gate on each runtime's real backend (autobyteus-688 C-3)", () => {
  it("native (scripted model): a person's message and a Team agent's message, each its row right after its turn's start", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "order-native-"));
    const config = new AgentConfig("order", "tester", "test", new ScriptedModel());
    config.memoryDir = dir;
    const native = new AgentFactory().createAgent(config);
    native.start();
    try {
      await vi.waitFor(() => expect(native.currentStatus).toBe("idle"), { timeout: 10000 });
      const context = new AgentRunContext({ runId: native.agentId, runtimeContext: native.context, config: new AgentRunConfig({
        agentDefinitionId: "test", llmModelIdentifier: "scripted", autoExecuteTools: false, runtimeKind: RuntimeKind.AUTOBYTEUS }) });
      const backend = new AutoByteusAgentRunBackend(context, native, { isActive: () => native.isRunning,
        removeAgent: async () => { await native.stop(2); return true; }, tools: stubAutoByteusRunTools() });
      const run = new AgentRun({ executionProfileKind: "general", context, backend, providerInputNormalizer: { normalizeForProvider: (dispatch: AgentRunBackendInputDispatch) => dispatch } });
      const published = watch(run);
      await run.postUserMessage(person("Check the build.", "native-1"));
      await vi.waitFor(() => expect(published.filter((value) => value.eventType === AgentRunEventType.TURN_COMPLETED)).toHaveLength(1), { timeout: 10000 });
      await run.postUserMessage(teammate(run.runId));
      await vi.waitFor(() => expect(published.filter((value) => value.eventType === AgentRunEventType.TURN_COMPLETED)).toHaveLength(2), { timeout: 10000 });
      const first = expectRow(published, AgentRunEventType.USER_MESSAGE, "Check the build.", "turn start");
      const second = expectRow(published, AgentRunEventType.INTER_AGENT_MESSAGE, TEAM_TEXT, "turn start");
      expect(second).not.toBe(first);
      expectOneRowPerInput(published, 2);
    } finally {
      if (native.isRunning) await native.stop(2);
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 30000);

  it("Antigravity (its scripted CLI process): a person's message and a Team agent's message", async () => {
    const conversationId = "3d5ce362-1127-4d6b-8259-4a2c04d7d876";
    const listeners: Array<(message: AgyStreamMessage) => void> = [];
    const cli = {
      sent: [] as string[],
      subscribe(listener: (message: AgyStreamMessage) => void) { listeners.push(listener); return () => undefined; },
      onClose() { return () => undefined; },
      async sendUserMessage(content: string) { this.sent.push(content); },
      async stop() { /* no provider process */ },
    };
    const emit = (message: AgyStreamMessage) => listeners.forEach((listener) => listener(message));
    const backend = new AgyAgentRunBackend({ runId: "agy-order-run", config: { runtimeKind: RuntimeKind.ANTIGRAVITY_CLI,
      llmModelIdentifier: "gemini-3.8-flash-low" }, runtimeContext: { conversationId } } as never, cli as never, noAgyReopen,
      { compactionDetection: false }, stubAgyAgentTools("agy-order-run"), stubAgyCapsuleSkills("agy-order-run"), { accountId: "default", signInRevision: 0 });
    const run = new AgentRun({ executionProfileKind: "general", context: backend.getContext() as never, backend,
      providerInputNormalizer: { normalizeForProvider: (dispatch: AgentRunBackendInputDispatch) => dispatch } });
    const published = watch(run);
    const answer = async (n: number) => {
      await vi.waitFor(() => expect(cli.sent).toHaveLength(n));
      emit({ event: "result", result: { conversation_id: conversationId, status: "SUCCESS", response: `Answer ${n}.` } });
      await vi.waitFor(() => expect(published.filter((value) => value.eventType === AgentRunEventType.TURN_COMPLETED)).toHaveLength(n));
    };
    await run.postUserMessage(person("Draw a dog.", "agy-1"));
    await answer(1);
    await run.postUserMessage(teammate(run.runId));
    await answer(2);
    expectRow(published, AgentRunEventType.USER_MESSAGE, "Draw a dog.", "turn start");
    expectRow(published, AgentRunEventType.INTER_AGENT_MESSAGE, TEAM_TEXT, "turn start");
    expectOneRowPerInput(published, 2);
  });

  it("Claude (its fake SDK session): a person's message at its turn's start, a teammate's message appended to the running turn", async () => {
    const providerSessionId = "12345678-1234-4234-8234-123456789abc";
    const sdkClient = createFakeClaudeSdkClient({ providerSessionId });
    const context = new AgentRunContext({ runId: "claude-order-run", config: new AgentRunConfig({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      agentDefinitionId: "student-one", llmModelIdentifier: "claude-sonnet", autoExecuteTools: false, workspaceId: null, llmConfig: null }),
    runtimeContext: new ClaudeAgentRunContext({ workspaceSkills: createTestRunWorkspaceSkills(),
      sessionConfig: buildClaudeSessionConfig({ model: "claude-sonnet", workingDirectory: "/tmp", permissionMode: "default", autoExecuteTools: false }),
      carpenterSystemPrompt: "## Agent Identity\n\n- Name: Student One", runtimeToolExposure: buildRuntimeAgentToolExposure([]),
      sessionId: "claude-session-1", hasCompletedTurn: false, activeTurnId: null }) });
    const session = new ClaudeSession({ runContext: context as never,
      providerSessionLifecycle: ClaudeProviderSessionLifecycle.reserveNew(() => providerSessionId),
      dependencies: { sdkClient: sdkClient as never, toolingCoordinator: new ClaudeSessionToolUseCoordinator(new Map(), new Map(), () => undefined),
        agentToolMcpRunSessions: createAgentToolMcpRunSessionsStub() as never, isRunSessionActive: () => true,
        terminateRunSession: vi.fn(async () => undefined) } });
    const run = new AgentRun({ executionProfileKind: "general", providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch }, context, backend: new ClaudeAgentRunBackend(context as never, session) });
    const published = watch(run);
    await run.postUserMessage(person("Analyse the data.", "claude-1"));
    await vi.waitFor(() => expect(session.activeTurnId).not.toBeNull());
    await flushClaudeSession();
    const fake = sdkClient.current;
    fake.init();
    await flushClaudeSession();
    const held = await run.reserveUserMessage(teammate(run.runId));
    if (!held.reserved) throw new Error(held.message);
    held.reservation.commit().release();
    await vi.waitFor(() => expect(fake.sent).toHaveLength(2));
    await vi.waitFor(() => expect(published.some((value) => value.eventType === AgentRunEventType.INTER_AGENT_MESSAGE)).toBe(true));
    fake.assistantText("done with both");
    fake.result(fake.sent.map((message) => message.uuid));
    await flushClaudeSession();
    await vi.waitFor(() => expect(published.some((value) => value.eventType === AgentRunEventType.TURN_COMPLETED)).toBe(true));
    const turnId = expectRow(published, AgentRunEventType.USER_MESSAGE, "Analyse the data.", "turn start");
    expect(expectRow(published, AgentRunEventType.INTER_AGENT_MESSAGE, TEAM_TEXT, "appended")).toBe(turnId);
    expectOneRowPerInput(published, 2);
  });

  describe("Codex (a scripted app-server through its real client and thread)", () => {
    const fixture = fileURLToPath(new URL("../../../fixtures/codex-turn-order-cli.mjs", import.meta.url));
    const codex = async () => {
      const cwd = await mkdtemp(path.join(os.tmpdir(), "codex-order-"));
      let client!: CodexAppServerClient;
      const clients = new CodexAppServerClientManager({ createClient: () => client = new CodexAppServerClient({
        command: process.execPath, args: [fixture], cwd, env: {}, requestTimeoutMs: 2000 }) });
      const manager = new CodexThreadManager(clients, new CodexClientThreadRouter());
      const context = new AgentRunContext({ runId: "codex-order-run", config: new AgentRunConfig({ runtimeKind: RuntimeKind.CODEX_APP_SERVER,
        agentDefinitionId: "test-reader", llmModelIdentifier: "", autoExecuteTools: false, workspaceId: cwd }),
      runtimeContext: new CodexAgentRunContext({ workspaceSkills: createTestRunWorkspaceSkills({ runId: "codex-order-run",
        materializer: { ...createNoopWorkspaceSkillMaterializer(), cleanupMaterializedWorkspaceSkills: vi.fn(async () => undefined) } }),
      codexThreadConfig: { model: null, workingDirectory: cwd, reasoningEffort: null, serviceTier: null, approvalPolicy: null, sandbox: null,
        baseInstructions: null, developerInstructions: null, dynamicTools: [] } as never }) });
      const thread = await manager.createThread(context, () => undefined);
      const backend = new CodexAgentRunBackend(context, thread, manager, activatedAgentToolMcpRunSessionsStub(context.runId));
      const run = new AgentRun({ executionProfileKind: "general", context, backend, providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch } });
      const notify = (method: string, params: Record<string, unknown>) => client.request("test/notify", { method, params: { threadId: thread.threadId, ...params } });
      const answer = async (turnId: string, text: string) => {
        const id = `${turnId}-m`;
        await notify("item/started", { turnId, item: { id, type: "agentMessage", text: "" } });
        await notify("item/agentMessage/delta", { turnId, itemId: id, delta: text });
        await notify("item/completed", { turnId, item: { id, type: "agentMessage", text } });
        await notify("turn/completed", { turn: { id: turnId, status: "completed", items: [], error: null } });
      };
      return { run, thread, client, answer, close: async () => { await client.close(); await rm(cwd, { recursive: true, force: true }); } };
    };

    for (const startedAfterResult of [false, true]) {
      it(`its turn start ${startedAfterResult ? "after" : "before"} the dispatch result: a person's message, a second one appended, a Team agent's message`, async () => {
        const h = await codex();
        try {
          if (startedAfterResult) await h.client.request("test/startedAfterResult", {});
          const published = watch(h.run);
          await h.run.postUserMessage(person("Check the build.", "codex-1"));
          if (startedAfterResult) {
            // The result is applied before the turn starts: the input waits forwarded, with no row yet.
            await vi.waitFor(() => expect(h.run.getInputStateSnapshot().entries[0]?.state).toBe("forwarded"));
            expect(published.some((value) => value.eventType === AgentRunEventType.TURN_STARTED)).toBe(false);
            expect(published.some((value) => value.eventType === AgentRunEventType.USER_MESSAGE)).toBe(false);
          }
          await vi.waitFor(() => expect(published.some((value) => value.eventType === AgentRunEventType.USER_MESSAGE)).toBe(true));
          const first = h.thread.activeTurnId!;
          // A second message while the turn runs: steered into it (append).
          await h.run.postUserMessage(person("Also run the tests.", "codex-2"));
          await vi.waitFor(() => expect(published.filter((value) => value.eventType === AgentRunEventType.USER_MESSAGE)).toHaveLength(2));
          await h.answer(first, "Build green.");
          await vi.waitFor(() => expect(published.filter((value) => value.eventType === AgentRunEventType.TURN_COMPLETED)).toHaveLength(1));
          await h.run.postUserMessage(teammate(h.run.runId));
          await vi.waitFor(() => expect(published.some((value) => value.eventType === AgentRunEventType.INTER_AGENT_MESSAGE)).toBe(true));
          await h.answer(h.thread.activeTurnId!, "Noted.");
          await vi.waitFor(() => expect(published.filter((value) => value.eventType === AgentRunEventType.TURN_COMPLETED)).toHaveLength(2));
          expect(expectRow(published, AgentRunEventType.USER_MESSAGE, "Check the build.", "turn start")).toBe(first);
          expect(expectRow(published, AgentRunEventType.USER_MESSAGE, "Also run the tests.", "appended")).toBe(first);
          expect(expectRow(published, AgentRunEventType.INTER_AGENT_MESSAGE, TEAM_TEXT, "turn start")).not.toBe(first);
          expectOneRowPerInput(published, 3);
          const calls = await h.client.request<Array<{ method: string }>>("test/requests", {});
          expect(calls.filter((call) => call.method === "turn/steer")).toHaveLength(1);
        } finally { await h.close(); }
      });
    }
  });
});
