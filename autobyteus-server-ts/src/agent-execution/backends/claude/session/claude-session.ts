import { getRuntimeAccounts } from "../../../../runtime-management/runtime-accounts/runtime-accounts.js";
import type { ProcessAccount, RuntimeAccountEnvironment } from "../../../../runtime-management/runtime-accounts/runtime-account-types.js";
import { RuntimeKind } from "../../../../runtime-management/runtime-kind-enum.js";
import { accountForConversation, recordConversationAccount } from "../../shared/conversation-account.js";
import { randomUUID } from "node:crypto";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import {
  logger,
  type ClaudeSessionEvent,
} from "../claude-runtime-shared.js";
import { resolveClaudeStreamChunkSessionId } from "../claude-runtime-message-normalizers.js";
import { ClaudeSessionEventName } from "../events/claude-session-event-name.js";
import { logRawClaudeSessionChunkDetails } from "../events/claude-session-event-debug.js";
import type { ClaudeRunContext } from "../backend/claude-agent-run-context.js";
import type { ClaudeSessionConfig } from "./claude-session-config.js";
import type { ClaudeProviderSessionLifecycle } from "./claude-provider-session-lifecycle.js";
import { resolveClaudeSessionQueryOptions } from "./claude-session-query-options.js";
import { buildClaudeTurnTerminalErrorEvent } from "./claude-session-output-events.js";
import { ClaudeCompactionOperationTracker, resolveClaudeCompactionCloseReason } from "./claude-compaction-operation-tracker.js";
import { formatClaudeRuntimeError, type ClaudeProcessDiagnostics } from "./claude-process-diagnostics.js";
import { ClaudeTextSegmentProjector } from "./claude-text-segment-projector.js";
import type { Billing } from "../../../../token-usage/domain/runtime-model.js";
import { claudeBillingOf, emitClaudeTokenUsageEvent } from "./claude-session-token-usage.js";
import { ClaudeCallUsageTracker } from "./claude-call-usage-tracker.js";
import { bindClaudeSelectedModel } from "./claude-selected-model-binding.js";
import { processOrderedClaudeContentBlocks } from "./claude-session-content-block-processor.js";
import { ClaudeAgentToolsMcpSessionState } from "../agent-tools-mcp/claude-agent-tools-mcp-session-state.js";
import type { ClaudeSessionDependencies, ClaudeSessionStateInput } from "./claude-session-state-input.js";
import { dispatchRuntimeEvent } from "../../shared/runtime-event-dispatch.js";
import { captureClaudeSystemInstructions } from "./claude-system-instruction-capture.js";
import { ClaudeBackgroundTaskRegistry } from "./claude-background-task-registry.js";
import {
  ClaudeTurnTracker,
  type ClaudeInputDispatch,
  type ClaudeTurnSettlement,
  type ClaudeTurnTrackerListener,
} from "./claude-turn-tracker.js";
import { ClaudeSessionProcess, type ClaudeSessionProcessOpened } from "./claude-session-process.js";
import {
  buildClaudeUserMessage,
  hasClaudeUserMessageContent,
} from "./claude-user-message-builder.js";
import { CLAUDE_BACKGROUND_TASK_NOTICE_SENDER_ID } from "../../../domain/system-task-notification-senders.js";
import { buildBackgroundTaskUpdatedPayload } from "../../../domain/agent-background-task.js";
import type { ClaudeSdkSessionBinding } from "../../../../runtime-management/claude/client/claude-sdk-session-binding.js";
import {
  CLAUDE_CANCEL_QUEUED_CAPABILITY,
  type ClaudeSdkStreamingSession,
} from "../../../../runtime-management/claude/client/claude-sdk-streaming-session.js";
import type { ClaudeSdkQueryKind, ClaudeSdkSelectedBinding } from "../../../domain/claude-sdk-usage.js";
import type { AgentBackgroundTask } from "../../../domain/agent-background-task.js";
import type { RuntimeAgentToolExposure } from "../../../shared/runtime-agent-tool-exposure.js";
import { verifyClaudeSessionResumable } from "./claude-session-resume-check.js";
import type { AgentRunTurnStartOrigin } from "../../../domain/agent-run-event-turn-id.js";
import { ToolApprovalStopReason } from "../../../domain/tool-approval-stop-reason.js";

