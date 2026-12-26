import { stampRuntimeFailures } from "../../shared/runtime-account-failures.js";
import type { CodexThreadManager } from "../thread/codex-thread-manager.js";
import type { CodexThread } from "../thread/codex-thread.js";
import type { CodexReadyTokenUsageUpdate } from "../thread/codex-thread-token-usage.js";
import type { Billing } from "../../../../token-usage/domain/runtime-model.js";
import {
  CodexThreadEventConverter,
} from "../events/codex-thread-event-converter.js";
import { NO_ACTIVE_TURN, type AgentOperationResult } from "../../../domain/agent-operation-result.js";
import type {
  AgentRunBackend,
  AgentRunSourceEventBatchListener,
  AgentRunToolListApplyResult,
} from "../../agent-run-backend.js";
import type { AgentDefinition } from "../../../../agent-definition/domain/models.js";
import type { AgentToolMcpRunSessionExposure } from "../../../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import { resolveRuntimeAgentToolExposure } from "../../../shared/runtime-agent-tool-exposure.js";
import {
  isSameToolNameSet,
  runtimeSessionReopenFailedResult,
} from "../../shared/runtime-session-reopen.js";
import { materializeCodexAgentToolsMcpThreadConfig } from "../agent-tools-mcp/codex-agent-tools-mcp-materializer.js";
import type { CodexRunContext } from "./codex-agent-run-context.js";
import { projectCodexAgentLifecycleSnapshot } from "../events/codex-status-projector.js";
import type { CodexThreadEventMessage } from "../thread/codex-thread.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../domain/agent-run-event.js";
import { CodexInputSubmissionError } from "../thread/codex-input-submission-error.js";
import type {
  AgentRunBackendInputDispatch,
  AgentRunBackendInputDispatchResult,
} from "../../../input/agent-run-input-contract.js";
import { PendingSystemInstructionEvent } from "../../../events/pending-system-instruction-event.js";

const buildCommandFailure = (operation: string, error: unknown): AgentOperationResult => {
  if (error instanceof CodexInputSubmissionError) {
    return { accepted: false, code: error.code, message: error.message };
  }
  return {
    accepted: false,
    code: "RUNTIME_COMMAND_FAILED",
    message: `Failed to ${operation} for runtime 'codex_app_server': ${String(error)}`,
  };
};

const logger = {
  error: (...args: unknown[]) => console.error(...args),
};

export class CodexAgentRunBackend implements AgentRunBackend {
  readonly backgroundTaskInspection = { kind: 'snapshot', read: () => this.codexThread.inspectBackgroundTasks() } as const;
  readonly backgroundTaskNotices = { kind: "unsupported" } as const;
  readonly compactionRecovery = { kind: "unsupported" } as const;
  readonly inputCapabilities = { activeTurnAppend: "supported" } as const;
  private readonly runContext: CodexRunContext;
  private readonly codexThread: CodexThread;
  private readonly threadManager: CodexThreadManager;
  private readonly sourceListeners = new Set<AgentRunSourceEventBatchListener>();
  private readonly sourceEventWork = new Set<Promise<void>>();
  private readonly eventConverter: CodexThreadEventConverter;
  private unsubscribeFromThread: (() => void) | null = null;
  private readonly pendingSystemInstructionEvent: PendingSystemInstructionEvent;
  private readonly agentToolSessions: AgentToolMcpRunSessionExposure;
  /** The Agent Tools names the thread was opened (or last reopened) with: what the agent has now. */
  private openedToolNames: readonly string[];
  /** The run's Agent Tools changed since the thread was opened: the next turn start reopens it. */
  private reopenPending = false;

  constructor(
    runContext: CodexRunContext,
    codexThread: CodexThread,
    threadManager: CodexThreadManager,
    agentToolSessions: AgentToolMcpRunSessionExposure,
  ) {
    this.runContext = runContext;
    this.codexThread = codexThread;
    this.threadManager = threadManager;
    this.agentToolSessions = agentToolSessions;
    this.openedToolNames = [...agentToolSessions.describeForRun(runContext.runId).enabledTools];
    this.pendingSystemInstructionEvent = new PendingSystemInstructionEvent(
      codexThread.takePendingSystemInstructionCapture(),
    );
    this.eventConverter = new CodexThreadEventConverter(
      this.runId,
      this.codexThread.workingDirectory,
      () => this.getLifecycleSnapshot(),
    );
    void this.codexThread.billing.read();
    this.unsubscribeFromThread = this.codexThread.subscribeAppServerMessages((event) => {
      const work = this.handleAppServerMessage(event);
      this.sourceEventWork.add(work);
      void work.then(() => this.sourceEventWork.delete(work), (error: unknown) => {
        // Retain failed delivery as part of this exact backend's release proof.
        logger.error(
          `Failed to process Codex app-server event for run '${this.runId}': ${String(error)}`,
        );
      });
    });
  }

  get runId(): string {
    return this.runContext.runId;
  }

  processAccount() { return this.threadManager.processAccount(this.runId); }
  get runtimeKind() {
    return this.runContext.config.runtimeKind;
  }

