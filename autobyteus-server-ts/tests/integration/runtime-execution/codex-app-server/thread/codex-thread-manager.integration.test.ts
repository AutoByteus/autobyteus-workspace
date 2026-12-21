import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../src/agent-execution/domain/agent-run-context.js";
import { CodexAgentRunContext } from "../../../../../src/agent-execution/backends/codex/backend/codex-agent-run-context.js";
import { CodexAppServerClient } from "../../../../../src/runtime-management/codex/client/codex-app-server-client.js";
import { CodexAppServerClientManager } from "../../../../../src/runtime-management/codex/client/codex-app-server-client-manager.js";
import { CodexClientThreadRouter } from "../../../../../src/agent-execution/backends/codex/thread/codex-client-thread-router.js";
import { CodexThreadManager } from "../../../../../src/agent-execution/backends/codex/thread/codex-thread-manager.js";
import { CodexApprovalPolicy } from "../../../../../src/agent-execution/backends/codex/thread/codex-thread-config.js";
import { CodexModelCatalog } from "../../../../../src/llm-management/services/codex-model-catalog.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { createTestRunWorkspaceSkills } from "../../../../fixtures/run-workspace-skills-fixtures.js";

const codexBinaryReady = spawnSync("codex", ["--version"], {
  stdio: "ignore",
}).status === 0;
const liveCodexTestsEnabled = process.env.RUN_CODEX_E2E === "1";
const describeCodexThreadManagerIntegration =
  codexBinaryReady && liveCodexTestsEnabled ? describe : describe.skip;

const createWorkspace = async (label: string): Promise<string> =>
  fs.mkdtemp(path.join(os.tmpdir(), `${label}-`));

const createRunContext = (input: {
  runId: string;
  workingDirectory: string;
  model: string;
  reasoningEffort?: string | null;
  threadId?: string | null;
}) =>
  new AgentRunContext({
    runId: input.runId,
    config: new AgentRunConfig({
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      agentDefinitionId: "agent-def-live",
      llmModelIdentifier: input.model,
      autoExecuteTools: false,
      workspaceId: input.workingDirectory,
      llmConfig: null,
    }),
    runtimeContext: new CodexAgentRunContext({ workspaceSkills: createTestRunWorkspaceSkills(),
      codexThreadConfig: {
        provider: null,
        model: input.model,
        workingDirectory: input.workingDirectory,
        reasoningEffort: input.reasoningEffort ?? "medium",
        serviceTier: null,
        approvalPolicy: CodexApprovalPolicy.ON_REQUEST,
        sandbox: "workspace-write",
        baseInstructions: null,
        developerInstructions: null,
        dynamicTools: null,
      },
      threadId: input.threadId ?? null,
    }),
  });

