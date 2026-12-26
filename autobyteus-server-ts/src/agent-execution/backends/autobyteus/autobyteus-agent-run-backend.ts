import { randomUUID } from "node:crypto";
import type { CompactionRetryRequest, CompactionRecoveryBlock } from "autobyteus-ts/memory/compaction/compaction-recovery.js";
import { AgentEventStream, getBackgroundManager, type BackgroundProcessManager } from "autobyteus-ts";
import type { AgentContext } from "autobyteus-ts/agent/context/agent-context.js";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { ActiveTurnAppendResult } from "autobyteus-ts/agent/turn-input-intake.js";
import { NO_ACTIVE_TURN, type AgentOperationResult } from "../../domain/agent-operation-result.js";
import type { AgentRunContext, RuntimeAgentRunContext } from "../../domain/agent-run-context.js";
import { RuntimeKind } from "../../../runtime-management/runtime-kind-enum.js";
import type {
  AgentRunBackend,
  AgentRunBackgroundTaskNoticesCapability,
  AgentRunCompactionRecoveryCapability,
  AgentRunSourceEventBatchListener,
  AgentRunToolListApplyResult,
} from "../agent-run-backend.js";
import type { BaseTool } from "autobyteus-ts/tools/base-tool.js";
import type { AgentDefinition } from "../../../agent-definition/domain/models.js";
import type { RuntimeAgentToolExposure } from "../../shared/runtime-agent-tool-exposure.js";
import { isSameToolNameSet } from "../shared/runtime-session-reopen.js";
import type {
  AgentRunBackendInputDispatch,
  AgentRunBackendInputDispatchResult,
  AgentRunBackendInputWaiting,
} from "../../input/agent-run-input-contract.js";
import type { AgentRunEvent } from "../../domain/agent-run-event.js";
import { AutoByteusStreamEventConverter } from "./events/autobyteus-stream-event-converter.js";
import { projectAutoByteusAgentLifecycleSnapshot } from "./events/autobyteus-status-projector.js";
import type { SystemInstructionTraceRecord } from "autobyteus-ts";
import { PendingSystemInstructionEvent } from "../../events/pending-system-instruction-event.js";
import { UnreadMessageWatch } from "../shared/unread-message-watch.js";
import { AutoByteusBackgroundTaskReporter } from "./autobyteus-background-task-reporter.js";

export type AutoByteusAgentLike = {
  agentId: string;
  getCompactionRecovery: () => CompactionRecoveryBlock | null;
  authorizeCompactionRetry: (input: CompactionRetryRequest) => "accepted" | "stale" | "stopped";
  context?: AgentContext;
  currentStatus?: string;
  postUserMessage?: (message: AgentInputUserMessage) => Promise<void>;
  appendToActiveTurn?: (turnId: string, message: AgentInputUserMessage) => Promise<ActiveTurnAppendResult>;
  moveRunningCommandsToBackground?: (turnId: string) => void;
  postToolExecutionApproval?: (
    toolInvocationId: string,
    isApproved: boolean,
    reason?: string | null,
    options?: { turnId?: string; requestedBy?: string },
  ) => Promise<{
    accepted: boolean;
    code?: string;
    turnId?: string | null;
    invocationId?: string;
    message?: string;
  }>;
  interrupt?: (options?: {
    turnId?: string | null;
    reason?: string | null;
    timeoutMs?: number | null;
  }) => Promise<{
    accepted: boolean;
    status?: string;
    turnId?: string | null;
    reason?: string | null;
    message?: string;
  }> | {
    accepted: boolean;
    status?: string;
    turnId?: string | null;
    reason?: string | null;
    message?: string;
  };
  stop?: (timeout?: number) => Promise<void> | void;
  replaceTools?: (tools: readonly BaseTool[]) => Promise<void>;
};

/**
 * The run's tools: the exposure a definition selects (names only, nothing built), and how that
 * definition's tools are built for the run.
 */
export type AutoByteusRunTools = Readonly<{
  exposureOf(definition: AgentDefinition): Promise<RuntimeAgentToolExposure>;
  build(definition: AgentDefinition, exposure: RuntimeAgentToolExposure): BaseTool[];
}>;

type AutoByteusAgentRunBackendOptions = {
  isActive: () => boolean;
  removeAgent: (runId: string, shutdownTimeout: number) => Promise<boolean>;
  pendingSystemInstructionCapture?: SystemInstructionTraceRecord | null;
  tools: AutoByteusRunTools;
};