type ClaudeSessionStatus = "OFFLINE" | "IDLE" | "RUNNING" | "ERROR";

export type ClaudeSessionInputResult =
  | Readonly<{ accepted: true; turnId: string }>
  | Readonly<{ accepted: false; code: string; message: string }>;

type ClaudeOpenProcessState = {
  session: ClaudeSdkStreamingSession;
  queryKind: ClaudeSdkQueryKind;
  selectedBinding: Promise<ClaudeSdkSelectedBinding>;
  capabilitiesChecked: boolean;
  /** How this process pays its calls, from its start message. */
  billing: Billing;
  /**
   * A `resume`-opened process restarts cumulative `modelUsage` from an unknown origin, so its
   * first emitted usage observation is marked as a series restart (SR-012). The mark is
   * consumed only when an event is actually emitted (IC-5).
   */
  seriesRestartPending: boolean;
};

const isFrameOfType = (frame: unknown, type: string, subtype?: string): boolean => {
  const payload = frame && typeof frame === "object" ? (frame as Record<string, unknown>) : null;
  return payload?.type === type && (subtype === undefined || payload.subtype === subtype);
};

/**
 * One Claude AgentRun session: a run-lifetime Claude CLI process (streaming input),
 * canonical turns derived from its stream, mid-turn input delivery, and interrupt.
 */
export class ClaudeSession {
  readonly runContext: ClaudeRunContext;
  private readonly dependencies: ClaudeSessionDependencies;
  readonly listeners: Set<(event: ClaudeSessionEvent) => void>;
  private currentStatus: ClaudeSessionStatus = "IDLE";
  private isInterruptingActiveTurn = false;
  private rawClaudeChunkSequence = 0;
  private readonly agentToolsMcpSessionState: ClaudeAgentToolsMcpSessionState;
  private readonly providerSessionLifecycle: ClaudeProviderSessionLifecycle;
  private readonly taskRegistry = new ClaudeBackgroundTaskRegistry((task) => this.emitRuntimeEvent({
    method: ClaudeSessionEventName.BACKGROUND_TASK_UPDATED, params: buildBackgroundTaskUpdatedPayload(task),
  }));
  private readonly turnTracker: ClaudeTurnTracker;
  private readonly compactionTracker = new ClaudeCompactionOperationTracker();
  private readonly callUsageTracker: ClaudeCallUsageTracker;
  private readonly process: ClaudeSessionProcess;
  private readonly interruptTasks = new Map<string, Promise<void>>();
  private textProjector: ClaudeTextSegmentProjector | null = null;
  /** The account the run works on, from its first process; it stays while that process is closed, so its last errors name it. */
  processAccount: ProcessAccount | null = null;
  private openProcess: ClaudeOpenProcessState | null = null;
  private selectedBinding: ClaudeSdkSelectedBinding;
  private closing: Promise<void> | null = null;
  private closingTurn: Promise<void> | null = null;

  constructor(input: ClaudeSessionStateInput) {
    this.runContext = input.runContext;
    this.providerSessionLifecycle = input.providerSessionLifecycle;
    this.dependencies = input.dependencies;
    this.listeners = input.listeners ?? new Set();
    this.runContext.runtimeContext.activeTurnId = null;
    this.selectedBinding = bindClaudeSelectedModel.initial(this.model);
    this.agentToolsMcpSessionState = new ClaudeAgentToolsMcpSessionState(
      input.dependencies.agentToolMcpRunSessions,
    );
    this.turnTracker = new ClaudeTurnTracker({
      runId: this.runId,
      listener: this.createTrackerListener(),
      registry: this.taskRegistry,
    });
    this.callUsageTracker = new ClaudeCallUsageTracker({
      runId: this.runId,
      getSessionId: () => this.sessionId,
      getActiveTurnId: () => this.turnTracker.activeTurnId,
      getBilling: () => this.openProcess?.billing ?? "unknown",
      readContextUsage: async () => this.openProcess?.session.readContextUsage() ?? null,
      emitEvent: (event) => this.emitRuntimeEvent(event),
    });
    this.process = new ClaudeSessionProcess({
      lifecycle: this.providerSessionLifecycle,
      beginOpenSession: (binding, diagnostics) => this.beginOpenStreamingSession(binding, diagnostics),
      onOpened: (opened) => this.handleProcessOpened(opened),
      onFrame: (frame) => this.handleFrame(frame),
      onExit: (error) => this.handleProcessExit(error),
    });
  }