  getContext(): CodexRunContext {
    return this.runContext;
  }

  isActive(): boolean {
    return this.threadManager.getThread(this.runId) === this.codexThread;
  }

  hasListeners(): boolean {
    return this.sourceListeners.size > 0;
  }

  subscribeToSourceEventBatches(listener: AgentRunSourceEventBatchListener): () => void {
    this.sourceListeners.add(listener);
    return () => {
      this.sourceListeners.delete(listener);
    };
  }

  getPlatformAgentRunId(): string | null {
    return this.codexThread.getPlatformAgentRunId() ?? null;
  }


  getLifecycleSnapshot() {
    return projectCodexAgentLifecycleSnapshot({
      ...this.codexThread.getStatusSnapshotSource(),
      isActive: this.isActive(),
    });
  }

  async dispatchUserInput(
    dispatch: AgentRunBackendInputDispatch,
  ): Promise<AgentRunBackendInputDispatchResult> {
    // Codex reads its tool list only when a thread is opened: a turn start reopens it first.
    // An append goes to the current thread unchanged.
    if (dispatch.kind === "start_turn" && this.reopenPending) {
      const failed = await this.reopenWithCurrentTools();
      if (failed) return failed;
    }
    try {
      await this.pendingSystemInstructionEvent.publishOnce(this.runId, this.sourceListeners);
      const result = dispatch.kind === "start_turn"
        ? await this.codexThread.startInput(dispatch.message)
        : await this.codexThread.appendInput(dispatch.message, dispatch.turnId);
      if (dispatch.kind === "start_turn") this.runContext.runtimeContext.hasConversationHistory = true;
      return {
        forwarded: true,
        turnId: result.turnId,
        platformAgentRunId: this.getPlatformAgentRunId(),
      };
    } catch (error) {
      const result = buildCommandFailure("send user input", error);
      const undelivered = dispatch.kind === "append_to_active_turn" &&
        error instanceof CodexInputSubmissionError &&
        error.code === "CODEX_TURN_STEER_TURN_NOT_ACTIVE";
      return {
        forwarded: false,
        code: result.code,
        message: result.message,
        turnId: null,
        ...(undelivered ? { undeliveredRetryAsStart: true as const } : {}),
      };
    }
  }

  async approveToolInvocation(
    invocationId: string,
    approved: boolean,
  ): Promise<AgentOperationResult> {
    try {
      await this.approveTool(invocationId, approved);
      return { accepted: true };
    } catch (error) {
      return buildCommandFailure("approve tool", error);
    }
  }

  async approveTool(invocationId: string, approved: boolean): Promise<void> {
    await this.codexThread.approveTool(invocationId, approved);
  }

  async interrupt(turnId: string | null): Promise<AgentOperationResult> {
    if (!turnId) {
      return {
        accepted: false,
        code: NO_ACTIVE_TURN,
        message: "Codex interrupt requires the canonical active turn id from AgentRun.",
      };
    }
    if (this.codexThread.activeTurnId !== turnId) {
      return { accepted: false, code: NO_ACTIVE_TURN, message: `Codex turn '${turnId}' is no longer the active turn.` };
    }
    try {
      await this.interruptRun(turnId);
      return { accepted: true, turnId };
    } catch (error) {
      return buildCommandFailure("interrupt run", error);
    }
  }

  async interruptRun(turnId: string): Promise<void> {
    await this.codexThread.interrupt(turnId);
  }

  async terminate(): Promise<AgentOperationResult> {
    try {
      await this.terminateRun();
      return {
        accepted: true,
      };
    } catch (error) {
      return buildCommandFailure("terminate run", error);
    }
  }