const waitForStartupReady = async (
  waitForReady: Promise<void>,
  timeoutMs = 15_000,
): Promise<void> => {
  let timeoutHandle: NodeJS.Timeout | null = null;
  try {
    await Promise.race([
      waitForReady,
      new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => {
          reject(
            new Error(
              `Codex thread did not reach startup-ready state within ${String(timeoutMs)}ms.`,
            ),
          );
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
    }
  }
};

const waitForIdle = async (
  predicate: () => boolean,
  timeoutMs = 90_000,
  intervalMs = 250,
): Promise<void> => {
  const startedAt = Date.now();
  while (!predicate()) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error(`Timed out waiting for Codex thread to become idle within ${String(timeoutMs)}ms.`);
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
};

// The model comes from the live Codex catalog: CODEX_BACKEND_MODEL, else the live Codex test model (TESTING.md).
const fetchCodexModelIdentifier = async (
  clientManager: CodexAppServerClientManager,
  cwd: string,
): Promise<string> => {
  const modelIdentifier = process.env.CODEX_BACKEND_MODEL?.trim() || "gpt-6.1-terra";
  const models = await new CodexModelCatalog(clientManager).listModels(cwd);
  if (!models.some((model) => model.model_identifier === modelIdentifier)) {
    throw new Error(`Codex model catalog did not return ${modelIdentifier} (set CODEX_BACKEND_MODEL).`);
  }
  return modelIdentifier;
};
/** The caller of a thread creation or restore here never withdraws it. */
const stillAccepting = () => undefined;

describeCodexThreadManagerIntegration("CodexThreadManager integration (live transport)", () => {
  let clientManager: CodexAppServerClientManager | null = null;
  let threadManager: CodexThreadManager | null = null;
  const createdRunIds = new Set<string>();

  afterEach(async () => {
    if (threadManager) {
      for (const runId of createdRunIds) {
        try {
          const thread = threadManager.getThread(runId);
          if (thread) await threadManager.terminateThread(runId, thread);
        } catch {
          // ignore cleanup failures in test teardown
        }
      }
    }
    createdRunIds.clear();
    if (clientManager) {
      await clientManager.close();
      clientManager = null;
    }
    threadManager = null;
  });

  it("creates a real Codex thread, registers it, and reaches startup-ready state", async () => {
    const workspaceRoot = await createWorkspace("codex-thread-manager");
    clientManager = new CodexAppServerClientManager({
      createClient: (cwd) =>
        new CodexAppServerClient({
          command: "codex",
          args: ["app-server"],
          cwd,
          requestTimeoutMs: 45_000,
        }),
    });
    threadManager = new CodexThreadManager(
      clientManager,
      new CodexClientThreadRouter(),
    );
    const modelIdentifier = await fetchCodexModelIdentifier(clientManager, workspaceRoot);

    const runId = "run-thread-manager-create";
    createdRunIds.add(runId);

    const thread = await threadManager.createThread(
      createRunContext({
        runId,
        workingDirectory: workspaceRoot,
        model: modelIdentifier,
      }),
      stillAccepting,
    );

    await waitForStartupReady(thread.startup.waitForReady);

    expect(threadManager.hasThread(runId)).toBe(true);
    expect(threadManager.getThread(runId)).toBe(thread);
    expect(thread.threadId).toBeTruthy();
    expect(thread.startup.status).toBe("ready");
    expect(thread.workingDirectory).toBe(workspaceRoot);
    expect(thread.model).toBe(modelIdentifier);
    expect(thread.reasoningEffort).toBe("medium");
  }, 45_000);

  it("restores an existing remote Codex thread and continues the same thread id", async () => {
    const workspaceRoot = await createWorkspace("codex-thread-manager-restore");
    clientManager = new CodexAppServerClientManager({
      createClient: (cwd) =>
        new CodexAppServerClient({
          command: "codex",
          args: ["app-server"],
          cwd,
          requestTimeoutMs: 45_000,
        }),
    });
    threadManager = new CodexThreadManager(
      clientManager,
      new CodexClientThreadRouter(),
    );
    const modelIdentifier = await fetchCodexModelIdentifier(clientManager, workspaceRoot);

    const runId = "run-thread-manager-restore";
    createdRunIds.add(runId);

    const initialContext = createRunContext({
      runId,
      workingDirectory: workspaceRoot,
      model: modelIdentifier,
    });
    const firstThread = await threadManager.createThread(initialContext, stillAccepting);
    await waitForStartupReady(firstThread.startup.waitForReady);

    await firstThread.startInput(
      new AgentInputUserMessage("Reply with the single word READY."),
    );
    await waitForIdle(() => firstThread.getStatusSnapshotSource().currentStatus === "IDLE" || firstThread.getStatusSnapshotSource().currentStatus === "ERROR");

    const firstThreadId = firstThread.threadId;
    await threadManager.terminateThread(runId, firstThread);

    const restoreContext = createRunContext({
      runId,
      workingDirectory: workspaceRoot,
      model: modelIdentifier,
      threadId: firstThreadId,
    });
    const restoredThread = await threadManager.restoreThread(restoreContext, stillAccepting);
    await waitForStartupReady(restoredThread.startup.waitForReady);

    expect(restoredThread.threadId).toBe(firstThreadId);

    await restoredThread.startInput(
      new AgentInputUserMessage("Reply with the single word RESTORED."),
    );
    await waitForIdle(() => restoredThread.getStatusSnapshotSource().currentStatus === "IDLE" || restoredThread.getStatusSnapshotSource().currentStatus === "ERROR");
    expect(restoredThread.getStatusSnapshotSource().currentStatus).toBe("IDLE");
  }, 120_000);

  it("reuses one live app-server client for two threads on the same workspace", async () => {
    const workspaceRoot = await createWorkspace("codex-thread-manager-shared-client");
    clientManager = new CodexAppServerClientManager({
      createClient: (cwd) =>
        new CodexAppServerClient({
          command: "codex",
          args: ["app-server"],
          cwd,
          requestTimeoutMs: 45_000,
        }),
    });
    threadManager = new CodexThreadManager(
      clientManager,
      new CodexClientThreadRouter(),
    );
    const modelIdentifier = await fetchCodexModelIdentifier(clientManager, workspaceRoot);

    const runA = "run-thread-manager-shared-a";
    const runB = "run-thread-manager-shared-b";
    createdRunIds.add(runA);
    createdRunIds.add(runB);

    const threadA = await threadManager.createThread(
      createRunContext({
        runId: runA,
        workingDirectory: workspaceRoot,
        model: modelIdentifier,
      }),
      stillAccepting,
    );
    await waitForStartupReady(threadA.startup.waitForReady);

    const threadB = await threadManager.createThread(
      createRunContext({
        runId: runB,
        workingDirectory: workspaceRoot,
        model: modelIdentifier,
      }),
      stillAccepting,
    );
    await waitForStartupReady(threadB.startup.waitForReady);

    expect(threadA.client).toBe(threadB.client);
    expect(threadA.threadId).not.toBe(threadB.threadId);

    await threadA.startInput(
      new AgentInputUserMessage("Reply with the single word ALPHA."),
    );
    await waitForIdle(() => threadA.getStatusSnapshotSource().currentStatus === "IDLE" || threadA.getStatusSnapshotSource().currentStatus === "ERROR");

    await threadB.startInput(
      new AgentInputUserMessage("Reply with the single word BRAVO."),
    );
    await waitForIdle(() => threadB.getStatusSnapshotSource().currentStatus === "IDLE" || threadB.getStatusSnapshotSource().currentStatus === "ERROR");

    expect(threadA.getStatusSnapshotSource().currentStatus).toBe("IDLE");
    expect(threadB.getStatusSnapshotSource().currentStatus).toBe("IDLE");
  }, 120_000);
});
