import { NO_APPLICATION_RUN_VISIBILITY, NO_CONTINUE_TURN } from "../../helpers/run-routing-fakes.js";
import path from "node:path";
import { spawnSync } from "node:child_process";
import fastify, { type FastifyInstance } from "fastify";
import websocket from "@fastify/websocket";
import { vi } from "vitest";
import WebSocket from "ws";
import { AgentRunConfig } from "../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRun } from "../../../src/agent-execution/domain/agent-run.js";
import type { AgentRunStatusProjection } from "../../../src/agent-execution/services/agent-run-status-projection-service.js";
import { AgentRunCommandCoordinator } from "../../../src/agent-execution/services/agent-run-command-coordinator.js";
import { ClaudeAgentRunBackend } from "../../../src/agent-execution/backends/claude/backend/claude-agent-run-backend.js";
import { ClaudeAgentRunContext } from "../../../src/agent-execution/backends/claude/backend/claude-agent-run-context.js";
import { buildClaudeSessionConfig } from "../../../src/agent-execution/backends/claude/session/claude-session-config.js";
import type { ClaudeSession } from "../../../src/agent-execution/backends/claude/session/claude-session.js";
import { ClaudeSessionManager } from "../../../src/agent-execution/backends/claude/session/claude-session-manager.js";
import { buildRuntimeAgentToolExposure } from "../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { composeSharedCarpenterPrompt } from "../../../src/agent-execution/prompt/carpenter-prompt-composer.js";
import { AgentStreamHandler } from "../../../src/services/agent-streaming/agent-stream-handler.js";
import { AgentSessionManager } from "../../../src/services/agent-streaming/agent-session-manager.js";
import { registerAgentWebsocket } from "../../../src/api/websocket/agent.js";
import { ClaudeSdkClient } from "../../../src/runtime-management/claude/client/claude-sdk-client.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { startAgentToolsMcpTestHost } from "../../helpers/agent-tools-mcp-test-host.js";
import {
  buildStandaloneClaudeProcessEnv,
  type ClaudeCliExecutableCandidate,
} from "../../helpers/claude-cli-executable-candidates.js";
import { createTestRunWorkspaceSkills } from "../../fixtures/run-workspace-skills-fixtures.js";
import { agentStreamFramesOf } from "./agent-stream-frames.js";
import { NO_ELIGIBLE_STANDALONE_RUNS } from "../../helpers/explicit-host-collaborators.js";
import { lazyAgentStreamSequences } from "../../helpers/agent-stream-sequence-fixture.js";

export type StreamMessage = { type?: string; payload?: Record<string, unknown> };

export type ClaudeLiveAgentHarness = {
  app: FastifyInstance;
  agentTools: Awaited<ReturnType<typeof startAgentToolsMcpTestHost>>;
  socket: WebSocket;
  agentRun: AgentRun;
  runContext: AgentRunContext<ClaudeAgentRunContext>;
  sessionManager: ClaudeSessionManager;
  session: ClaudeSession;
  messages: StreamMessage[];
};

export const LIVE_CLAUDE_TURN_TIMEOUT_MS = Number(process.env.CLAUDE_FLOW_TEST_TIMEOUT_MS || 180_000);

/**
 * Makes the test process behave like a standalone AutoByteus server (no parent Claude Code
 * session env) and selects the Claude CLI executable for this case.
 */
export const useStandaloneClaudeCli = (candidate: ClaudeCliExecutableCandidate): void => {
  const standaloneEnv = buildStandaloneClaudeProcessEnv();
  for (const key of Object.keys(process.env)) {
    if (!(key in standaloneEnv)) {
      vi.stubEnv(key, undefined);
    }
  }
  vi.stubEnv("CLAUDE_CODE_EXECUTABLE_PATH", candidate.executablePath);
};

