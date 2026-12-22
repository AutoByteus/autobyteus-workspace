import { describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../../src/agent-execution/domain/agent-run-context.js";
import { CodexAgentRunContext } from "../../../../../../src/agent-execution/backends/codex/backend/codex-agent-run-context.js";
import { CodexThreadManager } from "../../../../../../src/agent-execution/backends/codex/thread/codex-thread-manager.js";
import type { CodexThread } from "../../../../../../src/agent-execution/backends/codex/thread/codex-thread.js";
import { CodexApprovalPolicy } from "../../../../../../src/agent-execution/backends/codex/thread/codex-thread-config.js";
import type { CodexClientThreadRouter } from "../../../../../../src/agent-execution/backends/codex/thread/codex-client-thread-router.js";
import { RuntimeKind } from "../../../../../../src/runtime-management/runtime-kind-enum.js";
import type { CodexAppServerClient } from "../../../../../../src/runtime-management/codex/client/codex-app-server-client.js";
import type { CodexAppServerClientManager } from "../../../../../../src/runtime-management/codex/client/codex-app-server-client-manager.js";
import type { SystemInstructionCaptureService } from "../../../../../../src/agent-memory/services/system-instruction-capture-service.js";
import { createTestRunWorkspaceSkills } from "../../../../../fixtures/run-workspace-skills-fixtures.js";

// REQ-005 (autobyteus-43): a run whose Codex app-server process died can be started again without a server restart.

const createRunContext = (runId: string) => new AgentRunContext({
  runId,
  config: new AgentRunConfig({
    runtimeKind: RuntimeKind.CODEX_APP_SERVER, agentDefinitionId: "agent-def", llmModelIdentifier: "",
    autoExecuteTools: false, workspaceId: "/tmp/lost-process", memoryDir: null, llmConfig: null, memberExecutionContext: null,
  }),
  runtimeContext: new CodexAgentRunContext({
    workspaceSkills: createTestRunWorkspaceSkills(),
    codexThreadConfig: {
      provider: null,
      model: null, workingDirectory: "/tmp/lost-process", reasoningEffort: null, serviceTier: null,
      approvalPolicy: CodexApprovalPolicy.ON_REQUEST, sandbox: "workspace-write", baseInstructions: null,
      developerInstructions: null, appServerConfig: null, dynamicTools: [],
    },
    threadId: "thread-1",
  }),
});

/** One app-server generation as the thread sees it: its client, the lease it came from, and its process state. */
const createGeneration = () => {
  const state = { gone: false };
  const client = {
    request: vi.fn(async () => ({ thread: { id: "thread-1" } })),
    get isGone() { return state.gone; },
  } as unknown as CodexAppServerClient;
  const lease = { isShared: () => false, acquire: vi.fn(async () => client), release: vi.fn(async () => undefined) };
  return { state, client, lease };
};

const setup = () => {
  const generations = [createGeneration(), createGeneration()];
  let next = 0;
  const clientManager = { beginAcquire: vi.fn(() => generations[next++]!.lease) } as unknown as CodexAppServerClientManager;
  const closeHandlers: Array<(thread: CodexThread) => void> = [];
  const router = {
    registerThread: vi.fn((registration: { onThreadClientClosed: (thread: CodexThread) => void }) => {
      closeHandlers.push(registration.onThreadClientClosed);
      return () => {};
    }),
  } as unknown as CodexClientThreadRouter;
  const captureService = { capture: vi.fn() } as unknown as SystemInstructionCaptureService;
  const manager = new CodexThreadManager(clientManager, router, captureService);
  /** The router's handling of the app-server closing under the thread (`codex-client-thread-router.ts` handleClose). */
  const closeUnder = (thread: CodexThread) => {
    thread.handleClientClosed(new Error("Codex app server process closed unexpectedly (null)."));
    closeHandlers.at(-1)!(thread);
  };
  return { generations, clientManager, manager, closeUnder };
};

describe("CodexThreadManager after its app-server process died (REQ-005)", () => {
  it("finishes the run's cleanup on the process's exit, although its last input's outcome is unknown, and restarts it", async () => {
    const { generations: [first, second], clientManager, manager, closeUnder } = setup();
    const context = createRunContext("run-lost");
    const thread = await manager.restoreThread(context, () => undefined);
    thread.noteUnknownInputOutcome(); // an input was sent; the dead process never confirmed it

    first!.state.gone = true;
    closeUnder(thread);
    await vi.waitFor(() => expect(first!.lease.release).toHaveBeenCalledOnce());
    expect(manager.hasThread("run-lost")).toBe(false);

    const restored = await manager.restoreThread(createRunContext("run-lost"), () => undefined);
    expect(restored.client).toBe(second!.client);
    expect(clientManager.beginAcquire).toHaveBeenCalledTimes(2);
  });

  it("retries a failed leftover cleanup when the run next starts, once the process is gone", async () => {
    const { generations: [first, second], manager, closeUnder } = setup();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const thread = await manager.restoreThread(createRunContext("run-retry"), () => undefined);
      thread.noteUnknownInputOutcome();

      closeUnder(thread); // the process closed, but its group is not proven gone yet: the cleanup cannot finish
      await vi.waitFor(() => expect(warn).toHaveBeenCalledWith("CODEX_THREAD_RELEASE_FAILED", expect.anything()));
      expect(first!.lease.release).not.toHaveBeenCalled();
      expect(manager.hasThread("run-retry")).toBe(true);

      first!.state.gone = true; // the manager's close of that generation proved it gone
      const restored = await manager.restoreThread(createRunContext("run-retry"), () => undefined);
      expect(first!.lease.release).toHaveBeenCalledOnce();
      expect(restored.client).toBe(second!.client);
    } finally { warn.mockRestore(); }
  });

  it("refuses with the cleanup's cause while the leftover cleanup still fails, and tries again on the next start", async () => {
    const { generations: [first, second], manager, closeUnder } = setup();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const thread = await manager.restoreThread(createRunContext("run-stuck"), () => undefined);
      thread.noteUnknownInputOutcome();
      closeUnder(thread);
      await vi.waitFor(() => expect(warn).toHaveBeenCalledWith("CODEX_THREAD_RELEASE_FAILED", expect.anything()));

      await expect(manager.restoreThread(createRunContext("run-stuck"), () => undefined)).rejects.toThrow(
        "Codex run 'run-stuck' could not finish cleaning up its previous session: "
        + "Codex input outcome lacks canonical owned-turn proof. AutoByteus will try again on the next message.");
      expect(first!.lease.release).not.toHaveBeenCalled();

      first!.state.gone = true;
      expect((await manager.restoreThread(createRunContext("run-stuck"), () => undefined)).client).toBe(second!.client);
      expect(first!.lease.release).toHaveBeenCalledOnce();
    } finally { warn.mockRestore(); }
  });

  it("keeps refusing a run whose preparation is still live", async () => {
    const { manager } = setup();
    await manager.restoreThread(createRunContext("run-live"), () => undefined);
    await expect(manager.restoreThread(createRunContext("run-live"), () => undefined))
      .rejects.toThrow("Codex thread still owns preparation/cleanup.");
  });
});
