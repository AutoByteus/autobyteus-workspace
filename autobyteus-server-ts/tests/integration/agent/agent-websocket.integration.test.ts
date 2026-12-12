import { NO_APPLICATION_RUN_VISIBILITY, NO_CONTINUE_TURN } from "../../helpers/run-routing-fakes.js";
import fastify from "fastify";
import websocket from "@fastify/websocket";
import { describe, expect, it, vi } from "vitest";
import WebSocket from "ws";
import { AgentInputUserMessage } from "autobyteus-ts";
import { AgentRunEventType, type AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import { AgentCreationError } from "../../../src/agent-execution/errors.js";
import { AgentRunCommandCoordinator } from "../../../src/agent-execution/services/agent-run-command-coordinator.js";
import { AgentRunCommandRegistry } from "../../../src/agent-execution/services/agent-run-command-registry.js";
import { AgentRunCommandStatusOverlayStore } from "../../../src/agent-execution/services/agent-run-command-status-overlay-store.js";
import { AgentRunStatusProjectionService } from "../../../src/agent-execution/services/agent-run-status-projection-service.js";
import { AgentStreamHandler } from "../../../src/services/agent-streaming/agent-stream-handler.js";
import { AgentStreamBroadcaster } from "../../../src/services/agent-streaming/agent-stream-broadcaster.js";
import { AgentSessionManager } from "../../../src/services/agent-streaming/agent-session-manager.js";
import { registerAgentWebsocket } from "../../../src/api/websocket/agent.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import type { AgentRunMetadata } from "../../../src/run-history/store/agent-run-metadata-types.js";
import { lazyAgentStreamSequences } from "../../helpers/agent-stream-sequence-fixture.js";
import { NO_ELIGIBLE_STANDALONE_RUNS } from "../../helpers/explicit-host-collaborators.js";

class FakeRuntimeRun {
  readonly runtimeKind = RuntimeKind.CODEX_APP_SERVER;
  readonly isActive = () => true;
  readonly messages: AgentInputUserMessage[] = [];
  readonly approvals: Array<{ invocationId: string; approved: boolean; reason: string | null }> = [];
  interruptCalls = 0;
  private readonly listeners = new Set<(event: AgentRunEvent) => void>();
  private snapshot: {
    status: "offline" | "initializing" | "idle" | "running" | "error";
    background_tasks_running: number;
    last_turn_failed: boolean;
    agent_id: string;
    recoverableBlock: null;
  };

  constructor(
    readonly runId: string,
    options: {
      initialStatus?: "offline" | "initializing" | "idle" | "running" | "error";
      postUserMessage?: (message: AgentInputUserMessage) => Promise<{ accepted: boolean; turnId?: string | null; message?: string | null }>;
    } = {},
  ) {
    this.snapshot = {
      status: options.initialStatus ?? "running",
      background_tasks_running: 0,
      last_turn_failed: false,
      agent_id: runId,
      recoverableBlock: null,
    };
    if (options.postUserMessage) {
      this.postUserMessage = vi.fn(async (message: AgentInputUserMessage) => {
        this.messages.push(message);
        const result = await options.postUserMessage!(message);
        if (result.accepted) {
          this.setStatus("running");
        }
        return result;
      });
    }
  }

  getPlatformAgentRunId(): string {
    return `platform-${this.runId}`;
  }

  getStatusSnapshot() {
    return this.snapshot;
  }

  getInputStateSnapshot() {
    return { run_instance_id: `${this.runId}-instance`, revision: 0, entries: [], recoverableBlock: null };
  }

  setStatus(status: "offline" | "initializing" | "idle" | "running" | "error"): void {
    this.snapshot = {
      status,
      background_tasks_running: 0,
      last_turn_failed: false,
      agent_id: this.runId,
      recoverableBlock: null,
    };
  }

  subscribeToEvents(listener: (event: AgentRunEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(event: AgentRunEvent): void {
    if (event.eventType === AgentRunEventType.AGENT_STATUS) {
      const payload = event.payload as { status?: unknown };
      if (
        payload.status === "offline" ||
        payload.status === "initializing" ||
        payload.status === "idle" ||
        payload.status === "running" ||
        payload.status === "error"
      ) {
        this.setStatus(payload.status);
      }
    }
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  postUserMessage = vi.fn(async (message: AgentInputUserMessage) => {
    this.messages.push(message);
    this.setStatus("running");
    return { accepted: true, turnId: `turn-${this.messages.length}` };
  });

  approveToolInvocation = vi.fn(async (invocationId: string, approved: boolean, reason?: string | null) => {
    this.approvals.push({ invocationId, approved, reason: reason ?? null });
    return { accepted: true };
  });

  interrupt = vi.fn(async () => {
    this.interruptCalls += 1;
    return { accepted: true };
  });
}

type WsMessage = {
  type: string;
  payload: Record<string, unknown>;
};

const buildMetadata = (runId: string, overrides: Partial<AgentRunMetadata> = {}): AgentRunMetadata => ({
  runId,
  agentDefinitionId: "agent-def-1",
  workspaceRootPath: "/tmp/workspace-one",
  memoryDir: `/tmp/autobyteus-test-memory/agents/${runId}`,
  llmModelIdentifier: "model-1",
  llmConfig: null,
  autoExecuteTools: false,
  runtimeKind: RuntimeKind.CODEX_APP_SERVER,
  platformAgentRunId: "platform-existing",
  lastKnownStatus: "IDLE",
  activationState: "ACTIVATED",
  preparedAt: null,
  preparedExpiresAt: null,
  applicationExecutionContext: null,
  archivedAt: null,
  ...overrides,
});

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
    messages.push(JSON.parse(data.toString()) as WsMessage);
  });
  return messages;
};

const waitForBufferedMessage = async (
  messages: WsMessage[],
  index: number,
  timeoutMs = 2_000,
): Promise<WsMessage> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const message = messages[index];
    if (message) {
      return message;
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(`Timed out waiting for websocket message at index ${String(index)}`);
};

const waitForMessageMatching = async (
  messages: WsMessage[],
  predicate: (message: WsMessage) => boolean,
  startIndex = 0,
  timeoutMs = 2_000,
): Promise<WsMessage> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const match = messages.slice(startIndex).find(predicate);
    if (match) {
      return match;
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("Timed out waiting for matching websocket message");
};

const waitForCondition = async (fn: () => boolean, timeoutMs = 2_000): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (fn()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("Timed out waiting for condition");
};

const createSendCommand = (content: string, messageId: string) => ({
  type: "SEND_MESSAGE",
  payload: {
    content,
    context_file_paths: ["/tmp/note.txt"],
    image_urls: ["https://example.com/cat.png"],
    message_id: messageId,
    dedupe_key: `agent_run_input:agent-e2e:${messageId}`,
  },
});

const startAgentWsHarness = async (options: {
  runId: string;
  activeRun?: FakeRuntimeRun | null;
  metadata?: AgentRunMetadata | null;
  restoreAgentRun?: ReturnType<typeof vi.fn>;
  activatePreparedRun?: ReturnType<typeof vi.fn>;
}) => {
  const activeRuns = new Map<string, FakeRuntimeRun>();
  if (options.activeRun) {
    activeRuns.set(options.runId, options.activeRun);
  }
  const metadataByRunId = new Map<string, AgentRunMetadata>();
  if (options.metadata) {
    metadataByRunId.set(options.runId, options.metadata);
  }
  const recordActivities: Array<{ runId: string; summary?: string | null }> = [];
  const restoreAgentRun = options.restoreAgentRun ?? vi.fn(async (runId: string) => {
    const restored = new FakeRuntimeRun(runId, { initialStatus: "idle" });
    activeRuns.set(runId, restored);
    return { run: restored, metadata: metadataByRunId.get(runId) ?? buildMetadata(runId) };
  });
  const activatePreparedRun = options.activatePreparedRun ?? vi.fn(async (runId: string) => {
    const activated = new FakeRuntimeRun(runId, { initialStatus: "idle" });
    activeRuns.set(runId, activated);
    return activated;
  });
  const resolveCommandReadyAgentRun = vi.fn(async (runId: string) => {
    const activeRun = activeRuns.get(runId);
    if (activeRun) {
      return activeRun;
    }
    const metadata = metadataByRunId.get(runId);
    if (!metadata) {
      throw new Error(`Agent run '${runId}' was not found.`);
    }
    // Activation and restore publish the run in the AgentRunManager, which the status projection reads.
    const run = metadata.activationState === "PREPARED"
      ? await activatePreparedRun(runId)
      : (await restoreAgentRun(runId)).run;
    activeRuns.set(runId, run);
    return run;
  });
  const agentRunService = {
    getAgentRun: vi.fn((runId: string) => activeRuns.get(runId) ?? null),
    getRunMetadata: vi.fn(async (runId: string) => metadataByRunId.get(runId) ?? null),
    restoreAgentRun,
    activatePreparedRun,
    resolveCommandReadyAgentRun,
    recordRunActivity: vi.fn(async (run: { runId: string }, activity: { summary?: string | null }) => {
      recordActivities.push({ runId: run.runId, summary: activity.summary });
    }),
  };
  const registry = new AgentRunCommandRegistry();
  const overlayStore = new AgentRunCommandStatusOverlayStore();
  const broadcaster = new AgentStreamBroadcaster();
  const projectionService = new AgentRunStatusProjectionService({
    agentRunManager: {
      getActiveRun: (runId: string) => activeRuns.get(runId) ?? null,
    } as any,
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
  // Each run's own stream sequence (SR-087), attached to the run the service returns.
  const stream = lazyAgentStreamSequences((runId) => agentRunService.getAgentRun(runId));
  const handler = new AgentStreamHandler(
    new AgentSessionManager(),
    agentRunService as any,
    broadcaster,
    commandCoordinator,
    projectionService,
    null,
    stream.sequences,
    stream.readWindow, undefined, NO_APPLICATION_RUN_VISIBILITY, NO_CONTINUE_TURN);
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
    metadataByRunId,
    recordActivities,
    agentRunService,
    registry,
    overlayStore,
  };
};

describe("Agent websocket backend-owned command lifecycle integration", () => {
  it("connects to an inactive identity without restore, then publishes initializing before slow restore and SEND_MESSAGE ACK", async () => {
    const runId = "agent-e2e";
    const metadata = buildMetadata(runId);
    const restoredRun = new FakeRuntimeRun(runId, { initialStatus: "idle" });
    let resolveRestore!: (value: { run: FakeRuntimeRun; metadata: AgentRunMetadata }) => void;
    const restorePromise = new Promise<{ run: FakeRuntimeRun; metadata: AgentRunMetadata }>((resolve) => {
      resolveRestore = resolve;
    });
    const restoreAgentRun = vi.fn(() => restorePromise);
    const harness = await startAgentWsHarness({ runId, metadata, restoreAgentRun });
    const socket = new WebSocket(`${harness.baseUrl}/ws/agent/${runId}`);
    const messages = captureMessages(socket);
    try {
      await waitForOpen(socket);
      expect(await waitForBufferedMessage(messages, 0)).toMatchObject({
        type: "CONNECTED",
        payload: { agent_id: runId },
      });
      expect(await waitForBufferedMessage(messages, 1)).toEqual({
        type: "AGENT_STATUS",
        payload: { status: "offline", background_tasks_running: 0, last_turn_failed: false, agent_id: runId, recoverableBlock: null },
      });
      expect(restoreAgentRun).not.toHaveBeenCalled();

      socket.send(JSON.stringify(createSendCommand("hello after restore", "msg-restore-1")));
      const initializing = await waitForMessageMatching(
        messages,
        (message) => message.type === "AGENT_STATUS" && message.payload.status === "initializing",
        2,
      );
      expect(initializing).toEqual({
        type: "AGENT_STATUS",
        payload: { status: "initializing", background_tasks_running: 0, last_turn_failed: false, agent_id: runId, recoverableBlock: null },
      });
      expect(restoreAgentRun).toHaveBeenCalledWith(runId);
      expect(restoredRun.messages).toHaveLength(0);

      resolveRestore({ run: restoredRun, metadata });
      const ack = await waitForMessageMatching(
        messages,
        (message) => message.type === "AGENT_COMMAND_ACK" && message.payload.message_id === "msg-restore-1",
        2,
      );
      expect(ack.payload).toMatchObject({
        command_type: "SEND_MESSAGE",
        run_id: runId,
        message_id: "msg-restore-1",
        dedupe_key: "agent_run_input:agent-e2e:msg-restore-1",
        state: "accepted",
        accepted: true,
        duplicate: false,
        status: { status: "running", agent_id: runId },
      });
      expect(restoredRun.messages).toHaveLength(1);
      expect(restoredRun.messages[0].content).toBe("hello after restore");
      expect(restoredRun.messages[0].metadata).toMatchObject({
        message_id: "msg-restore-1",
        dedupe_key: "agent_run_input:agent-e2e:msg-restore-1",
      });
      expect(restoredRun.messages[0].contextFiles?.map((file) => file.toDict())).toEqual([
        expect.objectContaining({ uri: "/tmp/note.txt" }),
        expect.objectContaining({ uri: "https://example.com/cat.png", file_type: "image" }),
      ]);

      const canonicalRunningStart = messages.length;
      restoredRun.emit({
        runId,
        eventType: AgentRunEventType.AGENT_STATUS,
        payload: { status: "running", agent_id: runId },
        statusHint: "ACTIVE",
      });
      const running = await waitForMessageMatching(
        messages,
        (message) => message.type === "AGENT_STATUS" && message.payload.status === "running",
        canonicalRunningStart,
      );
      expect(running.payload).toMatchObject({ status: "running", agent_id: runId });
      expect(harness.overlayStore.getOverlay(runId)).toBeNull();
    } finally {
      socket.close();
      await harness.app.close();
    }
  });

  it("does not downgrade an already-running standalone send to initializing", async () => {
    const runId = "agent-e2e";
    const activeRun = new FakeRuntimeRun(runId, { initialStatus: "running" });
    const harness = await startAgentWsHarness({ runId, activeRun, metadata: buildMetadata(runId) });
    const socket = new WebSocket(`${harness.baseUrl}/ws/agent/${runId}`);
    const messages = captureMessages(socket);
    try {
      await waitForOpen(socket);
      await waitForBufferedMessage(messages, 0); // CONNECTED
      expect(await waitForBufferedMessage(messages, 1)).toEqual({
        type: "AGENT_STATUS",
        payload: { status: "running", background_tasks_running: 0, last_turn_failed: false, agent_id: runId, recoverableBlock: null },
      });

      socket.send(JSON.stringify(createSendCommand("hello while running", "msg-running-1")));
      const ack = await waitForMessageMatching(
        messages,
        (message) => message.type === "AGENT_COMMAND_ACK" && message.payload.message_id === "msg-running-1",
        2,
      );
      expect(ack.payload).toMatchObject({
        state: "accepted",
        accepted: true,
        status: { status: "running", agent_id: runId },
      });
      expect(messages.slice(2)).not.toContainEqual({
        type: "AGENT_STATUS",
        payload: { status: "initializing", background_tasks_running: 0, last_turn_failed: false, agent_id: runId, recoverableBlock: null },
      });
      expect(activeRun.messages).toHaveLength(1);
      expect(harness.agentRunService.restoreAgentRun).not.toHaveBeenCalled();
      expect(harness.agentRunService.activatePreparedRun).not.toHaveBeenCalled();
    } finally {
      socket.close();
      await harness.app.close();
    }
  });

  it("activates a prepared identity through SEND_MESSAGE rather than websocket connect", async () => {
    const runId = "agent-e2e";
    const metadata = buildMetadata(runId, {
      activationState: "PREPARED",
      platformAgentRunId: null,
      preparedAt: "2026-05-18T00:00:00.000Z",
      preparedExpiresAt: "2026-05-19T00:00:00.000Z",
    });
    const activatedRun = new FakeRuntimeRun(runId, { initialStatus: "idle" });
    let resolveActivation!: (run: FakeRuntimeRun) => void;
    const activationPromise = new Promise<FakeRuntimeRun>((resolve) => {
      resolveActivation = resolve;
    });
    const activatePreparedRun = vi.fn(() => activationPromise);
    const harness = await startAgentWsHarness({ runId, metadata, activatePreparedRun });
    const socket = new WebSocket(`${harness.baseUrl}/ws/agent/${runId}`);
    const messages = captureMessages(socket);
    try {
      await waitForOpen(socket);
      await waitForBufferedMessage(messages, 0); // CONNECTED
      expect(await waitForBufferedMessage(messages, 1)).toEqual({
        type: "AGENT_STATUS",
        payload: { status: "offline", background_tasks_running: 0, last_turn_failed: false, agent_id: runId, recoverableBlock: null },
      });
      expect(activatePreparedRun).not.toHaveBeenCalled();

      socket.send(JSON.stringify(createSendCommand("first prepared message", "msg-prepared-1")));
      await waitForMessageMatching(
        messages,
        (message) => message.type === "AGENT_STATUS" && message.payload.status === "initializing",
        2,
      );
      expect(activatePreparedRun).toHaveBeenCalledWith(runId);
      expect(harness.agentRunService.restoreAgentRun).not.toHaveBeenCalled();

      resolveActivation(activatedRun);
      const ack = await waitForMessageMatching(
        messages,
        (message) => message.type === "AGENT_COMMAND_ACK" && message.payload.message_id === "msg-prepared-1",
        2,
      );
      expect(ack.payload).toMatchObject({ state: "accepted", accepted: true, duplicate: false });
      expect(activatedRun.messages).toHaveLength(1);
    } finally {
      socket.close();
      await harness.app.close();
    }
  });

  it("returns a duplicate ACK for the same in-flight command id and hands a different id to the run's input admission", async () => {
    // Input admission belongs to the AgentRun (1e7837929): the coordinator only deduplicates by
    // message id and no longer rejects a different id while another command is in flight.
    const runId = "agent-e2e";
    const pendingPosts: Array<(value: { accepted: true; turnId: string }) => void> = [];
    const activeRun = new FakeRuntimeRun(runId, {
      initialStatus: "running",
      postUserMessage: async () => new Promise((resolve) => {
        pendingPosts.push(resolve);
      }),
    });
    const harness = await startAgentWsHarness({ runId, activeRun, metadata: buildMetadata(runId) });
    const socket = new WebSocket(`${harness.baseUrl}/ws/agent/${runId}`);
    const messages = captureMessages(socket);
    try {
      await waitForOpen(socket);
      await waitForBufferedMessage(messages, 0);
      await waitForBufferedMessage(messages, 1);

      socket.send(JSON.stringify(createSendCommand("first", "msg-busy-1")));
      await waitForCondition(() => activeRun.messages.length === 1);
      socket.send(JSON.stringify(createSendCommand("duplicate", "msg-busy-1")));
      socket.send(JSON.stringify(createSendCommand("second", "msg-busy-2")));

      const duplicateAck = await waitForMessageMatching(
        messages,
        (message) => message.type === "AGENT_COMMAND_ACK" && message.payload.message_id === "msg-busy-1" && message.payload.duplicate === true,
        2,
      );
      expect(duplicateAck.payload).toMatchObject({
        state: "duplicate_in_progress",
        accepted: true,
        duplicate: true,
      });

      await waitForCondition(() => activeRun.messages.length === 2);
      expect(activeRun.messages.map((message) => message.content)).toEqual(["first", "second"]);

      pendingPosts[0]!({ accepted: true, turnId: "turn-busy-1" });
      pendingPosts[1]!({ accepted: true, turnId: "turn-busy-2" });
      for (const messageId of ["msg-busy-1", "msg-busy-2"]) {
        const acceptedAck = await waitForMessageMatching(
          messages,
          (message) => message.type === "AGENT_COMMAND_ACK" && message.payload.message_id === messageId && message.payload.duplicate === false,
          2,
        );
        expect(acceptedAck.payload).toMatchObject({
          state: "accepted",
          accepted: true,
          duplicate: false,
        });
      }
      expect(activeRun.messages).toHaveLength(2);
    } finally {
      socket.close();
      await harness.app.close();
    }
  });

  it("publishes error status and failed ACK when prepared activation fails", async () => {
    const runId = "agent-e2e";
    const privateFailure = new Error("private stale-link target diagnostic");
    const genericFailure = new AgentCreationError(`Failed to prepare agent run '${runId}'.`);
    genericFailure.cause = privateFailure;
    const metadata = buildMetadata(runId, {
      activationState: "PREPARED",
      platformAgentRunId: null,
      preparedAt: "2026-05-18T00:00:00.000Z",
      preparedExpiresAt: "2026-05-19T00:00:00.000Z",
    });
    const activatePreparedRun = vi.fn(async () => {
      throw genericFailure;
    });
    const harness = await startAgentWsHarness({ runId, metadata, activatePreparedRun });
    const socket = new WebSocket(`${harness.baseUrl}/ws/agent/${runId}`);
    const messages = captureMessages(socket);
    try {
      await waitForOpen(socket);
      await waitForBufferedMessage(messages, 0);
      await waitForBufferedMessage(messages, 1);

      socket.send(JSON.stringify(createSendCommand("will fail", "msg-fail-1")));
      await waitForMessageMatching(
        messages,
        (message) => message.type === "AGENT_STATUS" && message.payload.status === "initializing",
        2,
      );
      const errorStatus = await waitForMessageMatching(
        messages,
        (message) => message.type === "AGENT_STATUS" && message.payload.status === "error",
        2,
      );
      expect(errorStatus.payload).toMatchObject({
        status: "error",
        agent_id: runId,
        error_message: `Failed to prepare agent run '${runId}'.`,
      });
      const ack = await waitForMessageMatching(
        messages,
        (message) => message.type === "AGENT_COMMAND_ACK" && message.payload.message_id === "msg-fail-1",
        2,
      );
      expect(ack.payload).toMatchObject({
        state: "failed",
        accepted: false,
        duplicate: false,
        code: "ACTIVATION_FAILED",
        message: `Failed to prepare agent run '${runId}'.`,
        status: { status: "error", agent_id: runId },
      });
      expect(JSON.stringify(messages)).not.toContain(privateFailure.message);
    } finally {
      socket.close();
      await harness.app.close();
    }
  });

  it("returns exact same-socket interrupt acknowledgements without publishing lifecycle state", async () => {
    const runId = "agent-interrupt-ack";
    const activeRun = new FakeRuntimeRun(runId, { initialStatus: "running" });
    // A Stop that finds no active turn is nothing to stop, so accepted (autobyteus-533 REQ-001); a real refusal fails.
    (activeRun.interrupt as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce({ accepted: true })
      .mockResolvedValueOnce({
        accepted: false,
        code: "NO_ACTIVE_TURN",
        message: "The provider has no active turn to interrupt.",
      })
      .mockResolvedValueOnce({
        accepted: false,
        code: "RUNTIME_COMMAND_FAILED",
        message: "The provider could not interrupt the turn.",
      });
    const harness = await startAgentWsHarness({ runId, activeRun, metadata: buildMetadata(runId) });
    const socket = new WebSocket(`${harness.baseUrl}/ws/agent/${runId}`);
    const messages = captureMessages(socket);
    try {
      await waitForOpen(socket);
      await waitForBufferedMessage(messages, 0);
      await waitForBufferedMessage(messages, 1);

      socket.send(JSON.stringify({
        type: "INTERRUPT_GENERATION",
        payload: { command_id: "client_interrupt_accept" },
      }));
      const accepted = await waitForMessageMatching(
        messages,
        (message) =>
          message.type === "AGENT_COMMAND_ACK" &&
          message.payload.command_id === "client_interrupt_accept",
        2,
      );
      expect(accepted.payload).toEqual({
        command_type: "INTERRUPT_GENERATION",
        command_id: "client_interrupt_accept",
        state: "accepted",
        target: { target_kind: "standalone_run", run_id: runId },
      });

      socket.send(JSON.stringify({
        type: "INTERRUPT_GENERATION",
        payload: { command_id: "client_interrupt_no_turn" },
      }));
      const nothingToStop = await waitForMessageMatching(
        messages,
        (message) =>
          message.type === "AGENT_COMMAND_ACK" &&
          message.payload.command_id === "client_interrupt_no_turn",
        3,
      );
      expect(nothingToStop.payload).toEqual({
        command_type: "INTERRUPT_GENERATION",
        command_id: "client_interrupt_no_turn",
        state: "accepted",
        target: { target_kind: "standalone_run", run_id: runId },
      });

      socket.send(JSON.stringify({
        type: "INTERRUPT_GENERATION",
        payload: { command_id: "client_interrupt_provider_reject" },
      }));
      const failed = await waitForMessageMatching(
        messages,
        (message) =>
          message.type === "AGENT_COMMAND_ACK" &&
          message.payload.command_id === "client_interrupt_provider_reject",
        4,
      );
      expect(failed.payload).toEqual({
        command_type: "INTERRUPT_GENERATION",
        command_id: "client_interrupt_provider_reject",
        state: "failed",
        code: "RUNTIME_COMMAND_FAILED",
        message: "The provider could not interrupt the turn.",
        target: { target_kind: "standalone_run", run_id: runId },
      });
      expect(activeRun.interrupt).toHaveBeenCalledTimes(3);
      expect(messages.slice(2).some((message) => message.type === "AGENT_STATUS")).toBe(false);
      expect(activeRun.getStatusSnapshot()).toEqual({ status: "running", background_tasks_running: 0, last_turn_failed: false, agent_id: runId, recoverableBlock: null });
    } finally {
      socket.close();
      await harness.app.close();
    }
  });

  it("keeps non-SEND commands active-only after identity-only connect", async () => {
    const runId = "agent-e2e";
    const metadata = buildMetadata(runId);
    const harness = await startAgentWsHarness({ runId, metadata });
    const socket = new WebSocket(`${harness.baseUrl}/ws/agent/${runId}`);
    const messages = captureMessages(socket);
    try {
      await waitForOpen(socket);
      await waitForBufferedMessage(messages, 0);
      await waitForBufferedMessage(messages, 1);
      socket.send(JSON.stringify({
        type: "INTERRUPT_GENERATION",
        payload: { command_id: "client_interrupt_inactive" },
      }));
      const ack = await waitForMessageMatching(
        messages,
        (message) =>
          message.type === "AGENT_COMMAND_ACK" &&
          message.payload.command_id === "client_interrupt_inactive",
        2,
      );

      expect(harness.agentRunService.restoreAgentRun).not.toHaveBeenCalled();
      expect(harness.agentRunService.activatePreparedRun).not.toHaveBeenCalled();
      expect(ack.payload).toEqual({
        command_type: "INTERRUPT_GENERATION",
        command_id: "client_interrupt_inactive",
        state: "accepted",
        target: { target_kind: "standalone_run", run_id: runId },
      });
      // CONNECTED, the status, the stopped run's stored snapshot (SR-087) and the ACK.
      expect(messages.map((message) => message.type).sort()).toEqual(
        ["AGENT_COMMAND_ACK", "AGENT_STATUS", "AGENT_STREAM_SNAPSHOT", "CONNECTED"]);
    } finally {
      socket.close();
      await harness.app.close();
    }
  });

  it("returns SESSION_NOT_READY when command arrives before connect handshake", async () => {
    const delayedHandler = {
      connect: async () => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return "session-late";
      },
      handleMessage: async () => {},
      disconnect: async () => {},
    } as unknown as Parameters<typeof registerAgentWebsocket>[1];

    const app = fastify();
    await app.register(websocket);
    await registerAgentWebsocket(
      app,
      delayedHandler,
      {
        connect: async () => null,
        handleMessage: async () => {},
        disconnect: async () => {},
      } as unknown as Parameters<typeof registerAgentWebsocket>[2],
      {} as never,
      {} as never,
    );

    const address = await app.listen({ port: 0, host: "127.0.0.1" });
    const url = new URL(address);
    const socket = new WebSocket(`ws://${url.hostname}:${url.port}/ws/agent/any-agent`);
    const messages = captureMessages(socket);
    try {
      await waitForOpen(socket);

      socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { content: "too early" } }));
      const earlyResponse = await waitForBufferedMessage(messages, 0);

      expect(earlyResponse.type).toBe("ERROR");
      expect(earlyResponse.payload.code).toBe("SESSION_NOT_READY");
    } finally {
      socket.close();
      await app.close();
    }
  });
});