const buildRunContext = (
  runId: string,
  workspaceRoot: string,
  memoryDir: string | null,
  autoExecuteTools: boolean,
): AgentRunContext<ClaudeAgentRunContext> =>
  new AgentRunContext({
    runId,
    config: new AgentRunConfig({
      agentDefinitionId: "agent-claude-live-e2e",
      llmModelIdentifier: "haiku",
      autoExecuteTools,
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      memoryDir,
    }),
    runtimeContext: new ClaudeAgentRunContext({ workspaceSkills: createTestRunWorkspaceSkills(),
      sessionConfig: buildClaudeSessionConfig({
        model: "haiku",
        workingDirectory: workspaceRoot,
        permissionMode: "default",
        autoExecuteTools,
      }),
      carpenterSystemPrompt: composeSharedCarpenterPrompt({
        // Only named in the prompt (autobyteus-554): test-owned paths under the run's workspace, never created here.
        episodicCatalog: null,
        semanticMemory: {
          agentFolder: path.join(workspaceRoot, ".semantic-memory", "agent"),
          globalFolder: path.join(workspaceRoot, ".semantic-memory", "global"),
          sharedIn: "node",
        },
        agentDefinition: {
          name: "Claude Live E2E Agent",
          description: "Runs shell commands for the user",
          instructions: "Do what the user asks with the available tools. Keep replies short.",
        },
      }),
      runtimeToolExposure: buildRuntimeAgentToolExposure([]),
    }),
  });

/**
 * Real AgentRun + Claude backend/session + real SDK/CLI behind the agent websocket. Pass
 * `restoreSessionId` to build a fresh stack that restores an existing Claude session, as a
 * restarted server does. Pass `memoryDir` to give the run a memory folder (raw traces), and `autoExecuteTools: false`
 * to have tool calls wait for approval.
 */
export const createClaudeLiveAgentHarness = async (input: {
  runId: string;
  workspaceRoot: string;
  restoreSessionId?: string;
  memoryDir?: string;
  /** Default true. False makes every tool call wait for the user's approval (TOOL_APPROVAL_REQUESTED). */
  autoExecuteTools?: boolean;
}): Promise<ClaudeLiveAgentHarness> => {
  const runContext = buildRunContext(input.runId, input.workspaceRoot, input.memoryDir ?? null, input.autoExecuteTools ?? true);
  // Every run has an Agent Tools MCP session, so the live Claude run needs a live endpoint.
  const agentTools = await startAgentToolsMcpTestHost();
  const sessionManager = new ClaudeSessionManager(
    agentTools.runSessions,
    {} as never,
    new ClaudeSdkClient(),
  );
  // The harness owns the session through the returned value; the exact-ownership callback the
  // backend factory uses for release on a cancelled preparation has nothing to record here.
  const ownSession = () => undefined;
  const session = input.restoreSessionId
    ? await sessionManager.restoreRunSession(runContext, input.restoreSessionId, ownSession)
    : await sessionManager.createRunSession(runContext, ownSession);
  // As ClaudeAgentRunBackendFactory does: a restore opens its process now and checks the CLI still has the session
  // (autobyteus-599 DS-003); a new session still opens lazily on its first input.
  if (input.restoreSessionId) await session.verifyResumable();
  const agentRun = new AgentRun({ executionProfileKind: "general",
    providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch },
    context: runContext,
    backend: new ClaudeAgentRunBackend(runContext, session),
  });

  const agentRunService = {
    getAgentRun: (runId: string) => (runId === input.runId ? agentRun : null),
    resolveAgentRun: async (runId: string) => (runId === input.runId ? agentRun : null),
    resolveInputReadyAgentRun: async (runId: string) => {
      if (runId !== input.runId) throw new Error(`Unknown run '${runId}'.`);
      return agentRun;
    },
    recordRunActivity: async () => {},
  };
  const statusProjectionService = {
    getRunStatusProjection: async (runId: string): Promise<AgentRunStatusProjection> => {
      const snapshot = agentRun.getStatusSnapshot();
      return {
        runId,
        status: snapshot.status,
        canInterrupt: snapshot.can_interrupt === true,
        isActive: runId === input.runId,
        shouldConnectStream: runId === input.runId,
        lastKnownStatus: snapshot.status === "error" ? "ERROR" : "ACTIVE",
        statusSource: runId === input.runId ? "ACTIVE_RUNTIME" : "MISSING",
        statusPayload: snapshot,
        command: null,
      };
    },
  };
  // The run's own stream sequence (autobyteus-461 SR-087), attached as the run's resources attach it in the app; without
  // it the stream refuses the socket (AGENT_STREAM_UNAVAILABLE).
  const stream = lazyAgentStreamSequences((runId) => (runId === input.runId ? agentRun : null));
  const handler = new AgentStreamHandler(
    new AgentSessionManager(),
    agentRunService as never,
    undefined,
    new AgentRunCommandCoordinator({ standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
      agentRunService: agentRunService as never,
      projectionService: statusProjectionService as never,
    }),
    statusProjectionService as never,
    null,
    stream.sequences,
    stream.readWindow, undefined, NO_APPLICATION_RUN_VISIBILITY, NO_CONTINUE_TURN);
  const dummyTeamHandler = {
    connect: async () => null,
    handleMessage: async () => {},
    disconnect: async () => {},
  } as unknown as Parameters<typeof registerAgentWebsocket>[2];

  const app = fastify();
  await app.register(websocket);
  await registerAgentWebsocket(app, handler, dummyTeamHandler, {} as never, {} as never);
  const url = new URL(await app.listen({ port: 0, host: "127.0.0.1" }));
  const socket = new WebSocket(`ws://${url.hostname}:${url.port}/ws/agent/${input.runId}`);
  const messages: StreamMessage[] = [];
  socket.on("message", (data) => {
    try {
      // autobyteus-461 SR-087: a SEGMENT_CONTENT_BATCH is its items (each a SEGMENT_CONTENT), as the web applies it.
      messages.push(...agentStreamFramesOf(JSON.parse(data.toString()) as StreamMessage) as unknown as StreamMessage[]);
    } catch {
      // Non-JSON frames are not part of the agent stream contract.
    }
  });
  await new Promise<void>((resolve, reject) => {
    socket.once("open", () => resolve());
    socket.once("error", reject);
  });
  return { app, agentTools, socket, agentRun, runContext, sessionManager, session, messages };
};

