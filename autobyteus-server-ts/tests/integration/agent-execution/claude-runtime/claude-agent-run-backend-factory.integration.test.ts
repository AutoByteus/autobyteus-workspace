import fs from "node:fs/promises";
import { readClaudeSessionMessages } from "../../../helpers/claude-session-messages.js";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { AgentRun } from "../../../../src/agent-execution/domain/agent-run.js";
import { AgentRunContext } from "../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import {
  AgentRunEventType,
  type AgentRunEvent,
} from "../../../../src/agent-execution/domain/agent-run-event.js";
import { ClaudeSessionManager } from "../../../../src/agent-execution/backends/claude/session/claude-session-manager.js";
import { ClaudeModelCatalog } from "../../../../src/llm-management/services/claude-model-catalog.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import {
  BROWSER_BRIDGE_BASE_URL_ENV,
  BROWSER_BRIDGE_TOKEN_ENV,
} from "../../../../src/agent-tools/browser/browser-tool-contract.js";
import {
  BrowserBridgeLiveTestServer,
  buildOpenBrowserToolPrompt,
  buildBrowserToolSurfacePrompt,
} from "../browser-bridge-live-test-server.js";
import { createAgentProviderFactoryBuilder } from "../../../../src/agent-execution/providers/agent-provider-factory-builder.js";
import { getWorkspaceManager } from "../../../../src/workspaces/workspace-manager.js";
import { getClaudeSdkClient } from "../../../../src/runtime-management/claude/client/claude-sdk-client.js";
import { getClaudeWorkspaceSkillMaterializer } from "../../../../src/agent-execution/backends/claude/claude-workspace-skill-materializer.js";
import { startAgentToolsMcpTestHost } from "../../../helpers/agent-tools-mcp-test-host.js";
import { requireLiveClaudeKey, startLiveClaudeHome, type LiveClaudeHome } from "../../../helpers/live-claude-home.js";
import { NativeCommandShutdown } from "../../../../src/compositions/native-command-shutdown.js";
import { OFF_DISCOVERY } from "../../../helpers/explicit-host-collaborators.js";

const claudeBinaryReady = spawnSync("claude", ["--version"], {
  stdio: "ignore",
}).status === 0;
// Live: RUN_CLAUDE_E2E=1; each test needs the vault's `provider.anthropic.api-key` (the test vault, AUTOBYTEUS_TEST_VAULT)
// and is skipped with TESTING.md's reason without it (`requireLiveClaudeKey`, autobyteus-685 E-5). The CLI runs on a
// throwaway HOME and CLAUDE_CONFIG_DIR with the vault's key, never on the user's ~/.claude (TESTING.md, autobyteus-685 B-2).
const liveClaudeTestsEnabled = process.env.RUN_CLAUDE_E2E === "1";
let claudeHome: LiveClaudeHome | null = null;
/** The native command scope the provider builder requires (inert here: no native run starts). */
const nativeShutdown = new NativeCommandShutdown();

// Every run has an Agent Tools MCP session, so a live Claude run needs a live endpoint.
let agentToolsTestHost: Awaited<ReturnType<typeof startAgentToolsMcpTestHost>> | null = null;
const requireAgentToolsTestHost = () => {
  if (!agentToolsTestHost) throw new Error("The Agent Tools MCP test host is not started.");
  return agentToolsTestHost;
};
beforeAll(async () => {
  if (!liveClaudeTestsEnabled) return;
  claudeHome = await startLiveClaudeHome("claude-backend-factory-live");
  agentToolsTestHost = await startAgentToolsMcpTestHost();
});
afterAll(async () => {
  await agentToolsTestHost?.close();
  agentToolsTestHost = null;
  await claudeHome?.stop();
  claudeHome = null;
  await nativeShutdown.scope.close();
});
const describeClaudeBackendIntegration =
  claudeBinaryReady && liveClaudeTestsEnabled ? describe : describe.skip;

