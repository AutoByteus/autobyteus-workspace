import { NO_APPLICATION_RUN_VISIBILITY, NO_CONTINUE_TURN } from "../../helpers/run-routing-fakes.js";
import fastify from "fastify";
import websocket from "@fastify/websocket";
import WebSocket from "ws";
import { describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts";
import type {
  AgentRunBackend,
  AgentRunSourceEventBatchListener,
} from "../../../src/agent-execution/backends/agent-run-backend.js";
import type {
  AgentRunBackendInputDispatch,
  AgentRunBackendInputDispatchResult,
} from "../../../src/agent-execution/input/agent-run-input-contract.js";
import { AgentRun } from "../../../src/agent-execution/domain/agent-run.js";
import { AgentRunConfig } from "../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../src/agent-execution/domain/agent-runtime-lifecycle-snapshot.js";
import type { AgentApiStatus } from "../../../src/agent-execution/domain/agent-status-payload.js";
import { AgentRunCommandCoordinator } from "../../../src/agent-execution/services/agent-run-command-coordinator.js";
import { AgentRunCommandRegistry } from "../../../src/agent-execution/services/agent-run-command-registry.js";
import { AgentRunCommandStatusOverlayStore } from "../../../src/agent-execution/services/agent-run-command-status-overlay-store.js";
import { AgentRunStatusProjectionService } from "../../../src/agent-execution/services/agent-run-status-projection-service.js";
import { registerAgentWebsocket } from "../../../src/api/websocket/agent.js";
import type { AgentRunMetadata } from "../../../src/run-history/store/agent-run-metadata-types.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { AgentStreamBroadcaster } from "../../../src/services/agent-streaming/agent-stream-broadcaster.js";
import { AgentStreamHandler } from "../../../src/services/agent-streaming/agent-stream-handler.js";
import { AgentSessionManager } from "../../../src/services/agent-streaming/agent-session-manager.js";
import { AgentStreamSequences } from "../../../src/services/agent-streaming/agent-stream-sequence.js";
import { NO_ELIGIBLE_STANDALONE_RUNS } from "../../helpers/explicit-host-collaborators.js";

type WsMessage = {
  type: string;
  payload: Record<string, unknown>;
};

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
};

const deferred = <T>(): Deferred<T> => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((innerResolve, innerReject) => {
    resolve = innerResolve;
    reject = innerReject;
  });
  return { promise, resolve, reject };
};

class ScriptedAgentRunBackend implements AgentRunBackend {
  readonly runtimeKind = RuntimeKind.CODEX_APP_SERVER;
  readonly inputCapabilities = { activeTurnAppend: "supported" } as const;
  readonly compactionRecovery = { kind: "unsupported" } as const;
  readonly messages: AgentInputUserMessage[] = [];
  active = true;

  private readonly listeners = new Set<AgentRunSourceEventBatchListener>();
  private readonly context: AgentRunContext<{ threadId: string; activeTurnId: string | null }>;
  private lifecycleSnapshot: AgentRuntimeLifecycleSnapshot;

  constructor(
    readonly runId: string,
    options: {
      initialStatus: AgentApiStatus;
      initialTurnId?: string | null;
      postUserMessage: (message: AgentInputUserMessage) => Promise<{ accepted: boolean; turnId?: string | null; message?: string | null }>;
    },
  ) {
    const initialTurnId = options.initialTurnId ?? null;
    this.lifecycleSnapshot = options.initialStatus === "offline"
      ? { availability: "offline", phase: "idle", currentTurn: { kind: "NONE" } }
      : {
          availability: "active",
          phase: options.initialStatus,
          currentTurn: initialTurnId
            ? { kind: "IDENTIFIED", turnId: initialTurnId }
            : { kind: "NONE" },
        };
    this.context = new AgentRunContext({
      runId,
      config: new AgentRunConfig({
        agentDefinitionId: "agent-def-e2e",
        llmModelIdentifier: "e2e-model",
        autoExecuteTools: false,
        workspaceId: "workspace-e2e",
        memoryDir: `/tmp/autobyteus-e2e-memory/${runId}`,
        llmConfig: null,
        runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      }),
      runtimeContext: { threadId: `thread-${runId}`, activeTurnId: null },
    });
    this.dispatchUserInput = vi.fn(async (
      dispatch: AgentRunBackendInputDispatch,
    ): Promise<AgentRunBackendInputDispatchResult> => {
      this.messages.push(dispatch.message);
      const result = await options.postUserMessage(dispatch.message);
      return {
        forwarded: result.accepted,
        turnId: result.turnId ?? (dispatch.kind === "append_to_active_turn" ? dispatch.turnId : null),
        ...(result.message ? { message: result.message } : {}),
      };
    });
  }

