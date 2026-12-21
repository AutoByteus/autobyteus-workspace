import fs from "node:fs/promises";
import { readClaudeSessionMessages } from "../../../helpers/claude-session-messages.js";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../src/agent-execution/domain/agent-run-context.js";
import { ClaudeAgentRunContext } from "../../../../src/agent-execution/backends/claude/backend/claude-agent-run-context.js";
import {
  buildClaudeSessionConfig,
  DEFAULT_CLAUDE_PERMISSION_MODE,
} from "../../../../src/agent-execution/backends/claude/session/claude-session-config.js";
import { ClaudeSessionManager } from "../../../../src/agent-execution/backends/claude/session/claude-session-manager.js";
import { ClaudeSessionEventName } from "../../../../src/agent-execution/backends/claude/events/claude-session-event-name.js";
import type { ClaudeSessionEvent } from "../../../../src/agent-execution/backends/claude/claude-runtime-shared.js";
import { ClaudeModelCatalog } from "../../../../src/llm-management/services/claude-model-catalog.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { buildRuntimeAgentToolExposure } from "../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { getWorkspaceManager } from "../../../../src/workspaces/workspace-manager.js";
import { getClaudeSdkClient } from "../../../../src/runtime-management/claude/client/claude-sdk-client.js";
import { createFakeClaudeSdkClient, flushClaudeSession } from "../../../helpers/fake-claude-streaming-sdk.js";
import type { AgentToolMcpRunSessionActivationInput } from "../../../../src/agent-tools/mcp/agent-tool-mcp-session-authority.js";
import { startAgentToolsMcpTestHost } from "../../../helpers/agent-tools-mcp-test-host.js";
import { createTestRunWorkspaceSkills } from "../../../fixtures/run-workspace-skills-fixtures.js";
import { requireLiveClaudeKey, startLiveClaudeHome, type LiveClaudeHome } from "../../../helpers/live-claude-home.js";

const claudeBinaryReady = spawnSync("claude", ["--version"], {
  stdio: "ignore",
}).status === 0;
// Live: RUN_CLAUDE_E2E=1; each test needs the vault's `provider.anthropic.api-key` (the test vault, AUTOBYTEUS_TEST_VAULT)
// and is skipped with TESTING.md's reason without it (`requireLiveClaudeKey`, autobyteus-685 E-5). The CLI runs on a
// throwaway HOME and CLAUDE_CONFIG_DIR with a provider relay, never on the user's ~/.claude (TESTING.md, autobyteus-685 B-2).
const liveClaudeTestsEnabled = process.env.RUN_CLAUDE_E2E === "1";
let claudeHome: LiveClaudeHome | null = null;

// Every run has an Agent Tools MCP session, so a live Claude run needs a live endpoint.
let agentToolsTestHost: Awaited<ReturnType<typeof startAgentToolsMcpTestHost>> | null = null;
const requireAgentToolsTestHost = () => {
  if (!agentToolsTestHost) throw new Error("The Agent Tools MCP test host is not started.");
  return agentToolsTestHost;
};
beforeAll(async () => {
  if (!liveClaudeTestsEnabled) return;
  claudeHome = await startLiveClaudeHome("claude-session-manager-live");
  agentToolsTestHost = await startAgentToolsMcpTestHost();
});
afterAll(async () => {
  await agentToolsTestHost?.close();
  agentToolsTestHost = null;
  await claudeHome?.stop();
  claudeHome = null;
});
const describeClaudeSessionIntegration =
  claudeBinaryReady && liveClaudeTestsEnabled ? describe : describe.skip;

const FLOW_TEST_TIMEOUT_MS = Number(process.env.CLAUDE_FLOW_TEST_TIMEOUT_MS || 180_000);
const APPROVAL_STEP_TIMEOUT_MS = Number(
  process.env.CLAUDE_APPROVAL_STEP_TIMEOUT_MS || 30_000,
);

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The manager reports each session to its preparation owner; these tests close sessions through the manager. */
const ownTestSession = (): void => undefined;

const waitFor = async (
  predicate: () => Promise<boolean> | boolean,
  timeoutMs = FLOW_TEST_TIMEOUT_MS,
  intervalMs = 250,
): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) {
      return;
    }
    await delay(intervalMs);
  }
  throw new Error(`Condition not met within ${String(timeoutMs)}ms.`);
};