const FLOW_TEST_TIMEOUT_MS = Number(process.env.CLAUDE_FLOW_TEST_TIMEOUT_MS || 180_000);
const EVENT_WAIT_TIMEOUT_MS = Number(process.env.CLAUDE_BACKEND_EVENT_TIMEOUT_MS || 90_000);
const CLAUDE_BACKEND_EVENT_LOG_DIR = process.env.CLAUDE_BACKEND_EVENT_LOG_DIR?.trim() || null;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (
  predicate: () => Promise<boolean> | boolean,
  timeoutMs = EVENT_WAIT_TIMEOUT_MS,
  intervalMs = 100,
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

const waitForFile = async (
  filePath: string,
  timeoutMs = EVENT_WAIT_TIMEOUT_MS,
  intervalMs = 250,
): Promise<boolean> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (fsSync.existsSync(filePath)) {
      return true;
    }
    await delay(intervalMs);
  }
  return false;
};

const waitForEvent = async (
  events: AgentRunEvent[],
  predicate: (event: AgentRunEvent) => boolean,
  timeoutMs = EVENT_WAIT_TIMEOUT_MS,
): Promise<AgentRunEvent> => {
  let matched: AgentRunEvent | undefined;
  try {
    await waitFor(() => {
      matched = events.find(predicate);
      return Boolean(matched);
    }, timeoutMs);
  } catch (error) {
    const eventSummary = events.map((event) => ({
      eventType: event.eventType,
      statusHint: event.statusHint,
      status: event.payload.status ?? null,
      segmentType: event.payload.segment_type ?? null,
      invocationId: resolveInvocationId(event.payload),
      toolName: event.payload.tool_name ?? null,
      reason: event.payload.reason ?? null,
      error: event.payload.error ?? null,
    }));
    throw new Error(
      `${String(error)}\nObserved Claude backend events:\n${JSON.stringify(eventSummary, null, 2)}`,
    );
  }
  return matched as AgentRunEvent;
};

const resolveInvocationId = (payload: Record<string, unknown>): string | null => {
  const candidates = [payload.invocation_id, payload.tool_invocation_id, payload.id];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate;
    }
  }
  return null;
};

const collectText = (value: unknown): string => {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((row) => collectText(row)).join("\n");
  }
  if (!value || typeof value !== "object") {
    return "";
  }
  return Object.values(value as Record<string, unknown>)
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

const createFactory = (input: {
  workspaceRoot: string;
  runId: string;
  instructions?: string;
  toolNames?: string[];
}) => {
  const inert = Object.freeze({}) as never;
  const workspaceSkillMaterializer = getClaudeWorkspaceSkillMaterializer();
  const builder = createAgentProviderFactoryBuilder({
    workspaceManager: getWorkspaceManager(),
    skillService: {
      resolveSkillScope: () => "CONFIGURED",
      hasEffectiveSkills: () => false,
      resolveConfiguredSkillBindingsForAgent: () => [],
    } as never,
    autoByteus: {
      agentFactory: inert,
      createLlm: inert,
      processorRegistries: {
        input: inert,
        llmResponse: inert,
        toolExecutionResult: inert,
        toolInvocationPreprocessor: inert,
        lifecycle: inert,
      },
      waitForIdle: inert,
      // As every production composition supplies it (`build-studio-server.ts`: `new NativeCommandShutdown().scope`).
      nativeCommandProcessScope: nativeShutdown.scope,
    },
    codex: {
      workspaceSkillMaterializer: inert,
      workspaceResolver: inert,
      clientManager: inert,
      threadManager: inert,
    },
    claude: {
      workspaceResolver: {
        resolveWorkingDirectory: async () => input.workspaceRoot,
      } as never,
      workspaceSkillMaterializer,
      sdkClient: getClaudeSdkClient(),
    },
  });
  const factory = builder.createForExecution({
    agentDefinitionService: {
      getAgentDefinitionById: async () => ({
        name: "Claude backend integration agent",
        instructions: input.instructions ?? "Reply briefly.",
        description: "Fallback Claude backend integration instructions.",
        skillNames: [],
        toolNames: input.toolNames ?? [],
      }),
    } as never,
    agentToolMcpRunSessions: requireAgentToolsTestHost().runSessions,
    applicationAgentTools: null,
    // As a host without a credential proxy, on a node that is not relayed, with remote collaboration off (the production
    // standalone host's and application runs' dispositions; autobyteus-685 B-2).
    integrationRunAccess: null,
    providerRelayAccess: null,
    peerDiscovery: OFF_DISCOVERY,
  }).claude;
  const sessionManager = (factory as unknown as {
    sessionManager: ClaudeSessionManager;
  }).sessionManager;
  return { factory, sessionManager };
};