type StreamSession = {
  stream: AgentEventStream;
  pump: Promise<void>;
  disposed: boolean;
};

const buildRunNotFoundResult = (runId: string): AgentOperationResult => ({
  accepted: false,
  code: "RUN_NOT_FOUND",
  message: `Run '${runId}' is not active.`,
});

/** The native runtime's answers that `turnId` is not (or no longer) its active turn. */
const TURN_GONE_STATUSES: ReadonlySet<string | undefined> = new Set(["no_active_turn", "already_settled", "turn_mismatch"]);

const buildCommandFailure = (operation: string, error: unknown): AgentOperationResult => ({
  accepted: false,
  code: "RUNTIME_COMMAND_FAILED",
  message: `Failed to ${operation}: ${String(error)}`,
});

const buildDispatchFailure = (result: AgentOperationResult): AgentRunBackendInputDispatchResult => ({
  forwarded: false,
  code: result.code,
  message: result.message,
  turnId: null,
});

export class AutoByteusAgentRunBackend implements AgentRunBackend {
  processAccount() { return null; }
  /** Native background tasks stream as `BACKGROUND_TASK_UPDATED` events (see the reporter); `current()` lists them now. */
  readonly backgroundTaskInspection = {
    kind: 'event-stream',
    current: () => this.backgroundTaskReporter?.list() ?? [],
  } as const;
  /** The run's `BackgroundProcessManager` owns its background tasks; the platform delivers their notices. */
  readonly backgroundTaskNotices: Extract<AgentRunBackgroundTaskNoticesCapability, { kind: "platform" }> = {
    kind: "platform",
    takeUnreportedEnds: () => this.backgroundProcesses?.takeUnreported() ?? [],
    listRunning: () => (this.backgroundProcesses?.list() ?? []).filter((state) => !state.end).map((state) => state.task),
  };
  readonly runId: string;
  readonly runtimeKind = RuntimeKind.AUTOBYTEUS;
  readonly compactionRecovery: Extract<AgentRunCompactionRecoveryCapability, { kind: "supported" }> = {
    kind: "supported",
    getSnapshot: () => this.agent.getCompactionRecovery(),
    authorize: async (input) => this.isActive() ? this.agent.authorizeCompactionRetry(input) : "stopped",
  };
  readonly inputCapabilities = { activeTurnAppend: "supported" } as const;
  private readonly eventConverter: AutoByteusStreamEventConverter;
  private readonly context: AgentRunContext<RuntimeAgentRunContext>;
  private readonly sourceListeners = new Set<AgentRunSourceEventBatchListener>();
  private session: StreamSession | null = null;
  private lifecycleState: "active" | "terminating" | "terminated" = "active";
  private terminationPromise: Promise<AgentOperationResult> | null = null;
  private readonly pendingSystemInstructionEvent: PendingSystemInstructionEvent;
  private readonly backgroundProcesses: BackgroundProcessManager | null;
  private readonly backgroundTaskReporter: AutoByteusBackgroundTaskReporter | null;
  /** The turn the messages of `unreadMessages` wait in. */
  private waitingTurnId: string | null = null;
  private readonly unreadMessages = new UnreadMessageWatch(async () => {
    if (this.waitingTurnId) this.agent.moveRunningCommandsToBackground?.(this.waitingTurnId);
  });

  constructor(
    context: AgentRunContext<RuntimeAgentRunContext>,
    private readonly agent: AutoByteusAgentLike,
    private readonly options: AutoByteusAgentRunBackendOptions,
  ) {
    this.context = context;
    this.runId = agent.agentId;
    this.eventConverter = new AutoByteusStreamEventConverter(this.runId);
    this.pendingSystemInstructionEvent = new PendingSystemInstructionEvent(
      options.pendingSystemInstructionCapture,
    );
    this.backgroundProcesses = agent.context ? getBackgroundManager(agent.context) : null;
    this.backgroundTaskReporter = this.backgroundProcesses
      ? new AutoByteusBackgroundTaskReporter(this.runId, this.backgroundProcesses, (event) => this.deliverToSourceListeners(event))
      : null;
  }

  /**
   * Builds the definition's tools from the tools available now (an unchanged definition too: a configured MCP
   * tool may have come or gone). The native agent lists its tools at every LLM call, so a new tool set applies
   * from its next call; a tool call already running keeps its instance.
   */
  async applyDefinitionTools(definition: AgentDefinition): Promise<AgentRunToolListApplyResult> {
    if (typeof this.agent.replaceTools !== "function") {
      throw new Error(`AutoByteus agent '${this.runId}' cannot replace its tools.`);
    }
    const before = this.getToolNames();
    // The agent keeps the instance of every tool whose name stays.
    const exposure = await this.options.tools.exposureOf(definition);
    await this.agent.replaceTools(this.options.tools.build(definition, exposure));
    const after = this.getToolNames();
    return { kind: isSameToolNameSet(before, after) ? "unchanged" : "applied", toolNames: after };
  }