const createWorkspace = async (label: string): Promise<string> =>
  fs.mkdtemp(path.join(os.tmpdir(), `${label}-`));

const fetchClaudeModelIdentifier = async (): Promise<string> => {
  const models = await new ClaudeModelCatalog().listModels();
  if (models.length === 0) {
    throw new Error("No Claude runtime model was returned by ClaudeModelCatalog.");
  }
  const haiku = models.find((model) => model.model_identifier === "haiku");
  if (!haiku) {
    throw new Error("Claude model catalog did not include the expected 'haiku' model.");
  }
  return haiku.model_identifier;
};

const asObject = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const createRunContext = (input: {
  runId: string;
  modelIdentifier: string;
  workspaceRoot: string;
  autoExecuteTools: boolean;
  toolNames?: string[];
}) =>
  new AgentRunContext({
    runId: input.runId,
    config: new AgentRunConfig({
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      agentDefinitionId: "claude-session-integration-agent",
      llmModelIdentifier: input.modelIdentifier,
      autoExecuteTools: input.autoExecuteTools,
      workspaceId: null,
    }),
    runtimeContext: new ClaudeAgentRunContext({ workspaceSkills: createTestRunWorkspaceSkills(),
      sessionConfig: buildClaudeSessionConfig({
        model: input.modelIdentifier,
        workingDirectory: input.workspaceRoot,
        permissionMode: DEFAULT_CLAUDE_PERMISSION_MODE,
        autoExecuteTools: input.autoExecuteTools,
      }),
      carpenterSystemPrompt: [
        "## Agent Identity",
        "",
        "- Name: Claude session integration agent",
        "",
        "## Working Environment",
        "",
        `- Agent workspace: \`${input.workspaceRoot}\``,
      ].join("\n"),
      runtimeToolExposure: buildRuntimeAgentToolExposure(input.toolNames ?? []),
    }),
  });

const collectText = (value: unknown): string => {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((row) => collectText(row)).join("\n");
  }
  const payload = asObject(value);
  if (!payload) {
    return "";
  }
  return Object.values(payload)
    .map((row) => collectText(row))
    .join("\n");
};

const buildExactWriteToolPrompt = (input: {
  targetFilePath: string;
  targetLines: readonly [string, string];
}): string =>
  [
    "You must call the Write tool exactly once in this turn.",
    "Do not use Bash.",
    "Do not use bash.",
    "Do not ask follow-up questions.",
    `Create file at path: ${input.targetFilePath}`,
    "Write exact content with exactly these two lines and nothing else:",
    input.targetLines[0],
    input.targetLines[1],
    "After the file is created, reply with DONE.",
  ].join("\n");

const normalizeWrittenText = (value: string): string => value.replace(/\r?\n$/u, "");

const createExplicitSessionManager = (): ClaudeSessionManager =>
  new ClaudeSessionManager(
    requireAgentToolsTestHost().runSessions,
    getWorkspaceManager(),
    getClaudeSdkClient(),
    null,
    claudeHome!.providerRelayAccess,
  );

const startTurn = async (
  session: Awaited<ReturnType<ClaudeSessionManager["createRunSession"]>>,
  message: AgentInputUserMessage,
): Promise<void> => {
  const result = await session.submitInput(message, { kind: "start_turn" });
  if (!result.accepted) throw new Error(`Claude input rejected: ${result.code}`);
};

const waitForTurnSettlement = async (events: ClaudeSessionEvent[]): Promise<void> =>
  waitFor(() =>
    events.some(
      (event) =>
        event.method === ClaudeSessionEventName.TURN_COMPLETED ||
        event.method === ClaudeSessionEventName.ERROR,
    ),
  );

const bootstrapClaudeSession = async (
  session: Awaited<ReturnType<ClaudeSessionManager["createRunSession"]>>,
  events: ClaudeSessionEvent[],
): Promise<void> => {
  const bootstrapToken = `bootstrap-${randomUUID()}`;
  await startTurn(session, 
    new AgentInputUserMessage(`Reply with exactly '${bootstrapToken}'. Include nothing else.`),
  );
  await waitForTurnSettlement(events);
  events.length = 0;
};