const writeBackendEventLog = async (testName: string, events: AgentRunEvent[]): Promise<void> => {
  if (!CLAUDE_BACKEND_EVENT_LOG_DIR) {
    return;
  }
  await fs.mkdir(CLAUDE_BACKEND_EVENT_LOG_DIR, { recursive: true });
  const safeName = testName.replace(/[^a-z0-9_-]+/gi, "-").toLowerCase();
  await fs.writeFile(
    path.join(CLAUDE_BACKEND_EVENT_LOG_DIR, `${safeName}.json`),
    JSON.stringify(events, null, 2),
    "utf8",
  );
};

type PreparedClaudeBackend = Awaited<ReturnType<ReturnType<ClaudeAgentRunBackendFactory["beginPreparation"]>["prepare"]>>;

const wrapAgentRun = (backend: PreparedClaudeBackend) =>
  Object.assign(new AgentRun({ executionProfileKind: "general",
    providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch },
    context: backend.getContext(),
    backend,
  }), { backend });

const createAgentRun = async (factory: ClaudeAgentRunBackendFactory, runId: string, config: AgentRunConfig) =>
  wrapAgentRun(await factory.beginPreparation({ kind: "new", config, runId }).prepare());

const restoreAgentRun = async (
  factory: ClaudeAgentRunBackendFactory,
  context: Extract<Parameters<ClaudeAgentRunBackendFactory["beginPreparation"]>[0], { kind: "restore" }>["context"],
) => wrapAgentRun(await factory.beginPreparation({ kind: "restore", context }).prepare());