  getToolNames(): readonly string[] {
    return Object.keys(this.agent.context?.state.toolInstances ?? {});
  }

  /**
   * Nothing to set up: native skills are read in place by their absolute `SKILL.md` path, which the skill notice
   * gives the agent. The system prompt's skill catalog is not changed mid-run, so the provider's prompt cache stays
   * valid (FU-006).
   */
  async applyDefinitionSkills(_definition: AgentDefinition): Promise<void> {}

  getContext(): AgentRunContext<RuntimeAgentRunContext> {
    return this.context;
  }

  isActive(): boolean {
    return this.lifecycleState === "active" && this.options.isActive();
  }

  getPlatformAgentRunId(): string {
    return this.runId;
  }


  getLifecycleSnapshot() {
    return projectAutoByteusAgentLifecycleSnapshot({
      currentStatus: this.agent.currentStatus,
      context: this.agent.context ?? null,
      isActive: this.isActive(),
      recoverableBlock: this.compactionRecovery.getSnapshot(),
    });
  }

  subscribeToSourceEventBatches(listener: AgentRunSourceEventBatchListener): () => void {
    if (this.lifecycleState !== "active") return () => {};
    this.sourceListeners.add(listener);
    this.ensureSubscribed();
    return () => {
      this.sourceListeners.delete(listener);
      if (this.sourceListeners.size === 0) {
        this.disposeSession(this.session);
      }
    };
  }

  async dispatchUserInput(
    dispatch: AgentRunBackendInputDispatch,
  ): Promise<AgentRunBackendInputDispatchResult | AgentRunBackendInputWaiting> {
    const delivers = Boolean(dispatch.kind === "start_turn" ? this.agent.postUserMessage : this.agent.appendToActiveTurn);
    if (!delivers || !this.isActive()) return buildDispatchFailure(buildRunNotFoundResult(this.runId));
    try {
      await this.pendingSystemInstructionEvent.publishOnce(this.runId, this.sourceListeners);
      if (dispatch.kind === "append_to_active_turn") return this.appendToActiveTurn(dispatch.turnId, dispatch.message);
      await this.agent.postUserMessage!(dispatch.message);
      return {
        forwarded: true,
        turnId: null,
        platformAgentRunId: this.getPlatformAgentRunId(),
      };
    } catch (error) {
      return buildDispatchFailure(buildCommandFailure("send user input", error));
    }
  }

  /**
   * The running turn holds the message until its next request boundary, or refuses it when it ends (or the runtime
   * stops) first; `settled` says which. A refused message was never recorded or sent, so AgentRun requeues it for the
   * next turn. While the message waits, the turn's running shell commands are moved to the background.
   */
  private appendToActiveTurn(turnId: string, message: AgentInputUserMessage): AgentRunBackendInputWaiting {
    const offer = randomUUID();
    const offered = this.agent.appendToActiveTurn!(turnId, message);
    this.waitingTurnId = turnId;
    this.unreadMessages.messageWaiting(offer);
    const settled = offered.then((result): AgentRunBackendInputDispatchResult => result.kind === "taken"
      ? { forwarded: true, turnId: result.turnId, platformAgentRunId: this.getPlatformAgentRunId() }
      : {
          forwarded: false,
          code: "AUTOBYTEUS_TURN_NOT_ACCEPTING_INPUT",
          message: `Turn '${turnId}' ended before it took this message.`,
          turnId: null,
          undeliveredRetryAsStart: true,
        });
    return {
      settled: settled
        .catch((error) => buildDispatchFailure(buildCommandFailure("send user input", error)))
        .finally(() => this.unreadMessages.messageRead(offer)),
    };
  }

  async approveToolInvocation(
    invocationId: string,
    approved: boolean,
    reason: string | null = null,
  ): Promise<AgentOperationResult> {
    if (!this.agent.postToolExecutionApproval || !this.isActive()) {
      return buildRunNotFoundResult(this.runId);
    }
    try {
      const result = await this.agent.postToolExecutionApproval(invocationId, approved, reason);
      return {
        accepted: result.accepted,
        code: result.code,
        message: result.message,
        turnId: result.turnId ?? null,
      };
    } catch (error) {
      return buildCommandFailure("approve tool", error);
    }
  }