  getContext(): AgentRunContext<{ threadId: string; activeTurnId: string | null }> {
    return this.context;
  }

  isActive(): boolean {
    return this.active;
  }

  getPlatformAgentRunId(): string | null {
    return `platform-${this.runId}`;
  }

  getLifecycleSnapshot(): AgentRuntimeLifecycleSnapshot {
    return this.lifecycleSnapshot;
  }

  readonly backgroundTaskInspection = { kind: "unsupported" } as const;

  subscribeToSourceEventBatches(listener: AgentRunSourceEventBatchListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  dispatchUserInput: AgentRunBackend["dispatchUserInput"];

  approveToolInvocation = vi.fn(async () => ({ accepted: true }));

  interrupt = vi.fn(async () => ({ accepted: true }));

  terminate = vi.fn(async () => {
    this.active = false;
    this.lifecycleSnapshot = {
      availability: "offline",
      phase: "idle",
      currentTurn: { kind: "NONE" },
    };
    return { accepted: true };
  });

  async emitTurnStarted(turnId: string): Promise<void> {
    this.lifecycleSnapshot = {
      availability: "active",
      phase: "running",
      currentTurn: { kind: "IDENTIFIED", turnId },
    };
    await this.emit([{
      runId: this.runId,
      eventType: AgentRunEventType.TURN_STARTED,
      payload: { turn_id: turnId, turnId, origin: "input" },
      statusHint: "ACTIVE",
    }]);
  }

  async emitTurnCompleted(turnId: string): Promise<void> {
    this.lifecycleSnapshot = {
      availability: "active",
      phase: "idle",
      currentTurn: { kind: "NONE" },
    };
    await this.emit([{
      runId: this.runId,
      eventType: AgentRunEventType.TURN_COMPLETED,
      payload: { turn_id: turnId, turnId },
      statusHint: "IDLE",
    }]);
  }

  private async emit(events: readonly AgentRunEvent[]): Promise<void> {
    for (const listener of this.listeners) {
      await listener(events);
    }
  }
}

const buildAgentRun = (backend: ScriptedAgentRunBackend): AgentRun =>
  new AgentRun({ executionProfileKind: "general", providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch },
    context: backend.getContext(),
    backend,
  });

const buildMetadata = (runId: string): AgentRunMetadata => ({
  runId,
  agentDefinitionId: "agent-def-e2e",
  workspaceRootPath: "/tmp/autobyteus-e2e-workspace",
  memoryDir: `/tmp/autobyteus-e2e-memory/${runId}`,
  llmModelIdentifier: "e2e-model",
  llmConfig: null,
  autoExecuteTools: false,
  runtimeKind: RuntimeKind.CODEX_APP_SERVER,
  platformAgentRunId: `platform-${runId}`,
  lastKnownStatus: "ACTIVE",
  activationState: "ACTIVATED",
  preparedAt: null,
  preparedExpiresAt: null,
  applicationExecutionContext: null,
  archivedAt: null,
});

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitForOpen = (socket: WebSocket, timeoutMs = 2_000): Promise<void> =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out waiting for websocket open")), timeoutMs);
    socket.once("open", () => {
      clearTimeout(timer);
      resolve();
    });
    socket.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });

const captureMessages = (socket: WebSocket): WsMessage[] => {
  const messages: WsMessage[] = [];
  socket.on("message", (data) => {
    // autobyteus-461 SR-087: frames carry their place in the run's sequence (`sequence`, for the client's ordering);
    // this test reads what each frame says, so the number is set aside.
    const { sequence: _sequence, ...frame } = JSON.parse(data.toString()) as WsMessage & { sequence?: number };
    messages.push(frame as WsMessage);
  });
  return messages;
};

const waitForCondition = async (fn: () => boolean, label: string, timeoutMs = 2_000): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (fn()) {
      return;
    }
    await wait(10);
  }
  throw new Error(`Timed out waiting for ${label}`);
};

const waitForMessageAfter = async (
  messages: WsMessage[],
  startIndex: number,
  predicate: (message: WsMessage) => boolean,
  label: string,
  timeoutMs = 2_000,
): Promise<WsMessage> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const match = messages.slice(startIndex).find(predicate);
    if (match) {
      return match;
    }
    await wait(10);
  }
  const preview = messages
    .slice(startIndex)
    .map((message) => `${message.type}:${JSON.stringify(message.payload)}`)
    .join(" | ");
  throw new Error(`Timed out waiting for ${label}; preview=${preview}`);
};

const waitForBufferedMessage = async (
  messages: WsMessage[],
  index: number,
  timeoutMs = 2_000,
): Promise<WsMessage> => {
  await waitForCondition(() => Boolean(messages[index]), `message at index ${String(index)}`, timeoutMs);
  return messages[index]!;
};

const statusValuesAfter = (messages: WsMessage[], startIndex: number): unknown[] =>
  messages
    .slice(startIndex)
    .filter((message) => message.type === "AGENT_STATUS")
    .map((message) => message.payload.status);

const sendCommand = (content: string, messageId: string) => ({
  type: "SEND_MESSAGE",
  payload: {
    content,
    message_id: messageId,
    dedupe_key: `agent_run_input:e2e:${messageId}`,
  },
});

const startHarness = async (input: {
  runId: string;
  initialRun: AgentRun;
  restoreRun: () => Promise<AgentRun>;
}) => {
  // Production attaches a stream sequence to every AgentRun as it activates (autobyteus-461 SR-089); these hand-built
  // runs get theirs when they become active here.
  const sequences = new AgentStreamSequences();
  const detachers: Array<() => void> = [];
  const activate = (run: AgentRun) => { detachers.push(sequences.attachToRun(run, { whenPersisted: async () => undefined })); return run; };
  const activeRuns = new Map<string, AgentRun>([[input.runId, activate(input.initialRun)]]);
  const metadataByRunId = new Map<string, AgentRunMetadata>([[input.runId, buildMetadata(input.runId)]]);

  const getActiveRun = (runId: string): AgentRun | null => {
    const activeRun = activeRuns.get(runId) ?? null;
    if (!activeRun) {
      return null;
    }
    if (!activeRun.isActive()) {
      activeRuns.delete(runId);
      return null;
    }
    return activeRun;
  };

  const agentRunService = {
    getAgentRun: vi.fn((runId: string) => getActiveRun(runId)),
    getRunMetadata: vi.fn(async (runId: string) => metadataByRunId.get(runId) ?? null),
    restoreAgentRun: vi.fn(async (runId: string) => {
      const run = activate(await input.restoreRun());
      activeRuns.set(runId, run);
      return { run, metadata: metadataByRunId.get(runId)! };
    }),
    resolveCommandReadyAgentRun: vi.fn(async (runId: string) => {
      const active = getActiveRun(runId);
      if (active) return active;
      const run = activate(await input.restoreRun());
      activeRuns.set(runId, run);
      return run;
    }),
    activatePreparedRun: vi.fn(async () => {
      throw new Error("Prepared activation is not used by this e2e scenario.");
    }),
    recordRunActivity: vi.fn(async (run: AgentRun, activity: { lastKnownStatus?: "ACTIVE" | "IDLE" | "ERROR" | "TERMINATED" }) => {
      const metadata = metadataByRunId.get(run.runId);
      if (metadata) {
        metadataByRunId.set(run.runId, {
          ...metadata,
          lastKnownStatus: activity.lastKnownStatus ?? "ACTIVE",
          platformAgentRunId: run.getPlatformAgentRunId() ?? metadata.platformAgentRunId,
        });
      }
    }),
  };

  const registry = new AgentRunCommandRegistry();
  const overlayStore = new AgentRunCommandStatusOverlayStore();
  const broadcaster = new AgentStreamBroadcaster();
  const projectionService = new AgentRunStatusProjectionService({
    agentRunManager: { getActiveRun } as any,
    metadataService: {
      readMetadata: async (runId: string) => metadataByRunId.get(runId) ?? null,
    },
    overlayStore,
    commandRegistry: registry,
  });
  const commandCoordinator = new AgentRunCommandCoordinator({ standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
    agentRunService: agentRunService as any,
    registry,
    overlayStore,
    projectionService,
    broadcaster,
  });
  const handler = new AgentStreamHandler(
    new AgentSessionManager(),
    agentRunService as any,
    broadcaster,
    commandCoordinator,
    projectionService,
    null,
    sequences,
    async () => ({ replay: [], earlier: null }), undefined, NO_APPLICATION_RUN_VISIBILITY, NO_CONTINUE_TURN);

  const app = fastify();
  await app.register(websocket);
  await registerAgentWebsocket(
    app,
    handler,
    {
      connect: async () => null,
      handleMessage: async () => {},
      disconnect: async () => {},
    } as any,
    {} as never,
    {} as never,
  );
  const address = await app.listen({ port: 0, host: "127.0.0.1" });
  const url = new URL(address);

  return {
    app,
    baseUrl: `ws://${url.hostname}:${url.port}`,
    activeRuns,
    agentRunService,
    overlayStore,
  };
};