describe("ClaudeSessionManager explicit Agent Tools activator", () => {
  it("materializes an activated headerless provider-neutral descriptor into the Claude streaming session config", async () => {
    const sdkClient = createFakeClaudeSdkClient({});
    const activator = {
      activateForRun: vi.fn((input: AgentToolMcpRunSessionActivationInput) => ({
        kind: "active" as const,
        sessionId: "claude-manager-integration" as never,
        owner: input.owner,
        descriptor: {
          name: "autobyteus_agent_tools",
          transport: "streamable_http" as const,
          serverUrl: "http://127.0.0.1:3000/mcp/agent-tools/claude-manager-integration",
          enabledTools: ["send_message_to"],
        },
      })),
      deactivateForRun: vi.fn(),
    };
    const manager = new ClaudeSessionManager(
      activator,
      getWorkspaceManager(),
      sdkClient as never,
    );
    const runId = `claude-manager-activator-${randomUUID()}`;
    const session = await manager.createRunSession(createRunContext({
      runId,
      modelIdentifier: "haiku",
      workspaceRoot: "/tmp",
      autoExecuteTools: false,
      toolNames: ["send_message_to"],
    }), ownTestSession);
    const events: ClaudeSessionEvent[] = [];
    session.subscribeRuntimeEvents((event) => events.push(event));

    await startTurn(session, new AgentInputUserMessage("exercise explicit activator"));
    await flushClaudeSession();
    sdkClient.current.completeTurn("done");
    await waitForTurnSettlement(events);

    expect(activator.activateForRun).toHaveBeenCalledTimes(1);
    expect(sdkClient.acquireStreamingSession).toHaveBeenCalledWith(expect.objectContaining({
      mcpServers: {
        autobyteus_agent_tools: {
          type: "http",
          url: "http://127.0.0.1:3000/mcp/agent-tools/claude-manager-integration",
          alwaysLoad: true,
          // autobyteus-587 RF-6 / DEC-008 (b): a tool call may wait for a file transfer, up to an hour.
          timeout: 3_600_000,
        },
      },
    }));
    await manager.terminateRun(runId);
  });
});

