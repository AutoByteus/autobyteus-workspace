import path from "node:path";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../src/agent-execution/domain/agent-run-context.js";
import type { AgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { CodexAgentRunContext } from "../../../../../src/agent-execution/backends/codex/backend/codex-agent-run-context.js";
import { CodexAgentRunBackend } from "../../../../../src/agent-execution/backends/codex/backend/codex-agent-run-backend.js";
import { CodexThreadManager } from "../../../../../src/agent-execution/backends/codex/thread/codex-thread-manager.js";
import { CodexApprovalPolicy } from "../../../../../src/agent-execution/backends/codex/thread/codex-thread-config.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { buildRuntimeAgentToolExposure } from "../../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import type { CodexAppServerClient } from "../../../../../src/runtime-management/codex/client/codex-app-server-client.js";
import type { CodexAppServerClientManager } from "../../../../../src/runtime-management/codex/client/codex-app-server-client-manager.js";
import type { CodexClientThreadRouter } from "../../../../../src/agent-execution/backends/codex/thread/codex-client-thread-router.js";
import type { SystemInstructionCaptureService } from "../../../../../src/agent-memory/services/system-instruction-capture-service.js";
import { createAgentToolMcpRunSessionsStub } from "../../../../helpers/agent-tool-mcp-run-sessions-stub.js";
import { conversationAccountIn, ownRuntimeAccounts } from "../../../../helpers/runtime-account-fixtures.js";
import { ConversationOnAnotherAccountError } from "../../../../../src/agent-execution/errors.js";
import { createTestRunWorkspaceSkills } from "../../../../fixtures/run-workspace-skills-fixtures.js";

// The Codex reopen sequence (design: "Codex reopen sequence"), measured in evidence/probe/drive-codex-reopen.mjs.

/** The tools a run of a definition with these names opens with: the exposure rule adds the platform-given search_memory. */
const runTools = (...definitionToolNames: string[]): string[] => buildRuntimeAgentToolExposure(definitionToolNames).requestedToolNames;

const createRunContext = (
  runId: string, threadId: string | null, toolNames: string[] = ["alpha"], extraAppServerConfig: Record<string, unknown> = {},
  memoryDir: string | null = null,
) => new AgentRunContext({
  runId,
  config: new AgentRunConfig({
    runtimeKind: RuntimeKind.CODEX_APP_SERVER, agentDefinitionId: "def", llmModelIdentifier: "gpt",
    autoExecuteTools: false, workspaceId: null, memoryDir, llmConfig: null,
  }),
  runtimeContext: new CodexAgentRunContext({ workspaceSkills: createTestRunWorkspaceSkills(),
    codexThreadConfig: {
      provider: null,
      model: null, workingDirectory: "/tmp/codex-reopen", reasoningEffort: null, serviceTier: null,
      approvalPolicy: CodexApprovalPolicy.ON_REQUEST, sandbox: "workspace-write", baseInstructions: null,
      developerInstructions: null,
      appServerConfig: { ...extraAppServerConfig, mcp_servers: { autobyteus_agent_tools: { enabled_tools: runTools(...toolNames) } } } as never,
      dynamicTools: [],
    },
    threadId,
  }),
});

const createManager = (respond: (method: string, params: Record<string, unknown>) => unknown, shared = false) => {
  const calls: Array<{ method: string; params: Record<string, unknown> }> = [];
  const client = {
    request: vi.fn(async (method: string, params: Record<string, unknown>) => {
      calls.push({ method, params });
      return respond(method, params);
    }),
  } as unknown as CodexAppServerClient;
  const beginAcquire = vi.fn((_folder: string, account: unknown) => ({ account, isShared: () => shared, acquire: vi.fn(async () => client), release: vi.fn(async () => undefined) }));
  const manager = new CodexThreadManager(
    { beginAcquire } as unknown as CodexAppServerClientManager,
    { registerThread: vi.fn(() => () => {}) } as unknown as CodexClientThreadRouter,
    { capture: vi.fn(() => ({ created: false })) } as unknown as SystemInstructionCaptureService,
  );
  return { manager, calls, beginAcquire };
};

const newConfig = { mcp_servers: { autobyteus_agent_tools: { url: "http://x", enabled_tools: ["alpha", "beta"], startup_timeout_sec: 5 } } };

describe("CodexThreadManager.reopenThread", () => {
  it("unsubscribes and resumes the same thread with the new config when it has a conversation", async () => {
    const { manager, calls } = createManager((method, params) =>
      method === "thread/unsubscribe" ? { status: "unsubscribed" } : { thread: { id: params.threadId ?? "thread-1" } });
    const context = createRunContext("run-restored", "thread-1");
    await manager.restoreThread(context, () => undefined);
    calls.length = 0;

    await manager.reopenThread(context, newConfig);

    expect(calls.map((call) => call.method)).toEqual(["thread/unsubscribe", "thread/resume"]);
    expect(calls[0]!.params).toEqual({ threadId: "thread-1" });
    expect(calls[1]!.params).toMatchObject({ threadId: "thread-1", config: newConfig });
    expect(context.runtimeContext.threadId).toBe("thread-1");
    expect(context.runtimeContext.codexThreadConfig.appServerConfig).toEqual(newConfig);
  });

  it("starts a new thread when it has no conversation yet (no rollout to resume)", async () => {
    let started = 0;
    const { manager, calls } = createManager((method) =>
      method === "thread/unsubscribe" ? { status: "unsubscribed" } : { thread: { id: `thread-new-${++started}` } });
    const context = createRunContext("run-new", null);
    await manager.createThread(context, () => undefined);
    expect(context.runtimeContext.threadId).toBe("thread-new-1");
    expect(context.runtimeContext.hasConversationHistory).toBe(false);
    calls.length = 0;

    await manager.reopenThread(context, newConfig);

    expect(calls.map((call) => call.method)).toEqual(["thread/unsubscribe", "thread/start"]);
    expect(calls[1]!.params).toMatchObject({ config: newConfig });
    expect(context.runtimeContext.threadId).toBe("thread-new-2");
    expect(manager.getThread("run-new")?.threadId).toBe("thread-new-2");
  });

  it("refuses to reopen during a turn or for a run it does not hold", async () => {
    const { manager, calls } = createManager(() => ({ thread: { id: "thread-1" } }));
    const context = createRunContext("run-busy", "thread-1");
    await manager.restoreThread(context, () => undefined);
    calls.length = 0;
    context.runtimeContext.activeTurnId = "turn-1";
    await expect(manager.reopenThread(context, newConfig)).rejects.toThrow("during a turn");
    await expect(manager.reopenThread(createRunContext("run-other", "thread-9"), newConfig)).rejects.toThrow("not open");
    expect(calls).toEqual([]);
  });
});

const createBackend = (input: {
  toolNames?: string[];
  extraAppServerConfig?: Record<string, unknown>;
  /** Whether a requested tool is available now (autobyteus-741: a configured MCP tool registered later). */
  isAvailable?: (toolName: string) => boolean;
} = {}) => {
  const context = createRunContext("run-codex", "thread-1", input.toolNames ?? ["alpha"], input.extraAppServerConfig);
  const isAvailable = input.isAvailable ?? (() => true);
  const runSessions = createAgentToolMcpRunSessionsStub({
    enabledTools: (activation) => activation.runtimeExposure.requestedToolNames.filter(isAvailable), isAvailable,
  });
  runSessions.activateForRun({
    owner: { runId: "run-codex" }, sender: { senderRunId: "run-codex" } as never,
    runtimeExposure: buildRuntimeAgentToolExposure(input.toolNames ?? ["alpha"]),
  });
  let turns = 0;
  const thread = {
    workingDirectory: "/tmp/codex-reopen",
    takePendingSystemInstructionCapture: () => null,
    subscribeAppServerMessages: () => () => undefined,
    billing: { known: null, read: async () => "unknown" as const },
    getPlatformAgentRunId: () => context.runtimeContext.threadId,
    getStatusSnapshotSource: () => ({ currentStatus: "IDLE", activeTurnId: null, isInterrupting: false }),
    startInput: vi.fn(async () => ({ turnId: `turn-${++turns}` })),
    appendInput: vi.fn(async (_message: unknown, turnId: string) => ({ turnId })),
  };
  const threadManager = {
    getThread: () => thread,
    reopenThread: vi.fn(async () => undefined),
  };
  const backend = new CodexAgentRunBackend(context as never, thread as never, threadManager as never, runSessions);
  const events: AgentRunEvent[] = [];
  backend.subscribeToSourceEventBatches((batch) => { events.push(...batch); });
  const definition = (toolNames: string[]) => ({ toolNames }) as never;
  const start = (text = "go") => backend.dispatchUserInput({ kind: "start_turn", message: new AgentInputUserMessage(text) });
  return { backend, context, runSessions, thread, threadManager, events, definition, start };
};

describe("CodexAgentRunBackend tool list changes", () => {
  it("enforces at once on the server, and reopens at the next turn start with the new list", async () => {
    const { backend, runSessions, threadManager, thread, definition, start } = createBackend();

    const applied = await backend.applyDefinitionTools(definition(["alpha", "beta"]));
    expect(applied).toEqual({ kind: "on_next_turn", toolNames: runTools("alpha", "beta") });
    expect(runSessions.replaceForRun).toHaveBeenCalledOnce();
    expect(backend.getToolNames()).toEqual(runTools("alpha"));

    expect(await start()).toMatchObject({ forwarded: true, turnId: "turn-1" });
    expect(threadManager.reopenThread).toHaveBeenCalledOnce();
    expect(threadManager.reopenThread.mock.calls[0]![1]).toMatchObject({
      mcp_servers: { autobyteus_agent_tools: { enabled_tools: runTools("alpha", "beta") } },
    });
    expect(threadManager.reopenThread.mock.invocationCallOrder[0]).toBeLessThan(thread.startInput.mock.invocationCallOrder[0]!);
    expect(backend.getToolNames()).toEqual(runTools("alpha", "beta"));

    await start("again");
    expect(threadManager.reopenThread).toHaveBeenCalledOnce();
  });

  it("keeps the run's integration variables and sandbox network access in the reopened thread's config (DS-002)", async () => {
    const integration = {
      shell_environment_policy: { set: { AUTOBYTEUS_GITHUB_API_URL: "http://127.0.0.1:5555/r/rp_test-dummy/github/api" } },
      sandbox_workspace_write: { network_access: true },
    };
    const { backend, threadManager, definition, start } = createBackend({ extraAppServerConfig: integration });
    await backend.applyDefinitionTools(definition(["alpha", "beta"]));
    await start();
    expect(threadManager.reopenThread.mock.calls[0]![1]).toMatchObject({
      ...integration,
      mcp_servers: { autobyteus_agent_tools: { enabled_tools: runTools("alpha", "beta") } },
    });
  });

  it("sends an append to the current thread unchanged while a reopen is pending", async () => {
    const { backend, threadManager, thread, definition } = createBackend();
    await backend.applyDefinitionTools(definition(["alpha", "beta"]));
    const result = await backend.dispatchUserInput({
      kind: "append_to_active_turn", turnId: "turn-0", message: new AgentInputUserMessage("steer"),
    });
    expect(result).toMatchObject({ forwarded: true, turnId: "turn-0" });
    expect(thread.appendInput).toHaveBeenCalledOnce();
    expect(threadManager.reopenThread).not.toHaveBeenCalled();
  });

  it("fails the turn start with a plain message when the reopen fails: no input sent, no notice, and retried next time", async () => {
    const { backend, threadManager, thread, events, definition, start } = createBackend();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await backend.applyDefinitionTools(definition(["alpha", "beta"]));
    threadManager.reopenThread.mockRejectedValueOnce(new Error("resume refused"));

    const failed = await start();
    expect(failed).toEqual({
      forwarded: false,
      code: "RUNTIME_SESSION_REOPEN_FAILED",
      message: "Couldn't give this run its new tools (resume refused). Send your message again to retry, or stop and resume the run.",
      turnId: null,
    });
    expect(thread.startInput).not.toHaveBeenCalled();
    expect(events).toEqual([]);
    expect(backend.getToolNames()).toEqual(runTools("alpha"));

    expect(await start()).toMatchObject({ forwarded: true });
    expect(threadManager.reopenThread).toHaveBeenCalledTimes(2);
    expect(backend.getToolNames()).toEqual(runTools("alpha", "beta"));
  });

  it("needs no reopen for a change reverted before the next turn start", async () => {
    const { backend, threadManager, definition, start } = createBackend();
    expect((await backend.applyDefinitionTools(definition(["alpha", "beta"]))).kind).toBe("on_next_turn");
    expect(await backend.applyDefinitionTools(definition(["alpha"]))).toEqual({ kind: "unchanged", toolNames: runTools("alpha") });
    expect(await backend.applyDefinitionTools(definition(["alpha"]))).toEqual({ kind: "unchanged", toolNames: runTools("alpha") });
    await start();
    expect(threadManager.reopenThread).not.toHaveBeenCalled();
  });

  it("keeps the reopen pending when the list changes again during a reopen", async () => {
    const { backend, threadManager, definition, start } = createBackend();
    await backend.applyDefinitionTools(definition(["alpha", "beta"]));
    threadManager.reopenThread.mockImplementationOnce(async () => {
      await backend.applyDefinitionTools(definition(["alpha", "beta", "gamma"]));
    });
    await start();
    expect(backend.getToolNames()).toEqual(runTools("alpha", "beta"));
    await start("again");
    expect(threadManager.reopenThread).toHaveBeenCalledTimes(2);
    expect(backend.getToolNames()).toEqual(runTools("alpha", "beta", "gamma"));
  });

  it("re-resolves an unchanged definition against the tools available now and takes them at the next turn start (autobyteus-741 AC-001, AC-007)", async () => {
    const registered = new Set<string>();
    const droplet = "droplet_ssh_health_check";
    const { backend, threadManager, definition, start } = createBackend({
      toolNames: ["alpha", droplet], isAvailable: (name) => name !== droplet || registered.has(name),
    });
    // Resolved in its preparation, before the startup load registered the configured MCP tool.
    expect(backend.getToolNames()).toEqual(runTools("alpha"));

    registered.add(droplet);
    expect(await backend.applyDefinitionTools(definition(["alpha", droplet])))
      .toEqual({ kind: "on_next_turn", toolNames: runTools("alpha", droplet) });
    expect(backend.getToolNames()).toEqual(runTools("alpha"));
    expect(await backend.applyDefinitionTools(definition(["alpha", droplet])))
      .toEqual({ kind: "on_next_turn", toolNames: runTools("alpha", droplet) });

    await start();
    expect(threadManager.reopenThread).toHaveBeenCalledOnce();
    expect((threadManager.reopenThread.mock.calls[0] as unknown[])[1]).toMatchObject({
      mcp_servers: { autobyteus_agent_tools: { enabled_tools: runTools("alpha", droplet) } },
    });
    expect(backend.getToolNames()).toEqual(runTools("alpha", droplet));
    expect(await backend.applyDefinitionTools(definition(["alpha", droplet])))
      .toEqual({ kind: "unchanged", toolNames: runTools("alpha", droplet) });
  });
});

it.each([true, false])("releasing an account unsubscribes its thread only on a shared client (shared=%s)", async shared => {
  const { manager, calls } = createManager(method =>
    method === "thread/unsubscribe" ? { status: "unsubscribed" } : { thread: { id: "thread-1" } }, shared);
  const context = createRunContext("run-restored", "thread-1");
  await manager.restoreThread(context, () => undefined);
  calls.length = 0;
  await manager.releasePreparation(context);
  expect(calls).toEqual(shared ? [{ method: "thread/unsubscribe", params: { threadId: "thread-1" } }] : []);
});

describe("the account of a Codex conversation (autobyteus-498)", () => {
  const KIND = RuntimeKind.CODEX_APP_SERVER;
  const onNode = () => {
    const node = ownRuntimeAccounts();
    onTestFinished(() => node.restore());
    return { ...node, run: path.join(node.root, "run") };
  };
  const contextOf = (run: string, threadId: string | null) => createRunContext("run-codex", threadId, ["alpha"], {}, run);

  it("is held from the moment the app-server is asked for, and recorded once the thread is known", async () => {
    const node = onNode();
    const { manager, beginAcquire } = createManager((method) => {
      if (method === "thread/start") expect(manager.processAccount("run-codex")).toMatchObject({ accountId: "default" });
      return { thread: { id: "thread-1" } };
    });
    await manager.createThread(contextOf(node.run, null), () => undefined);
    expect(beginAcquire).toHaveBeenCalledOnce();
    expect(conversationAccountIn(node.run)).toEqual({ runtimeKind: KIND, conversationId: "thread-1", accountId: "default" });
  });

  it("refuses a thread of another account before any app-server is asked for", async () => {
    const node = onNode();
    const first = createManager(() => ({ thread: { id: "thread-1" } }));
    await first.manager.createThread(contextOf(node.run, null), () => undefined);
    node.accounts.use(KIND, node.add(KIND));
    const second = createManager(() => ({ thread: { id: "thread-1" } }));
    await expect(second.manager.restoreThread(contextOf(node.run, "thread-1"), () => undefined))
      .rejects.toBeInstanceOf(ConversationOnAnotherAccountError);
    expect(second.beginAcquire).not.toHaveBeenCalled();
    expect(second.manager.processAccount("run-codex")).toBeNull();
  });

  it("follows the new thread id of a reopen without a conversation, on the run's own account", async () => {
    const node = onNode();
    let started = 0;
    const { manager } = createManager(() => ({ thread: { id: `thread-${++started}` } }));
    const context = contextOf(node.run, null);
    await manager.createThread(context, () => undefined);
    node.accounts.use(KIND, node.add(KIND));
    await manager.reopenThread(context, newConfig);
    // One answer was thread/unsubscribe's.
    expect(conversationAccountIn(node.run)).toMatchObject({ conversationId: context.runtimeContext.threadId, accountId: "default" });
    expect(context.runtimeContext.threadId).not.toBe("thread-1");
  });
});