  get runId(): string {
    return this.runContext.runId;
  }

  get sessionConfig(): ClaudeSessionConfig {
    return this.runContext.runtimeContext.sessionConfig;
  }

  /** Restore only (autobyteus-599, DS-003): opens the process and awaits initialization; a lost session is the typed error. */
  verifyResumable(): Promise<void> { return verifyClaudeSessionResumable(this.process, this.sessionId); }

  get sessionId(): string {
    return this.providerSessionLifecycle.sessionId;
  }

  get hasCompletedTurn(): boolean {
    return this.runContext.runtimeContext.hasCompletedTurn;
  }

  get activeTurnId(): string | null {
    return this.turnTracker.activeTurnId;
  }

  get processState() {
    return this.process.state;
  }

  listBackgroundTasks(): readonly AgentBackgroundTask[] {
    return this.taskRegistry.list();
  }

  getStatusSnapshotSource() {
    return {
      currentStatus: this.currentStatus,
      activeTurnId: this.activeTurnId,
      isInterrupting: this.isInterruptingActiveTurn,
    };
  }

  get model(): string {
    return this.sessionConfig.model;
  }

  get workingDirectory(): string {
    return this.sessionConfig.workingDirectory;
  }

  get permissionMode(): ClaudeSessionConfig["permissionMode"] {
    return this.sessionConfig.permissionMode;
  }

  isActive(): boolean {
    return this.dependencies.isRunSessionActive();
  }