describeClaudeSessionIntegration("ClaudeSessionManager integration (live Claude SDK)", () => {
  beforeEach(requireLiveClaudeKey);
  let sessionManager: ClaudeSessionManager | null = null;
  const createdRunIds = new Set<string>();
  const createdWorkspaces = new Set<string>();

  afterEach(async () => {
    if (sessionManager) {
      for (const runId of createdRunIds) {
        try {
          await sessionManager.terminateRun(runId);
        } catch {
          // best-effort live cleanup
        }
      }
    }
    createdRunIds.clear();
    sessionManager = null;

    await Promise.all(
      Array.from(createdWorkspaces).map((workspaceRoot) =>
        fs.rm(workspaceRoot, { recursive: true, force: true }).catch(() => undefined),
      ),
    );
    createdWorkspaces.clear();
  });

  it(
    "creates a run session, adopts the SDK session id, and serves conversation from the session boundary",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-session-create");
      createdWorkspaces.add(workspaceRoot);
      sessionManager = createExplicitSessionManager();

      const runId = `run-claude-session-${randomUUID()}`;
      createdRunIds.add(runId);
      const session = await sessionManager.createRunSession(
        createRunContext({
          runId,
          modelIdentifier,
          workspaceRoot,
          autoExecuteTools: true,
        }),
        ownTestSession,
      );

      const events: ClaudeSessionEvent[] = [];
      const unsubscribe = session.subscribeRuntimeEvents((event) => {
        events.push(event);
      });

      const userToken = `user-${randomUUID()}`;
      const assistantToken = `assistant-${randomUUID()}`;
      await startTurn(session, 
        new AgentInputUserMessage(
          `Reply with exactly '${assistantToken}'. Include nothing else. User token: ${userToken}`,
        ),
      );

      await waitFor(() =>
        events.some(
          (event) =>
            event.method === ClaudeSessionEventName.TURN_COMPLETED ||
            event.method === ClaudeSessionEventName.ERROR,
        ),
      );

      const resolvedSessionId = session.sessionId;
      expect(resolvedSessionId).toBeTruthy();
      expect(resolvedSessionId).not.toBe(runId);
      expect(session.runContext.runtimeContext.hasCompletedTurn).toBe(true);

      const messages = await readClaudeSessionMessages(resolvedSessionId!);
      const renderedConversation = collectText(messages);
      expect(renderedConversation).toContain(userToken);
      expect(renderedConversation).toContain(assistantToken);

      unsubscribe();
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "restores a run session against the same Claude session id and continues the conversation",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-session-restore");
      createdWorkspaces.add(workspaceRoot);
      sessionManager = createExplicitSessionManager();

      const runId = `run-claude-restore-${randomUUID()}`;
      createdRunIds.add(runId);
      const original = await sessionManager.createRunSession(
        createRunContext({
          runId,
          modelIdentifier,
          workspaceRoot,
          autoExecuteTools: true,
        }),
        ownTestSession,
      );

      const firstPromptToken = `first-${randomUUID()}`;
      const firstReplyToken = `reply-${randomUUID()}`;
      const firstEvents: ClaudeSessionEvent[] = [];
      const unsubscribeOriginal = original.subscribeRuntimeEvents((event) => {
        firstEvents.push(event);
      });

      await startTurn(original, 
        new AgentInputUserMessage(
          `Reply with exactly '${firstReplyToken}'. Include nothing else. Prompt token: ${firstPromptToken}`,
        ),
      );
      await waitFor(() =>
        firstEvents.some(
          (event) =>
            event.method === ClaudeSessionEventName.TURN_COMPLETED ||
            event.method === ClaudeSessionEventName.ERROR,
        ),
      );
      unsubscribeOriginal();

      const sessionId = original.sessionId;
      expect(sessionId).toBeTruthy();

      const restored = await sessionManager.restoreRunSession(
        createRunContext({
          runId,
          modelIdentifier,
          workspaceRoot,
          autoExecuteTools: true,
        }),
        sessionId!,
        ownTestSession,
      );

      const secondPromptToken = `second-${randomUUID()}`;
      const secondReplyToken = `reply-${randomUUID()}`;
      const secondEvents: ClaudeSessionEvent[] = [];
      const unsubscribeRestored = restored.subscribeRuntimeEvents((event) => {
        secondEvents.push(event);
      });

      await startTurn(restored, 
        new AgentInputUserMessage(
          `Reply with exactly '${secondReplyToken}'. Include nothing else. Prompt token: ${secondPromptToken}`,
        ),
      );
      await waitFor(() =>
        secondEvents.some(
          (event) =>
            event.method === ClaudeSessionEventName.TURN_COMPLETED ||
            event.method === ClaudeSessionEventName.ERROR,
        ),
      );

      expect(restored.sessionId).toBe(sessionId);
      expect(restored.runContext.runtimeContext.hasCompletedTurn).toBe(true);

      const messages = await readClaudeSessionMessages(sessionId!);
      const renderedConversation = collectText(messages);
      expect(renderedConversation).toContain(firstPromptToken);
      expect(renderedConversation).toContain(firstReplyToken);
      expect(renderedConversation).toContain(secondPromptToken);
      expect(renderedConversation).toContain(secondReplyToken);

      unsubscribeRestored();
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "requests tool approval and completes the tool-backed turn after approval",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-session-approval");
      createdWorkspaces.add(workspaceRoot);
      sessionManager = createExplicitSessionManager();
      const attemptTraces: Array<{
        attempt: number;
        eventMethods: string[];
        approvedInvocationId: string | null;
        failureReason?: string;
      }> = [];

      let resolved = false;
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        const runId = `run-claude-approval-${attempt}-${randomUUID()}`;
        createdRunIds.add(runId);
        const session = await sessionManager.createRunSession(
          createRunContext({
            runId,
            modelIdentifier,
            workspaceRoot,
            autoExecuteTools: false,
          }),
          ownTestSession,
        );

        const targetFileName = `test-${attempt}.txt`;
        const targetFilePath = path.join(workspaceRoot, targetFileName);
        const targetLines = [`first-${randomUUID()}`, `second-${randomUUID()}`];
        const events: ClaudeSessionEvent[] = [];
        let approvedInvocationId: string | null = null;
        const unsubscribe = session.subscribeRuntimeEvents((event) => {
          events.push(event);
        });

        try {
          const bootstrapToken = `bootstrap-${randomUUID()}`;
          await startTurn(session, 
            new AgentInputUserMessage(
              `Reply with exactly '${bootstrapToken}'. Include nothing else.`,
            ),
          );

          await waitFor(() =>
            events.some(
              (event) =>
                event.method === ClaudeSessionEventName.TURN_COMPLETED ||
                event.method === ClaudeSessionEventName.ERROR,
            ),
          );
          events.length = 0;

          await startTurn(session, 
            new AgentInputUserMessage(
              [
                "You must call the Write tool exactly once in this turn.",
                "Do not use Bash.",
                "Do not use bash.",
                "Do not ask follow-up questions.",
                `Create file at path: ${targetFilePath}`,
                "Write exact content with exactly these two lines and nothing else:",
                targetLines[0]!,
                targetLines[1]!,
                "After the file is created, reply with DONE.",
              ].join("\n"),
            ),
          );

          await waitFor(() =>
            events.some(
              (event) =>
                event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_REQUEST_APPROVAL ||
                event.method === ClaudeSessionEventName.ERROR,
            ),
            APPROVAL_STEP_TIMEOUT_MS,
          );

          const approvalEvent = events.find(
            (event) => event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_REQUEST_APPROVAL,
          );
          approvedInvocationId =
            typeof approvalEvent?.params?.invocation_id === "string"
              ? approvalEvent.params.invocation_id
              : null;
          if (!approvedInvocationId) {
            attemptTraces.push({
              attempt,
              eventMethods: events.map((event) => event.method),
              approvedInvocationId: null,
              failureReason: "approval_invocation_missing",
            });
            continue;
          }

          await session.approveTool(
            approvedInvocationId,
            true,
            "approved by integration test",
          );

          await waitFor(
            () =>
              events.some(
                (event) => event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_APPROVED,
              ) &&
              events.some(
                (event) => event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_COMPLETED,
              ) &&
              events.some((event) => event.method === ClaudeSessionEventName.TURN_COMPLETED),
            APPROVAL_STEP_TIMEOUT_MS,
          );

          if (!fsSync.existsSync(targetFilePath)) {
            attemptTraces.push({
              attempt,
              eventMethods: events.map((event) => event.method),
              approvedInvocationId,
              failureReason: "target_file_missing_after_approved_completion",
            });
            continue;
          }

          expect(normalizeWrittenText(await fs.readFile(targetFilePath, "utf8"))).toBe(
            targetLines.join("\n"),
          );
          resolved = true;
          break;
        } catch (error) {
          attemptTraces.push({
            attempt,
            eventMethods: events.map((event) => event.method),
            approvedInvocationId,
            failureReason: String(error),
          });
        } finally {
          unsubscribe();
        }
      }

      expect(resolved, JSON.stringify(attemptTraces)).toBe(true);
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "requests tool approval and denies the tool-backed turn without creating the target file",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-session-deny");
      createdWorkspaces.add(workspaceRoot);
      sessionManager = createExplicitSessionManager();
      const attemptTraces: Array<{
        attempt: number;
        eventMethods: string[];
        deniedInvocationId: string | null;
        failureReason?: string;
      }> = [];

      let resolved = false;
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        const runId = `run-claude-deny-${attempt}-${randomUUID()}`;
        createdRunIds.add(runId);
        const session = await sessionManager.createRunSession(
          createRunContext({
            runId,
            modelIdentifier,
            workspaceRoot,
            autoExecuteTools: false,
          }),
          ownTestSession,
        );

        const targetFileName = `deny-${attempt}.txt`;
        const targetFilePath = path.join(workspaceRoot, targetFileName);
        const targetLines = [`first-${randomUUID()}`, `second-${randomUUID()}`];
        const events: ClaudeSessionEvent[] = [];
        let deniedInvocationId: string | null = null;
        const unsubscribe = session.subscribeRuntimeEvents((event) => {
          events.push(event);
        });

        try {
          const bootstrapToken = `bootstrap-${randomUUID()}`;
          await startTurn(session, 
            new AgentInputUserMessage(
              `Reply with exactly '${bootstrapToken}'. Include nothing else.`,
            ),
          );

          await waitFor(() =>
            events.some(
              (event) =>
                event.method === ClaudeSessionEventName.TURN_COMPLETED ||
                event.method === ClaudeSessionEventName.ERROR,
            ),
          );
          events.length = 0;

          await startTurn(session, 
            new AgentInputUserMessage(
              [
                "You must call the Write tool exactly once in this turn.",
                "Do not use Bash.",
                "Do not use bash.",
                "Do not ask follow-up questions.",
                `Create file at path: ${targetFilePath}`,
                "Write exact content with exactly these two lines and nothing else:",
                targetLines[0]!,
                targetLines[1]!,
                "After the file is created, reply with DONE.",
              ].join("\n"),
            ),
          );

          await waitFor(
            () =>
              events.some(
                (event) =>
                  event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_REQUEST_APPROVAL ||
                  event.method === ClaudeSessionEventName.ERROR,
              ),
            APPROVAL_STEP_TIMEOUT_MS,
          );

          const approvalEvent = events.find(
            (event) => event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_REQUEST_APPROVAL,
          );
          deniedInvocationId =
            typeof approvalEvent?.params?.invocation_id === "string"
              ? approvalEvent.params.invocation_id
              : null;
          if (!deniedInvocationId) {
            attemptTraces.push({
              attempt,
              eventMethods: events.map((event) => event.method),
              deniedInvocationId: null,
              failureReason: "approval_invocation_missing",
            });
            continue;
          }

          await session.approveTool(
            deniedInvocationId,
            false,
            "denied by integration test",
          );

          await waitFor(
            () =>
              events.some(
                (event) => event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_DENIED,
              ),
            APPROVAL_STEP_TIMEOUT_MS,
          );

          await delay(1_000);

          expect(events.some(
            (event) => event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_DENIED,
          )).toBe(true);
          expect(fsSync.existsSync(targetFilePath)).toBe(false);
          resolved = true;
          break;
        } catch (error) {
          attemptTraces.push({
            attempt,
            eventMethods: events.map((event) => event.method),
            deniedInvocationId,
            failureReason: String(error),
          });
        } finally {
          unsubscribe();
        }
      }

      expect(resolved, JSON.stringify(attemptTraces)).toBe(true);
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "auto-executes a tool-backed turn without emitting approval requests",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-session-autoexec");
      createdWorkspaces.add(workspaceRoot);
      sessionManager = createExplicitSessionManager();
      const attemptTraces: Array<{
        attempt: number;
        eventMethods: string[];
        failureReason?: string;
      }> = [];

      let resolved = false;
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        const runId = `run-claude-autoexec-${attempt}-${randomUUID()}`;
        createdRunIds.add(runId);
        const session = await sessionManager.createRunSession(
          createRunContext({
            runId,
            modelIdentifier,
            workspaceRoot,
            autoExecuteTools: true,
          }),
          ownTestSession,
        );

        const targetFileName = `autoexec-${attempt}.txt`;
        const targetFilePath = path.join(workspaceRoot, targetFileName);
        const targetLines = [`first-${randomUUID()}`, `second-${randomUUID()}`];
        const events: ClaudeSessionEvent[] = [];
        const unsubscribe = session.subscribeRuntimeEvents((event) => {
          events.push(event);
        });

        try {
          const bootstrapToken = `bootstrap-${randomUUID()}`;
          await startTurn(session, 
            new AgentInputUserMessage(
              `Reply with exactly '${bootstrapToken}'. Include nothing else.`,
            ),
          );

          await waitFor(() =>
            events.some(
              (event) =>
                event.method === ClaudeSessionEventName.TURN_COMPLETED ||
                event.method === ClaudeSessionEventName.ERROR,
            ),
          );
          events.length = 0;

          await startTurn(session, 
            new AgentInputUserMessage(
              [
                "You must call the Write tool exactly once in this turn.",
                "Do not use Bash.",
                "Do not use bash.",
                "Do not ask follow-up questions.",
                `Create file at path: ${targetFilePath}`,
                "Write exact content with exactly these two lines and nothing else:",
                targetLines[0]!,
                targetLines[1]!,
                "After the file is created, reply with DONE.",
              ].join("\n"),
            ),
          );

          await waitFor(
            () =>
              events.some(
                (event) =>
                  event.method === ClaudeSessionEventName.TURN_COMPLETED ||
                  event.method === ClaudeSessionEventName.ERROR,
              ),
            APPROVAL_STEP_TIMEOUT_MS,
          );

          if (!fsSync.existsSync(targetFilePath)) {
            attemptTraces.push({
              attempt,
              eventMethods: events.map((event) => event.method),
              failureReason: "target_file_missing_after_turn_completed",
            });
            continue;
          }

          expect(events.some(
            (event) =>
              event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_REQUEST_APPROVAL,
          )).toBe(false);
          expect(normalizeWrittenText(await fs.readFile(targetFilePath, "utf8"))).toBe(
            targetLines.join("\n"),
          );
          resolved = true;
          break;
        } catch (error) {
          attemptTraces.push({
            attempt,
            eventMethods: events.map((event) => event.method),
            failureReason: String(error),
          });
        } finally {
          unsubscribe();
        }
      }

      expect(resolved, JSON.stringify(attemptTraces)).toBe(true);
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "interrupts a tool-backed turn while approval is pending and leaves the target file untouched",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-session-interrupt");
      createdWorkspaces.add(workspaceRoot);
      sessionManager = createExplicitSessionManager();
      const attemptTraces: Array<{
        attempt: number;
        eventMethods: string[];
        failureReason?: string;
      }> = [];

      let resolved = false;
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        const runId = `run-claude-interrupt-${attempt}-${randomUUID()}`;
        createdRunIds.add(runId);
        const session = await sessionManager.createRunSession(
          createRunContext({
            runId,
            modelIdentifier,
            workspaceRoot,
            autoExecuteTools: false,
          }),
          ownTestSession,
        );

        const targetFilePath = path.join(workspaceRoot, `interrupt-${attempt}.txt`);
        const targetLines: [string, string] = [`first-${randomUUID()}`, `second-${randomUUID()}`];
        const events: ClaudeSessionEvent[] = [];
        const unsubscribe = session.subscribeRuntimeEvents((event) => {
          events.push(event);
        });

        try {
          await bootstrapClaudeSession(session, events);

          await startTurn(session, 
            new AgentInputUserMessage(
              buildExactWriteToolPrompt({
                targetFilePath,
                targetLines,
              }),
            ),
          );

          await waitFor(
            () =>
              events.some(
                (event) =>
                  event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_REQUEST_APPROVAL,
              ),
            APPROVAL_STEP_TIMEOUT_MS,
          );

          await session.interrupt(session.activeTurnId!);

          await waitFor(
            () =>
              events.some(
                (event) => event.method === ClaudeSessionEventName.TURN_INTERRUPTED,
              ) &&
              events.some(
                (event) => event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_DENIED,
              ),
            APPROVAL_STEP_TIMEOUT_MS,
          );

          await delay(1_000);

          expect(
            events.some((event) => event.method === ClaudeSessionEventName.TURN_INTERRUPTED),
          ).toBe(true);
          expect(
            events.some(
              (event) => event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_DENIED,
            ),
          ).toBe(true);
          expect(fsSync.existsSync(targetFilePath)).toBe(false);
          resolved = true;
          break;
        } catch (error) {
          attemptTraces.push({
            attempt,
            eventMethods: events.map((event) => event.method),
            failureReason: String(error),
          });
        } finally {
          unsubscribe();
        }
      }

      expect(resolved, JSON.stringify(attemptTraces)).toBe(true);
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "terminates a run while approval is pending and removes the run session without creating the target file",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-session-terminate");
      createdWorkspaces.add(workspaceRoot);
      sessionManager = createExplicitSessionManager();
      const attemptTraces: Array<{
        attempt: number;
        eventMethods: string[];
        failureReason?: string;
      }> = [];

      let resolved = false;
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        const runId = `run-claude-terminate-${attempt}-${randomUUID()}`;
        createdRunIds.add(runId);
        const session = await sessionManager.createRunSession(
          createRunContext({
            runId,
            modelIdentifier,
            workspaceRoot,
            autoExecuteTools: false,
          }),
          ownTestSession,
        );

        const targetFilePath = path.join(workspaceRoot, `terminate-${attempt}.txt`);
        const targetLines: [string, string] = [`first-${randomUUID()}`, `second-${randomUUID()}`];
        const events: ClaudeSessionEvent[] = [];
        const unsubscribe = session.subscribeRuntimeEvents((event) => {
          events.push(event);
        });

        try {
          await bootstrapClaudeSession(session, events);

          await startTurn(session, 
            new AgentInputUserMessage(
              buildExactWriteToolPrompt({
                targetFilePath,
                targetLines,
              }),
            ),
          );

          await waitFor(
            () =>
              events.some(
                (event) =>
                  event.method === ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_REQUEST_APPROVAL,
              ),
            APPROVAL_STEP_TIMEOUT_MS,
          );

          await sessionManager.terminateRun(runId);

          await waitFor(
            () =>
              events.some(
                (event) => event.method === ClaudeSessionEventName.SESSION_TERMINATED,
              ),
            APPROVAL_STEP_TIMEOUT_MS,
          );

          await delay(1_000);

          expect(
            events.some((event) => event.method === ClaudeSessionEventName.SESSION_TERMINATED),
          ).toBe(true);
          expect(sessionManager.hasRunSession(runId)).toBe(false);
          expect(fsSync.existsSync(targetFilePath)).toBe(false);
          resolved = true;
          break;
        } catch (error) {
          attemptTraces.push({
            attempt,
            eventMethods: events.map((event) => event.method),
            failureReason: String(error),
          });
        } finally {
          unsubscribe();
        }
      }

      expect(resolved, JSON.stringify(attemptTraces)).toBe(true);
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "restores the Claude session after an auto-executed tool turn and continues the same conversation",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-session-tool-resume");
      createdWorkspaces.add(workspaceRoot);
      sessionManager = createExplicitSessionManager();

      const runId = `run-claude-tool-resume-${randomUUID()}`;
      createdRunIds.add(runId);
      const original = await sessionManager.createRunSession(
        createRunContext({
          runId,
          modelIdentifier,
          workspaceRoot,
          autoExecuteTools: true,
        }),
        ownTestSession,
      );

      const targetFilePath = path.join(workspaceRoot, "resume-tool.txt");
      const targetLines: [string, string] = [`first-${randomUUID()}`, `second-${randomUUID()}`];
      const originalEvents: ClaudeSessionEvent[] = [];
      const unsubscribeOriginal = original.subscribeRuntimeEvents((event) => {
        originalEvents.push(event);
      });

      await bootstrapClaudeSession(original, originalEvents);

      await startTurn(original, 
        new AgentInputUserMessage(
          buildExactWriteToolPrompt({
            targetFilePath,
            targetLines,
          }),
        ),
      );

      await waitForTurnSettlement(originalEvents);

      expect(fsSync.existsSync(targetFilePath)).toBe(true);
      expect(normalizeWrittenText(await fs.readFile(targetFilePath, "utf8"))).toBe(
        targetLines.join("\n"),
      );

      const sessionId = original.sessionId;
      expect(sessionId).toBeTruthy();
      unsubscribeOriginal();

      const restored = await sessionManager.restoreRunSession(
        createRunContext({
          runId,
          modelIdentifier,
          workspaceRoot,
          autoExecuteTools: true,
        }),
        sessionId!,
        ownTestSession,
      );

      const followupToken = `followup-${randomUUID()}`;
      const followupReply = `reply-${randomUUID()}`;
      const restoredEvents: ClaudeSessionEvent[] = [];
      const unsubscribeRestored = restored.subscribeRuntimeEvents((event) => {
        restoredEvents.push(event);
      });

      await startTurn(restored, 
        new AgentInputUserMessage(
          `Reply with exactly '${followupReply}'. Include nothing else. Token: ${followupToken}`,
        ),
      );
      await waitForTurnSettlement(restoredEvents);

      const messages = await readClaudeSessionMessages(sessionId!);
      const renderedConversation = collectText(messages);
      expect(renderedConversation).toContain(path.basename(targetFilePath));
      expect(renderedConversation).toContain(targetLines[0]);
      expect(renderedConversation).toContain(targetLines[1]);
      expect(renderedConversation).toContain(followupToken);
      expect(renderedConversation).toContain(followupReply);
      unsubscribeRestored();
    },
    FLOW_TEST_TIMEOUT_MS,
  );
});