  async interrupt(turnId: string | null): Promise<AgentOperationResult> {
    if (!this.isActive()) {
      return buildRunNotFoundResult(this.runId);
    }
    if (!this.agent.interrupt) {
      return {
        accepted: false,
        code: "UNSUPPORTED_RUNTIME_COMMAND",
        message: "Native Autobyteus agent does not expose interrupt().",
      };
    }
    this.unreadMessages.clear(); // nothing is moved while stopping
    try {
      const result = await this.agent.interrupt({
        turnId,
        reason: "user_interrupt",
      });
      // The turn asked for is gone. The runtime's turn id (another turn's, for turn_mismatch) is not this Stop's
      // turn, so it is not passed on: the AgentRun would read it as a protocol violation.
      if (!result.accepted && TURN_GONE_STATUSES.has(result.status)) {
        return { accepted: false, code: NO_ACTIVE_TURN, message: result.message };
      }
      return {
        accepted: result.accepted,
        code: result.accepted ? result.status : (result.status ?? "INTERRUPT_REJECTED"),
        message: result.message,
        turnId: result.turnId ?? null,
      };
    } catch (error) {
      return buildCommandFailure("interrupt run", error);
    }
  }

  async terminate(): Promise<AgentOperationResult> {
    if (this.lifecycleState === "terminated") {
      return { accepted: true };
    }
    if (this.terminationPromise) {
      return this.terminationPromise;
    }

    this.lifecycleState = "terminating";
    this.unreadMessages.clear();
    const session = this.session;
    const deadline = Date.now() + 10_000;
    const expired = Symbol("shutdown deadline");
    let timer: ReturnType<typeof setTimeout>;
    const timeout = new Promise<typeof expired>((resolve) => {
      timer = setTimeout(() => resolve(expired), Math.max(0, deadline - Date.now()));
    });
    this.terminationPromise = (async () => {
      try {
        // Removing the agent stops its background commands; their ends are the run's end.
        this.backgroundTaskReporter?.markRunEnding();
        const removed = await Promise.race([
          this.options.removeAgent(this.runId, Math.max(0, deadline - Date.now()) / 1000), timeout,
        ]);
        if (removed === expired) throw new Error("Native shutdown deadline exceeded.");
        if (!removed && this.options.isActive()) throw new Error("Native run remains registered.");
        // Resource shutdown succeeded. Projection delivery cannot undo that result.
        this.lifecycleState = "terminated";
        if (session) {
          const drained = await Promise.race([
            session.stream.close().then(() => session.pump).catch((error) => {
              console.warn(`Native event drain failed for '${this.runId}'.`, error);
            }), timeout,
          ]);
          if (drained === expired) console.warn(`Native event drain deadline exceeded for '${this.runId}'.`);
        }
        this.backgroundTaskReporter?.stop();
        return { accepted: true };
      } catch (error) {
        return buildCommandFailure("terminate run", error);
      } finally {
        clearTimeout(timer!);
        this.disposeSession(session);
        this.terminationPromise = null;
      }
    })();
    return this.terminationPromise;
  }

  private async deliverToSourceListeners(event: AgentRunEvent): Promise<void> {
    for (const listener of this.sourceListeners) {
      try { await listener([event]); }
      catch (error) { console.warn(`Native event listener failed for '${this.runId}'.`, error); }
    }
  }

  private ensureSubscribed(): void {
    if (this.session || this.lifecycleState !== "active") return;
    const session: StreamSession = {
      stream: new AgentEventStream(this.agent as any), pump: Promise.resolve(), disposed: false,
    };
    this.session = session;
    session.pump = (async () => {
      try {
        for await (const event of session.stream.allEvents()) {
          if (session.disposed) break;
          const convertedEvent = this.eventConverter.convert(event);
          if (!convertedEvent) continue;
          for (const listener of this.sourceListeners) {
            if (session.disposed) break;
            try { await listener([convertedEvent]); }
            catch (error) { console.warn(`Native event listener failed for '${this.runId}'.`, error); }
          }
        }
      } catch (error) {
        console.warn(`Native event pump failed for '${this.runId}'.`, error);
      } finally {
        this.disposeSession(session);
      }
    })();
  }

  private disposeSession(session: StreamSession | null): void {
    if (!session || session.disposed) return;
    session.disposed = true;
    if (this.session === session) this.session = null;
    void session.stream.close().catch(() => {});
  }
}