export const closeClaudeLiveAgentHarness = async (harness: ClaudeLiveAgentHarness): Promise<void> => {
  if (harness.socket.readyState === WebSocket.OPEN || harness.socket.readyState === WebSocket.CONNECTING) {
    harness.socket.close();
  }
  try {
    await harness.sessionManager.closeRunSession(harness.runContext.runId);
    await harness.app.close();
  } finally {
    await harness.agentTools.close();
  }
};

/** Resolves with the index of the first stream message (after `fromIndex`) matching the predicate. */
export const waitForStreamMessage = (
  harness: Pick<ClaudeLiveAgentHarness, "messages">,
  predicate: (message: StreamMessage, index: number) => boolean,
  label: string,
  options: { fromIndex?: number; timeoutMs?: number } = {},
): Promise<number> =>
  new Promise((resolve, reject) => {
    const fromIndex = options.fromIndex ?? 0;
    const deadline = Date.now() + (options.timeoutMs ?? LIVE_CLAUDE_TURN_TIMEOUT_MS);
    const poll = () => {
      const index = harness.messages.findIndex((message, i) => i >= fromIndex && predicate(message, i));
      if (index >= 0) return resolve(index);
      if (Date.now() > deadline) {
        return reject(new Error(
          `Timed out waiting for ${label}; seen: ${harness.messages.map((m) => m.type).join(",")}`,
        ));
      }
      setTimeout(poll, 200);
    };
    poll();
  });

/** Assistant text streamed after `fromIndex`. */
export const assistantTextSince = (harness: Pick<ClaudeLiveAgentHarness, "messages">, fromIndex = 0): string =>
  harness.messages
    .slice(fromIndex)
    .filter((message) => message.type === "SEGMENT_CONTENT")
    .map((message) => String(message.payload?.delta ?? ""))
    .join("");

/** Pids of live processes whose command line contains `pattern` (e.g. a Claude session id). */
export const findProcessIds = (pattern: string): number[] => {
  const result = spawnSync("pgrep", ["-f", pattern], { encoding: "utf-8" });
  return result.stdout
    .split(/\s+/u)
    .map((entry) => Number(entry))
    .filter((pid) => Number.isInteger(pid) && pid > 0 && pid !== process.pid);
};

/** Pids of Claude CLI processes serving `sessionId` (the SDK passes the id on the CLI argv). */
export const findClaudeCliProcessIds = (sessionId: string): number[] =>
  findProcessIds(sessionId).filter((pid) => {
    const command = spawnSync("ps", ["-o", "command=", "-p", String(pid)], { encoding: "utf-8" }).stdout;
    return /claude/iu.test(command) && !/pgrep|\bps\b/u.test(command);
  });

export const waitForCondition = async (
  predicate: () => boolean,
  label: string,
  timeoutMs = 15_000,
): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Timed out waiting for ${label}`);
};