const openAgentSocket = async (baseUrl: string, runId: string): Promise<{ socket: WebSocket; messages: WsMessage[] }> => {
  const socket = new WebSocket(`${baseUrl}/ws/agent/${runId}`);
  const messages = captureMessages(socket);
  await waitForOpen(socket);
  return { socket, messages };
};

describe("Agent command-correlated status overlay e2e", () => {
  it("preserves offline -> initializing -> running when a stopped standalone run restores with an already-running snapshot", async () => {
    const runId = "agent-command-status-e2e";
    const firstPost = deferred<{ accepted: true; turnId: string }>();
    const restoredPost = deferred<{ accepted: true; turnId: string }>();
    const restoreReady = deferred<AgentRun>();

    const firstBackend = new ScriptedAgentRunBackend(runId, {
      initialStatus: "idle",
      postUserMessage: async () => firstPost.promise,
    });
    const restoredBackend = new ScriptedAgentRunBackend(runId, {
      initialStatus: "running",
      initialTurnId: "turn-restored",
      postUserMessage: async () => restoredPost.promise,
    });

    const harness = await startHarness({
      runId,
      initialRun: buildAgentRun(firstBackend),
      restoreRun: async () => restoreReady.promise,
    });
    let firstSocket: WebSocket | null = null;
    let secondSocket: WebSocket | null = null;

    try {
      const firstConnection = await openAgentSocket(harness.baseUrl, runId);
      firstSocket = firstConnection.socket;
      const firstMessages = firstConnection.messages;
      expect(await waitForBufferedMessage(firstMessages, 0)).toMatchObject({
        type: "CONNECTED",
        payload: { agent_id: runId },
      });
      expect(await waitForBufferedMessage(firstMessages, 1)).toEqual({
        type: "AGENT_STATUS",
        payload: { status: "idle", agent_id: runId, recoverableBlock: null, background_tasks_running: 0, last_turn_failed: false },
      });

      const firstSendStart = firstMessages.length;
      firstSocket.send(JSON.stringify(sendCommand("start the first turn", "msg-first")));
      expect(
        await waitForMessageAfter(
          firstMessages,
          firstSendStart,
          (message) => message.type === "AGENT_STATUS" && message.payload.status === "initializing",
          "first initializing status",
        ),
      ).toEqual({
        type: "AGENT_STATUS",
        payload: { status: "initializing", agent_id: runId, recoverableBlock: null, background_tasks_running: 0, last_turn_failed: false },
      });
      await firstBackend.emitTurnStarted("turn-first");
      await waitForMessageAfter(
        firstMessages,
        firstSendStart,
        (message) => message.type === "AGENT_STATUS" && message.payload.status === "running",
        "first running status",
      );
      firstPost.resolve({ accepted: true, turnId: "turn-first" });
      await waitForMessageAfter(
        firstMessages,
        firstSendStart,
        (message) => message.type === "AGENT_COMMAND_ACK" && message.payload.message_id === "msg-first",
        "first command ACK",
      );
      await firstBackend.emitTurnCompleted("turn-first");
      await waitForMessageAfter(
        firstMessages,
        firstSendStart,
        (message) => message.type === "AGENT_STATUS" && message.payload.status === "idle",
        "first idle status",
      );

      firstSocket.close();
      firstSocket = null;
      firstBackend.active = false;
      harness.activeRuns.delete(runId);

      const secondConnection = await openAgentSocket(harness.baseUrl, runId);
      secondSocket = secondConnection.socket;
      const secondMessages = secondConnection.messages;
      expect(await waitForBufferedMessage(secondMessages, 0)).toMatchObject({
        type: "CONNECTED",
        payload: { agent_id: runId },
      });
      expect(await waitForBufferedMessage(secondMessages, 1)).toEqual({
        type: "AGENT_STATUS",
        payload: { status: "offline", agent_id: runId, recoverableBlock: null, background_tasks_running: 0, last_turn_failed: false },
      });
      expect(harness.agentRunService.restoreAgentRun).not.toHaveBeenCalled();

      const restoredSendStart = secondMessages.length;
      secondSocket.send(JSON.stringify(sendCommand("resume after process stop", "msg-restored")));
      expect(
        await waitForMessageAfter(
          secondMessages,
          restoredSendStart,
          (message) => message.type === "AGENT_STATUS" && message.payload.status === "initializing",
          "restored initializing status before restore resolves",
        ),
      ).toEqual({
        type: "AGENT_STATUS",
        payload: { status: "initializing", agent_id: runId, recoverableBlock: null, background_tasks_running: 0, last_turn_failed: false },
      });
      expect(harness.agentRunService.resolveCommandReadyAgentRun).toHaveBeenCalledWith(runId);

      restoreReady.resolve(buildAgentRun(restoredBackend));
      await waitForCondition(
        () => restoredBackend.messages.length === 1,
        "restored runtime to receive the SEND_MESSAGE command",
      );
      await wait(30);

      expect(statusValuesAfter(secondMessages, restoredSendStart)).toEqual(["initializing"]);
      expect(harness.overlayStore.getOverlay(runId)).toBeNull();

      await restoredBackend.emitTurnStarted("turn-restored");
      expect(
        await waitForMessageAfter(
          secondMessages,
          restoredSendStart,
          (message) => message.type === "AGENT_STATUS" && message.payload.status === "running",
          "canonical running status after command-correlated TURN_STARTED",
        ),
      ).toMatchObject({
        type: "AGENT_STATUS",
        payload: { status: "running", agent_id: runId },
      });
      expect(statusValuesAfter(secondMessages, restoredSendStart).slice(0, 2)).toEqual([
        "initializing",
        "running",
      ]);
      restoredPost.resolve({ accepted: true, turnId: "turn-restored" });
      const restoredAck = await waitForMessageAfter(
        secondMessages,
        restoredSendStart,
        (message) => message.type === "AGENT_COMMAND_ACK" && message.payload.message_id === "msg-restored",
        "restored command ACK",
      );
      expect(restoredAck.payload).toMatchObject({
        command_type: "SEND_MESSAGE",
        run_id: runId,
        message_id: "msg-restored",
        state: "accepted",
        accepted: true,
        duplicate: false,
        status: { status: "running", agent_id: runId },
      });
      expect(harness.overlayStore.getOverlay(runId)).toBeNull();
    } finally {
      firstSocket?.close();
      secondSocket?.close();
      await harness.app.close();
    }
  });
});