describeClaudeBackendIntegration("ClaudeAgentRunBackendFactory integration (live transport)", () => {
  beforeEach(requireLiveClaudeKey);
  let sessionManager: ClaudeSessionManager | null = null;
  let browserBridgeServer: BrowserBridgeLiveTestServer | null = null;
  const createdRunIds = new Set<string>();
  const createdWorkspaces = new Set<string>();
  const originalBrowserBridgeBaseUrl = process.env[BROWSER_BRIDGE_BASE_URL_ENV];
  const originalBrowserBridgeToken = process.env[BROWSER_BRIDGE_TOKEN_ENV];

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
    if (browserBridgeServer) {
      await browserBridgeServer.stop();
      browserBridgeServer = null;
    }
    if (typeof originalBrowserBridgeBaseUrl === "string") {
      process.env[BROWSER_BRIDGE_BASE_URL_ENV] = originalBrowserBridgeBaseUrl;
    } else {
      delete process.env[BROWSER_BRIDGE_BASE_URL_ENV];
    }
    if (typeof originalBrowserBridgeToken === "string") {
      process.env[BROWSER_BRIDGE_TOKEN_ENV] = originalBrowserBridgeToken;
    } else {
      delete process.env[BROWSER_BRIDGE_TOKEN_ENV];
    }

    await Promise.all(
      Array.from(createdWorkspaces).map((workspaceRoot) =>
        fs.rm(workspaceRoot, { recursive: true, force: true }).catch(() => undefined),
      ),
    );
    createdWorkspaces.clear();
  });

  it(
    "converts status and text events for a normal Claude backend turn",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-backend-normal");
      createdWorkspaces.add(workspaceRoot);
      const runId = `run-claude-backend-normal-${randomUUID()}`;
      createdRunIds.add(runId);
      const built = createFactory({
        workspaceRoot,
        runId,
      });
      sessionManager = built.sessionManager;
      const factory = built.factory;

      const backend = await createAgentRun(factory, runId,
        new AgentRunConfig({
          runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
          agentDefinitionId: "agent-def-claude-live-normal",
          llmModelIdentifier: modelIdentifier,
          autoExecuteTools: true,
          workspaceId: "workspace-claude-live-normal",
        }),
      );

      const events: AgentRunEvent[] = [];
      const unsubscribe = backend.subscribeToEvents((event) => {
        if (event && typeof event === "object") {
          events.push(event as AgentRunEvent);
        }
      });

      try {
        const replyToken = `reply-${randomUUID()}`;
        const sendResult = await backend.postUserMessage(
          new AgentInputUserMessage(
            `Reply with exactly '${replyToken}'. Include nothing else.`,
          ),
        );
        expect(sendResult).toMatchObject({ accepted: true });

        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.AGENT_STATUS &&
            event.payload.status === "running" &&
            event.statusHint === "ACTIVE",
        );
        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.SEGMENT_CONTENT &&
            event.payload.segment_type === "text",
        );
        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.SEGMENT_END &&
            events.some((start) =>
              start.eventType === AgentRunEventType.SEGMENT_START &&
              start.payload.segment_type === "text" &&
              start.payload.id === event.payload.id),
        );
        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.AGENT_STATUS &&
            event.payload.status === "idle" &&
            event.statusHint === "IDLE",
        );

        expect(backend.getStatusSnapshot()).toMatchObject({ status: "idle" });
        expect(
          events.some(
            (event) =>
              event.eventType === AgentRunEventType.SEGMENT_CONTENT &&
              typeof event.payload.delta === "string" &&
              String(event.payload.delta).includes(replyToken),
          ),
        ).toBe(true);
        expect(
          events.some((event) => event.eventType === AgentRunEventType.TOOL_APPROVAL_REQUESTED),
        ).toBe(false);
      } finally {
        unsubscribe();
        await writeBackendEventLog("claude-backend-normal-turn", events);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "converts approval, tool execution, and success events for an approved Claude Write tool turn",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-backend-approved-tool");
      createdWorkspaces.add(workspaceRoot);
      const runId = `run-claude-backend-approved-${randomUUID()}`;
      createdRunIds.add(runId);
      const built = createFactory({
        workspaceRoot,
        runId,
      });
      sessionManager = built.sessionManager;
      const factory = built.factory;

      const backend = await createAgentRun(factory, runId,
        new AgentRunConfig({
          runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
          agentDefinitionId: "agent-def-claude-live-approved",
          llmModelIdentifier: modelIdentifier,
          autoExecuteTools: false,
          workspaceId: "workspace-claude-live-approved",
        }),
      );

      const targetFilePath = path.join(workspaceRoot, "approved-write.txt");
      const targetLines: [string, string] = [`first-${randomUUID()}`, `second-${randomUUID()}`];
      const events: AgentRunEvent[] = [];
      const unsubscribe = backend.subscribeToEvents((event) => {
        if (event && typeof event === "object") {
          events.push(event as AgentRunEvent);
        }
      });

      try {
        const sendResult = await backend.postUserMessage(
          new AgentInputUserMessage(
            buildExactWriteToolPrompt({
              targetFilePath,
              targetLines,
            }),
          ),
        );
        expect(sendResult).toMatchObject({ accepted: true });

        const approvalEvent = await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.TOOL_APPROVAL_REQUESTED,
        );
        const invocationId = resolveInvocationId(approvalEvent.payload);
        expect(invocationId).toBeTruthy();

        const approveResult = await backend.approveToolInvocation(
          invocationId!,
          true,
          "approved by backend integration test",
        );
        expect(approveResult).toMatchObject({ accepted: true });

        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.TOOL_APPROVED &&
            resolveInvocationId(event.payload) === invocationId,
        );
        expect(
          events.some(
            (event) =>
              event.eventType === AgentRunEventType.TOOL_EXECUTION_STARTED &&
              resolveInvocationId(event.payload) === invocationId,
          ),
        ).toBe(true);
        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.TOOL_EXECUTION_SUCCEEDED &&
            resolveInvocationId(event.payload) === invocationId,
        );
        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.AGENT_STATUS &&
            event.payload.status === "idle",
        );

        expect(await waitForFile(targetFilePath)).toBe(true);
        expect(normalizeWrittenText(await fs.readFile(targetFilePath, "utf8"))).toBe(
          targetLines.join("\n"),
        );
      } finally {
        unsubscribe();
        await writeBackendEventLog("claude-backend-approved-tool", events);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "converts deny events for a Claude tool approval rejection",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-backend-denied-tool");
      createdWorkspaces.add(workspaceRoot);
      const runId = `run-claude-backend-denied-${randomUUID()}`;
      createdRunIds.add(runId);
      const built = createFactory({
        workspaceRoot,
        runId,
      });
      sessionManager = built.sessionManager;
      const factory = built.factory;

      const backend = await createAgentRun(factory, runId,
        new AgentRunConfig({
          runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
          agentDefinitionId: "agent-def-claude-live-denied",
          llmModelIdentifier: modelIdentifier,
          autoExecuteTools: false,
          workspaceId: "workspace-claude-live-denied",
        }),
      );

      const targetFilePath = path.join(workspaceRoot, "denied-write.txt");
      const targetLines: [string, string] = [`first-${randomUUID()}`, `second-${randomUUID()}`];
      const events: AgentRunEvent[] = [];
      const unsubscribe = backend.subscribeToEvents((event) => {
        if (event && typeof event === "object") {
          events.push(event as AgentRunEvent);
        }
      });

      try {
        const sendResult = await backend.postUserMessage(
          new AgentInputUserMessage(
            buildExactWriteToolPrompt({
              targetFilePath,
              targetLines,
            }),
          ),
        );
        expect(sendResult).toMatchObject({ accepted: true });

        const approvalEvent = await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.TOOL_APPROVAL_REQUESTED,
        );
        const invocationId = resolveInvocationId(approvalEvent.payload);
        expect(invocationId).toBeTruthy();

        const denyResult = await backend.approveToolInvocation(
          invocationId!,
          false,
          "denied by backend integration test",
        );
        expect(denyResult).toMatchObject({ accepted: true });

        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.TOOL_DENIED &&
            resolveInvocationId(event.payload) === invocationId,
        );

        await delay(1_000);
        expect(fsSync.existsSync(targetFilePath)).toBe(false);
      } finally {
        unsubscribe();
        await writeBackendEventLog("claude-backend-denied-tool", events);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "auto-executes a Claude Write tool turn without approval events",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-backend-autoexec");
      createdWorkspaces.add(workspaceRoot);
      const runId = `run-claude-backend-autoexec-${randomUUID()}`;
      createdRunIds.add(runId);
      const built = createFactory({
        workspaceRoot,
        runId,
      });
      sessionManager = built.sessionManager;
      const factory = built.factory;

      const backend = await createAgentRun(factory, runId,
        new AgentRunConfig({
          runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
          agentDefinitionId: "agent-def-claude-live-autoexec",
          llmModelIdentifier: modelIdentifier,
          autoExecuteTools: true,
          workspaceId: "workspace-claude-live-autoexec",
        }),
      );

      const targetFilePath = path.join(workspaceRoot, "autoexec-write.txt");
      const targetLines: [string, string] = [`first-${randomUUID()}`, `second-${randomUUID()}`];
      const events: AgentRunEvent[] = [];
      const unsubscribe = backend.subscribeToEvents((event) => {
        if (event && typeof event === "object") {
          events.push(event as AgentRunEvent);
        }
      });

      try {
        const sendResult = await backend.postUserMessage(
          new AgentInputUserMessage(
            buildExactWriteToolPrompt({
              targetFilePath,
              targetLines,
            }),
          ),
        );
        expect(sendResult).toMatchObject({ accepted: true });

        await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.TOOL_EXECUTION_SUCCEEDED,
        );
        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.AGENT_STATUS &&
            event.payload.status === "idle",
        );

        expect(
          events.some((event) => event.eventType === AgentRunEventType.TOOL_APPROVAL_REQUESTED),
        ).toBe(false);
        expect(await waitForFile(targetFilePath)).toBe(true);
        expect(normalizeWrittenText(await fs.readFile(targetFilePath, "utf8"))).toBe(
          targetLines.join("\n"),
        );
      } finally {
        unsubscribe();
        await writeBackendEventLog("claude-backend-autoexec-tool", events);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "interrupts a pending Claude tool approval through the backend and emits deny/idle events",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-backend-interrupt");
      createdWorkspaces.add(workspaceRoot);
      const runId = `run-claude-backend-interrupt-${randomUUID()}`;
      createdRunIds.add(runId);
      const built = createFactory({
        workspaceRoot,
        runId,
      });
      sessionManager = built.sessionManager;
      const factory = built.factory;

      const backend = await createAgentRun(factory, runId,
        new AgentRunConfig({
          runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
          agentDefinitionId: "agent-def-claude-live-interrupt",
          llmModelIdentifier: modelIdentifier,
          autoExecuteTools: false,
          workspaceId: "workspace-claude-live-interrupt",
        }),
      );

      const targetFilePath = path.join(workspaceRoot, "interrupt-write.txt");
      const targetLines: [string, string] = [`first-${randomUUID()}`, `second-${randomUUID()}`];
      const events: AgentRunEvent[] = [];
      const unsubscribe = backend.subscribeToEvents((event) => {
        if (event && typeof event === "object") {
          events.push(event as AgentRunEvent);
        }
      });

      try {
        const sendResult = await backend.postUserMessage(
          new AgentInputUserMessage(
            buildExactWriteToolPrompt({
              targetFilePath,
              targetLines,
            }),
          ),
        );
        expect(sendResult).toMatchObject({ accepted: true });

        await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.TOOL_APPROVAL_REQUESTED,
        );

        const interruptResult = await backend.interrupt();
        expect(interruptResult).toMatchObject({ accepted: true });

        await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.TOOL_DENIED,
        );
        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.AGENT_STATUS &&
            event.payload.status === "idle",
        );

        expect(fsSync.existsSync(targetFilePath)).toBe(false);
      } finally {
        unsubscribe();
        await writeBackendEventLog("claude-backend-interrupt-tool", events);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "restores a Claude backend after a tool-using turn and continues the same conversation",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-backend-restore");
      createdWorkspaces.add(workspaceRoot);
      const runId = `run-claude-backend-restore-${randomUUID()}`;
      createdRunIds.add(runId);
      const built = createFactory({
        workspaceRoot,
        runId,
      });
      sessionManager = built.sessionManager;
      const factory = built.factory;

      const original = await createAgentRun(factory, runId,
        new AgentRunConfig({
          runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
          agentDefinitionId: "agent-def-claude-live-restore",
          llmModelIdentifier: modelIdentifier,
          autoExecuteTools: true,
          workspaceId: "workspace-claude-live-restore",
        }),
      );

      const targetFilePath = path.join(workspaceRoot, "restore-write.txt");
      const targetLines: [string, string] = [`first-${randomUUID()}`, `second-${randomUUID()}`];
      const originalEvents: AgentRunEvent[] = [];
      const unsubscribeOriginal = original.subscribeToEvents((event) => {
        if (event && typeof event === "object") {
          originalEvents.push(event as AgentRunEvent);
        }
      });

      try {
        const firstResult = await original.postUserMessage(
          new AgentInputUserMessage(
            buildExactWriteToolPrompt({
              targetFilePath,
              targetLines,
            }),
          ),
        );
        expect(firstResult).toMatchObject({ accepted: true });

        await waitForEvent(
          originalEvents,
          (event) => event.eventType === AgentRunEventType.TOOL_EXECUTION_SUCCEEDED,
        );
        expect(await waitForFile(targetFilePath)).toBe(true);
        expect(normalizeWrittenText(await fs.readFile(targetFilePath, "utf8"))).toBe(
          targetLines.join("\n"),
        );

        const sessionId = original.getPlatformAgentRunId();
        expect(sessionId).toBeTruthy();
        const liveContext = original.backend.getContext();
        // A restored run is rebuilt from persisted metadata that carries the provider session id.
        const storedContext = new AgentRunContext({
          runId: liveContext.runId,
          config: liveContext.config,
          runtimeContext: { sessionId } as never,
        });

        const terminateResult = await original.terminate();
        expect(terminateResult).toMatchObject({ accepted: true });

        const restored = await restoreAgentRun(factory, storedContext);
        const restoredEvents: AgentRunEvent[] = [];
        const unsubscribeRestored = restored.subscribeToEvents((event) => {
          if (event && typeof event === "object") {
            restoredEvents.push(event as AgentRunEvent);
          }
        });

        const followupToken = `followup-${randomUUID()}`;
        const followupReply = `reply-${randomUUID()}`;
        const secondResult = await restored.postUserMessage(
          new AgentInputUserMessage(
            `Reply with exactly '${followupReply}'. Include nothing else. Token: ${followupToken}`,
          ),
        );
        expect(secondResult).toMatchObject({ accepted: true });

        await waitForEvent(
          restoredEvents,
          (event) =>
            event.eventType === AgentRunEventType.AGENT_STATUS &&
            event.payload.status === "idle",
        );

        const messages = await readClaudeSessionMessages(sessionId!);
        const renderedConversation = collectText(messages);
        expect(renderedConversation).toContain(path.basename(targetFilePath));
        expect(renderedConversation).toContain(targetLines[0]);
        expect(renderedConversation).toContain(targetLines[1]);
        expect(renderedConversation).toContain(followupToken);
        expect(renderedConversation).toContain(followupReply);

        unsubscribeRestored();
      } finally {
        unsubscribeOriginal();
        await writeBackendEventLog("claude-backend-restore-after-tool", originalEvents);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "executes open_tab through the live Claude Agent Tools MCP path",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-backend-browser-tool");
      createdWorkspaces.add(workspaceRoot);
      browserBridgeServer = new BrowserBridgeLiveTestServer();
      await browserBridgeServer.start();
      Object.assign(process.env, browserBridgeServer.getRuntimeEnv());
      const runId = `run-claude-backend-browser-${randomUUID()}`;
      createdRunIds.add(runId);
      const built = createFactory({
        workspaceRoot,
        runId,
        toolNames: ["open_tab"],
        instructions:
          "If the user explicitly instructs you to call open_tab with a JSON argument object, call open_tab exactly once with those exact arguments and do not call any other tool.",
      });
      sessionManager = built.sessionManager;
      const factory = built.factory;

      const backend = await createAgentRun(factory, runId,
        new AgentRunConfig({
          runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
          agentDefinitionId: "agent-def-claude-browser-live",
          llmModelIdentifier: modelIdentifier,
          autoExecuteTools: true,
          workspaceId: "workspace-claude-browser-live",
        }),
      );

      const browserUrl = `http://127.0.0.1:4173/browser-${randomUUID()}`;
      const browserTitle = `Browser ${randomUUID()}`;
      const events: AgentRunEvent[] = [];
      const unsubscribe = backend.subscribeToEvents((event) => {
        if (event && typeof event === "object") {
          events.push(event as AgentRunEvent);
        }
      });

      try {
        const sendResult = await backend.postUserMessage(
          new AgentInputUserMessage(
            buildOpenBrowserToolPrompt({
              url: browserUrl,
              title: browserTitle,
            }),
          ),
        );
        expect(sendResult).toMatchObject({ accepted: true });

        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.TOOL_EXECUTION_SUCCEEDED &&
            event.payload.tool_name === "open_tab",
        );
        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.AGENT_STATUS &&
            event.payload.status === "idle",
        );

        expect(
          events.some((event) => event.eventType === AgentRunEventType.TOOL_APPROVAL_REQUESTED),
        ).toBe(false);
        expect(browserBridgeServer.requests).toHaveLength(1);
        expect(browserBridgeServer.requests[0]).toMatchObject({
          method: "POST",
          path: "/browser/open",
          body: {
            url: browserUrl,
            title: browserTitle,
            wait_until: "load",
          },
        });
      } finally {
        unsubscribe();
        await writeBackendEventLog("claude-backend-browser-tool", events);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "executes the full browser tool surface through the live Claude Agent Tools MCP path",
    async () => {
      const modelIdentifier = await fetchClaudeModelIdentifier();
      const workspaceRoot = await createWorkspace("claude-backend-browser-surface");
      createdWorkspaces.add(workspaceRoot);
      browserBridgeServer = new BrowserBridgeLiveTestServer();
      await browserBridgeServer.start();
      Object.assign(process.env, browserBridgeServer.getRuntimeEnv());
      const runId = `run-claude-backend-browser-surface-${randomUUID()}`;
      createdRunIds.add(runId);
      const built = createFactory({
        workspaceRoot,
        runId,
        toolNames: [
          "open_tab",
          "navigate_to",
          "set_device_emulation",
          "list_tabs",
          "read_page",
          "screenshot",
          "dom_snapshot",
          "run_script",
          "close_tab",
        ],
        instructions:
          "If the user explicitly instructs you to call browser tools with exact JSON arguments in an exact order, call exactly those browser tools in that order and do not call any other tool.",
      });
      sessionManager = built.sessionManager;
      const factory = built.factory;

      const backend = await createAgentRun(factory, runId,
        new AgentRunConfig({
          runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
          agentDefinitionId: "agent-def-claude-browser-surface-live",
          llmModelIdentifier: modelIdentifier,
          autoExecuteTools: true,
          workspaceId: "workspace-claude-browser-surface-live",
        }),
      );

      const openUrl = `http://127.0.0.1:4173/browser-open-${randomUUID()}`;
      const navigateUrl = `http://127.0.0.1:4173/browser-navigate-${randomUUID()}`;
      const browserTitle = `Browser ${randomUUID()}`;
      const events: AgentRunEvent[] = [];
      const unsubscribe = backend.subscribeToEvents((event) => {
        if (event && typeof event === "object") {
          events.push(event as AgentRunEvent);
        }
      });

      try {
        const sendResult = await backend.postUserMessage(
          new AgentInputUserMessage(
            buildBrowserToolSurfacePrompt({
              openUrl,
              navigateUrl,
              title: browserTitle,
            }),
          ),
        );
        expect(sendResult).toMatchObject({ accepted: true });

        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.TOOL_EXECUTION_SUCCEEDED &&
            event.payload.tool_name === "close_tab",
        );
        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.AGENT_STATUS &&
            event.payload.status === "idle",
        );

        const succeededToolNames = events
          .filter((event) => event.eventType === AgentRunEventType.TOOL_EXECUTION_SUCCEEDED)
          .map((event) => event.payload.tool_name)
          .filter((value): value is string => typeof value === "string");
        expect(succeededToolNames).toEqual(
          expect.arrayContaining([
            "open_tab",
            "navigate_to",
            "set_device_emulation",
            "list_tabs",
            "read_page",
            "screenshot",
            "dom_snapshot",
            "run_script",
            "close_tab",
          ]),
        );
        expect(
          events.some((event) => event.eventType === AgentRunEventType.TOOL_APPROVAL_REQUESTED),
        ).toBe(false);
        expect(browserBridgeServer.requests.map((request) => request.path)).toEqual([
          "/browser/open",
          "/browser/navigate",
          "/browser/device-emulation",
          "/browser/list",
          "/browser/read-page",
          "/browser/screenshot",
          "/browser/dom-snapshot",
          "/browser/javascript",
          "/browser/close",
        ]);
      } finally {
        unsubscribe();
        await writeBackendEventLog("claude-backend-browser-tool-surface", events);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );
});