  subscribeRuntimeEvents(listener: (event: ClaudeSessionEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  releaseAgentToolsMcp(): void { this.agentToolsMcpSessionState.release(this.runId); }

  getAgentToolNames(): readonly string[] { return this.agentToolsMcpSessionState.currentToolNames(this.runContext); }
  applyToolExposure(exposure: RuntimeAgentToolExposure): readonly string[] { return this.agentToolsMcpSessionState.applyExposure(this.runContext, exposure); }

  clearRuntimeListeners(): void {
    this.listeners.clear();
  }

  emitRuntimeEvent(event: ClaudeSessionEvent): void {
    dispatchRuntimeEvent({
      listeners: this.listeners,
      event,
      onListenerError: (error) => {
        logger.warn(`Claude runtime event listener failed: ${String(error)}`);
      },
    });
  }

  /**
   * Starts a canonical turn or appends to the active one, then writes the message into the
   * live session (opening or resuming the process on first use). Failures after the input
   * is registered fail its canonical turn visibly; the input still counts as forwarded.
   */
  async submitInput(
    message: AgentInputUserMessage,
    dispatch: ClaudeInputDispatch,
  ): Promise<ClaudeSessionInputResult> {
    if (this.closing || this.closingTurn) {
      return { accepted: false, code: "CLAUDE_SESSION_CLOSED", message: `Claude run '${this.runId}' is closed.` };
    }
    if (!hasClaudeUserMessageContent(message)) {
      return { accepted: false, code: "CLAUDE_INPUT_EMPTY", message: "Claude runtime message content is required." };
    }
    const registration = this.turnTracker.registerInput(dispatch);
    if (!registration.accepted) {
      return registration;
    }
    try {
      await this.process.ensureOpen();
      const carryOver = this.taskRegistry.peekCarryOver();
      const sdkMessage = await buildClaudeUserMessage({
        uuid: registration.uuid,
        message,
        systemNotes: carryOver.notes,
      });
      if (!this.turnTracker.isSendCancelled(registration.uuid)) {
        this.process.send(sdkMessage);
        this.turnTracker.markSent(registration.uuid);
        this.taskRegistry.clearCarryOver(carryOver.taskIds);
      }
    } catch (error) {
      logger.warn(`Claude input for run '${this.runId}' failed before send: ${formatClaudeRuntimeError(error)}`);
      this.turnTracker.failInput(
        registration.uuid,
        { code: "CLAUDE_RUNTIME_TURN_FAILED", message: error instanceof Error ? error.message : String(error) },
        this.process.isOpen,
      );
    }
    return { accepted: true, turnId: registration.turnId };
  }

  async approveTool(
    invocationId: string,
    approved: boolean,
    reason: string | null = null,
  ): Promise<void> {
    await this.dependencies.toolingCoordinator.approveTool(
      this.runId,
      invocationId,
      approved,
      reason,
    );
  }

  /** Ends the current canonical turn only; the process and background tasks stay alive. */
  interrupt(turnId: string): Promise<void> {
    const existing = this.interruptTasks.get(turnId);
    if (existing) {
      return existing;
    }
    const activeTurnId = this.turnTracker.activeTurnId;
    if (activeTurnId !== turnId) {
      return Promise.reject(new Error(activeTurnId
        ? `Claude active turn is '${activeTurnId}', not '${turnId}'.`
        : `Claude run '${this.runId}' has no active turn '${turnId}' to interrupt.`));
    }
    const task = this.interruptActiveTurn(turnId).finally(() => {
      this.interruptTasks.delete(turnId);
    });
    this.interruptTasks.set(turnId, task);
    return task;
  }

  /** Bounded canonical handoff; listeners must survive this, not the physical exit. */
  closeTurnForTermination(pendingToolApprovalReason: string): Promise<void> {
    this.closingTurn ??= (async () => {
      this.dependencies.toolingCoordinator.clearPendingToolApprovals(this.runId, pendingToolApprovalReason);
      // Let resumed canUseTool callbacks flush their deny response before the transport closes.
      await Promise.resolve();
      this.turnTracker.close();
    })();
    const attempt = this.closingTurn;
    void attempt.catch(() => { if (this.closingTurn === attempt) this.closingTurn = null; });
    return attempt;
  }

  /** Canonical interrupted handoff followed by retained exact CLI/background cleanup. */
  closeProcess(pendingToolApprovalReason: string): Promise<void> {
    this.closing ??= (async () => {
      await this.closeTurnForTermination(pendingToolApprovalReason);
      this.openProcess = null;
      await this.process.close();
    })();
    const attempt = this.closing;
    void attempt.catch(() => { if (this.closing === attempt) this.closing = null; });
    return attempt;
  }

  async terminate(): Promise<void> {
    await this.dependencies.terminateRunSession();
    this.currentStatus = "OFFLINE";
    this.isInterruptingActiveTurn = false;
    this.emitRuntimeEvent({
      method: ClaudeSessionEventName.SESSION_TERMINATED,
      params: { sessionId: this.sessionId },
    });
  }

  private async interruptActiveTurn(turnId: string): Promise<void> {
    const settled = this.turnTracker.whenSettled(turnId);
    this.isInterruptingActiveTurn = true;
    this.emitRuntimeEvent({
      method: ClaudeSessionEventName.STATUS_CHANGED,
      params: { turnId },
    });
    this.dependencies.toolingCoordinator.clearPendingToolApprovals(this.runId, ToolApprovalStopReason.INTERRUPTED);
    await this.flushPendingToolApprovalResponses();
    if (this.turnTracker.activeTurnId === turnId) {
      const plan = this.turnTracker.requestInterrupt(turnId);
      if (plan.sdkInterruptRequired) {
        try {
          const outcome = await this.process.interruptAndCancelQueued();
          this.turnTracker.applyInterruptResponse(turnId, outcome.cancelled);
        } catch (error) {
          // A dead process settles the turn through the exit path.
          logger.warn(`Claude interrupt for run '${this.runId}' failed: ${formatClaudeRuntimeError(error)}`);
        }
      }
    }
    await settled;
  }

  private beginOpenStreamingSession(
    binding: ClaudeSdkSessionBinding,
    diagnostics: ClaudeProcessDiagnostics,
  ) {
    return this.dependencies.sdkClient.beginStreamingSession({ resolveOptions: () => resolveClaudeSessionQueryOptions({
      runContext: this.runContext,
      binding,
      diagnostics,
      agentToolsMcpSessionState: this.agentToolsMcpSessionState,
      toolingCoordinator: this.dependencies.toolingCoordinator,
      integrationRunAccess: this.dependencies.integrationRunAccess ?? null,
      providerRelayAccess: this.dependencies.providerRelayAccess ?? null,
      takeAccount: () => this.takeAccount(binding),
    }) });
  }

  /** The first process asks whose conversation this is; a later one stays on the run's own account. */
  private takeAccount(binding: ClaudeSdkSessionBinding): RuntimeAccountEnvironment {
    const kind = RuntimeKind.CLAUDE_AGENT_SDK;
    const runFolder = this.runContext.config.memoryDir;
    const account = this.processAccount ? getRuntimeAccounts().launchFor(kind, this.processAccount.accountId)
      : accountForConversation(kind, runFolder, binding.kind === "resume" ? binding.sessionId : null);
    if (!this.processAccount) recordConversationAccount(kind, runFolder, binding.sessionId, account);
    return this.processAccount = account;
  }

  private handleProcessOpened(opened: ClaudeSessionProcessOpened): void {
    captureClaudeSystemInstructions({ service: this.dependencies.systemInstructionCaptureService,
      memoryDir: this.runContext.config.memoryDir, content: this.runContext.runtimeContext.carpenterSystemPrompt,
      suppliedAt: Date.now() / 1000, emitEvent: event => this.emitRuntimeEvent(event) });
    this.selectedBinding = bindClaudeSelectedModel.initial(this.model);
    this.callUsageTracker.reset();
    this.openProcess = {
      session: opened.session,
      queryKind: opened.binding.kind,
      selectedBinding: bindClaudeSelectedModel.resolve(opened.session, this.model)
        .catch(() => bindClaudeSelectedModel.initial(this.model)),
      capabilitiesChecked: false,
      billing: "unknown",
      seriesRestartPending: opened.binding.kind === "resume",
    };
  }

  private async handleFrame(frame: unknown): Promise<void> {
    this.rawClaudeChunkSequence += 1;
    logRawClaudeSessionChunkDetails({
      runId: this.runId,
      sessionId: this.sessionId,
      sequence: this.rawClaudeChunkSequence,
      chunk: frame,
    });
    const reportedSessionId = resolveClaudeStreamChunkSessionId(frame);
    if (reportedSessionId) {
      this.providerSessionLifecycle.confirmProviderSessionId(reportedSessionId);
    }
    const openProcess = this.openProcess;
    if (openProcess && isFrameOfType(frame, "system", "init") && !openProcess.capabilitiesChecked) {
      openProcess.capabilitiesChecked = true;
      openProcess.billing = claudeBillingOf(frame);
      if (!this.process.capabilities?.has(CLAUDE_CANCEL_QUEUED_CAPABILITY)) {
        logger.warn(
          `Claude CLI for run '${this.runId}' does not advertise '${CLAUDE_CANCEL_QUEUED_CAPABILITY}'; ` +
            "Stop cannot cancel input the CLI has already queued.",
        );
      }
    }
    if (isFrameOfType(frame, "stream_event")) {
      // Partial-message frames carry per-call usage only; they never reach turn projection. The
      // call observation is emitted before this returns, so the turn's `result` cannot overtake it (D-10).
      await this.callUsageTracker.observe(frame);
      return;
    }
    if (openProcess && isFrameOfType(frame, "result")) {
      this.selectedBinding = await openProcess.selectedBinding;
    }
    this.turnTracker.observe(frame);
  }

  private handleProcessExit(error: Error): void {
    this.openProcess = null;
    this.callUsageTracker.reset();
    this.dependencies.toolingCoordinator.clearPendingToolApprovals(this.runId, ToolApprovalStopReason.PROCESS_EXITED);
    logger.warn(`Claude process for run '${this.runId}' exited: ${formatClaudeRuntimeError(error)}`);
    this.turnTracker.processExited({ code: "CLAUDE_PROCESS_EXITED", message: error.message });
  }

  private createTrackerListener(): ClaudeTurnTrackerListener {
    return {
      turnStarted: (turnId, origin) => this.handleTurnStarted(turnId, origin),
      notice: (turnId, content) => this.emitRuntimeEvent({
        method: ClaudeSessionEventName.SYSTEM_TASK_NOTIFICATION,
        // One id per notice (autobyteus-526): the published notice and its recorded trace share it.
        params: { turnId, sender_id: CLAUDE_BACKGROUND_TASK_NOTICE_SENDER_ID, content, message_id: randomUUID() },
      }),
      turnContent: (turnId, frame) => this.projectTurnFrame(turnId, frame),
      turnResult: (turnId, frame, isErrorResult) => {
        if (!isErrorResult) this.projectTurnFrame(turnId, frame);
        const openProcess = this.openProcess;
        const emitted = emitClaudeTokenUsageEvent(
          frame, this.runId, turnId, this.sessionId, this.model,
          openProcess?.queryKind ?? "unknown", this.selectedBinding,
          openProcess?.billing ?? "unknown",
          (event) => this.emitRuntimeEvent(event),
          openProcess?.seriesRestartPending ?? false,
        );
        if (emitted && openProcess) openProcess.seriesRestartPending = false;
      },
      turnSettled: (turnId, settlement) => this.handleTurnSettled(turnId, settlement),
      anomaly: (frameKind, reason) => {
        logger.warn(`Claude run '${this.runId}' dropped a '${frameKind}' frame: ${reason}.`);
      },
    };
  }

  private handleTurnStarted(turnId: string, origin: AgentRunTurnStartOrigin): void {
    this.runContext.runtimeContext.activeTurnId = turnId;
    this.currentStatus = "RUNNING";
    this.isInterruptingActiveTurn = false;
    this.textProjector = new ClaudeTextSegmentProjector({
      turnId,
      getSessionId: () => this.sessionId,
      emitEvent: (event) => this.emitRuntimeEvent(event),
    });
    this.emitRuntimeEvent({
      method: ClaudeSessionEventName.TURN_STARTED,
      params: { turnId, sessionId: this.sessionId, origin },
    });
  }

  private projectTurnFrame(turnId: string, frame: Record<string, unknown>): void {
    const textProjector = this.textProjector;
    if (!textProjector) {
      return;
    }
    for (const event of this.compactionTracker.observeFrame(frame, { turnId, sessionId: this.sessionId })) {
      this.emitRuntimeEvent(event);
    }
    const processedOrderedContent = processOrderedClaudeContentBlocks({
      chunk: frame,
      textProjector,
      runContext: this.runContext,
      toolingCoordinator: this.dependencies.toolingCoordinator,
    });
    if (!processedOrderedContent) {
      this.dependencies.toolingCoordinator.processToolLifecycleChunk(this.runContext, frame);
      textProjector.processChunk(frame);
    }
  }

  private handleTurnSettled(turnId: string, settlement: ClaudeTurnSettlement): void {
    const reason = resolveClaudeCompactionCloseReason(settlement);
    for (const event of this.compactionTracker.closeOpenOperation({ turnId, sessionId: this.sessionId, reason })) {
      this.emitRuntimeEvent(event);
    }
    const textProjector = this.textProjector;
    this.textProjector = null;
    textProjector?.finishTurn();
    this.runContext.runtimeContext.activeTurnId = null;
    this.isInterruptingActiveTurn = false;
    if (settlement.kind === "error") {
      this.currentStatus = "ERROR";
      this.emitRuntimeEvent(buildClaudeTurnTerminalErrorEvent(
        turnId,
        settlement.failure,
      ));
      return;
    }
    this.currentStatus = "IDLE";
    if (settlement.kind === "interrupted") {
      this.emitRuntimeEvent({
        method: ClaudeSessionEventName.TURN_INTERRUPTED,
        params: { turnId, sessionId: this.sessionId },
      });
      return;
    }
    this.runContext.runtimeContext.hasCompletedTurn = true;
    this.emitRuntimeEvent({
      method: ClaudeSessionEventName.TURN_COMPLETED,
      params: { turnId, sessionId: this.sessionId },
    });
  }

  private async flushPendingToolApprovalResponses(): Promise<void> {
    await Promise.resolve();
    await new Promise<void>((resolve) => {
      setImmediate(resolve);
    });
  }
}