  async terminateRun(): Promise<string | null> {
    const platformAgentRunId = this.getPlatformAgentRunId();
    // Close provider compaction progress while its canonical consumers remain attached.
    const abandonedCompactions = this.eventConverter.closeOpenCompactions("run_terminated");
    if (abandonedCompactions.length > 0) {
      const work = Promise.all([...this.sourceListeners].map(async listener => {
        await listener(abandonedCompactions);
      })).then(() => undefined);
      this.sourceEventWork.add(work);
      void work.then(() => this.sourceEventWork.delete(work), (error: unknown) => {
        logger.error(`Failed to publish abandoned Codex compactions for run '${this.runId}': ${String(error)}`);
      });
    }
    await this.threadManager.terminateThread(this.runId, this.codexThread);
    // The thread fence closed its finite native source. A synchronous native
    // terminal update does not mean its async canonical batch reached AgentRun.
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.all([...this.sourceEventWork]),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("Codex canonical event delivery proof pending.")), 10_000);
        }),
      ]);
    } finally { clearTimeout(timer); }
    this.unsubscribeFromThread?.();
    this.unsubscribeFromThread = null;
    return platformAgentRunId;
  }

  /**
   * Resolves the definition against the tools available now (an unchanged definition too: a configured MCP tool
   * may have come or gone). The server enforces the new list at once; Codex itself takes it when its thread is
   * reopened, at the next turn start (`reopenPending`). A change reverted before then needs no reopen.
   */
  async applyDefinitionTools(definition: AgentDefinition): Promise<AgentRunToolListApplyResult> {
    const exposure = await resolveRuntimeAgentToolExposure(definition, this.runContext.config.memberExecutionContext);
    const descriptor = this.agentToolSessions.replaceForRun({ runId: this.runId, runtimeExposure: exposure });
    this.reopenPending = !isSameToolNameSet(descriptor.enabledTools, this.openedToolNames);
    return this.reopenPending
      ? { kind: "on_next_turn", toolNames: [...descriptor.enabledTools] }
      : { kind: "unchanged", toolNames: [...this.openedToolNames] };
  }

  getToolNames(): readonly string[] {
    return [...this.openedToolNames];
  }

  /**
   * Links the definition's skills the run does not have yet into the workspace's `.codex/skills` (unless Codex
   * already discovers that copy itself). Whether a live thread lists a new folder is not proven; the skill notice
   * gives the agent its path either way.
   */
  applyDefinitionSkills(definition: AgentDefinition): Promise<void> {
    return this.runContext.runtimeContext.requireWorkspaceSkills().addFrom(definition);
  }

  /**
   * Reopens the thread with the run's current Agent Tools descriptor. On failure the input is not
   * sent (it would reach a thread without the new tools): the dispatch fails with a plain message,
   * and the next turn start tries again. A save during the reopen keeps `reopenPending` set.
   */
  private async reopenWithCurrentTools(): Promise<AgentRunBackendInputDispatchResult | null> {
    let reopenedWith: readonly string[];
    try {
      const descriptor = this.agentToolSessions.describeForRun(this.runId);
      // The new Agent Tools part replaces only `mcp_servers`: the run's integration part (shell variables and
      // sandbox network) stays as the thread was prepared.
      await this.threadManager.reopenThread(this.runContext, {
        ...(this.runContext.runtimeContext.codexThreadConfig.appServerConfig ?? {}),
        ...materializeCodexAgentToolsMcpThreadConfig(descriptor),
      });
      reopenedWith = descriptor.enabledTools;
    } catch (error) {
      logger.error(`Codex thread reopen failed for run '${this.runId}': ${String(error)}`);
      return runtimeSessionReopenFailedResult(error);
    }
    this.openedToolNames = [...reopenedWith];
    this.reopenPending = !isSameToolNameSet(
      this.agentToolSessions.describeForRun(this.runId).enabledTools,
      this.openedToolNames,
    );
    return null;
  }

  private async handleAppServerMessage(event: CodexThreadEventMessage): Promise<void> {
    const convertedEvents = this.eventConverter.convert(event);
    const readyUsages = this.codexThread.takeReadyTokenUsageUpdates();
    // Known when usage arrives (`CodexThreadBilling`); waiting for it would let the turn's end overtake its usage.
    const tokenUsageEvents = readyUsages.length === 0
      ? []
      : this.toTokenUsageEvents(readyUsages, this.codexThread.billing.known ?? await this.codexThread.billing.read());
    const events = [...convertedEvents, ...tokenUsageEvents];
    if (events.length === 0) {
      return;
    }
    const stamped = stampRuntimeFailures(events, this.processAccount());
    for (const listener of this.sourceListeners) await listener(stamped);
  }

  private toTokenUsageEvents(readyUsages: readonly CodexReadyTokenUsageUpdate[], billing: Billing): AgentRunEvent[] {
    return readyUsages.map((usage): AgentRunEvent => ({
      eventType: AgentRunEventType.TOKEN_USAGE_UPDATED,
      runId: this.runId,
      payload: {
        turn_id: usage.turnId,
        idempotency_key: usage.idempotency_key,
        runtime_kind: usage.runtime_kind,
        ingestion_kind: usage.ingestion_kind,
        usage_scope: usage.usage_scope,
        reports_model_call: usage.reports_model_call,
        snapshot_series_key: usage.snapshot_series_key,
        model_provider: usage.model_provider,
        provider_name: usage.provider_name,
        model_identifier: usage.model_identifier,
        model_value: usage.model_value,
        billing,
        reported_input_tokens: usage.reported_input_tokens,
        reported_output_tokens: usage.reported_output_tokens,
        reported_total_tokens: usage.reported_total_tokens,
        input_token_semantic: usage.input_token_semantic,
        cache_state: usage.cache_state,
        cache_read_input_tokens: usage.cache_read_input_tokens,
        cache_creation_input_tokens: usage.cache_creation_input_tokens,
        reasoning_output_tokens: usage.reasoning_output_tokens,
        latest_prompt_tokens: usage.latest_prompt_tokens,
        effective_context_window_tokens: usage.effective_context_window_tokens,
        context_window_usage_percent: usage.context_window_usage_percent,
        context_compaction_threshold_tokens: usage.context_compaction_threshold_tokens,
        output_throughput: usage.output_throughput,
        raw_usage_json: usage.raw_usage_json,
        raw_event_json: usage.raw_event_json,
        quality_flags: usage.quality_flags,
      },
      statusHint: null,
    }));
  }
}
