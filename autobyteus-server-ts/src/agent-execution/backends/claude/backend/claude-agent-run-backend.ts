import { labelRuntimeFailures } from "../../shared/runtime-account-failures.js";
import { NO_ACTIVE_TURN, type AgentOperationResult } from "../../../domain/agent-operation-result.js";
import { LateUsageLimitClassification } from "../../shared/late-usage-limit-classification.js";
import type {
  AgentRunBackend,
  AgentRunSourceEventBatchListener,
  AgentRunToolListApplyResult,
} from "../../agent-run-backend.js";
import type { AgentDefinition } from "../../../../agent-definition/domain/models.js";
import { resolveRuntimeAgentToolExposure } from "../../../shared/runtime-agent-tool-exposure.js";
import { isSameToolNameSet } from "../../shared/runtime-session-reopen.js";
import type { ClaudeSession } from "../session/claude-session.js";
import { ClaudeSessionEventConverter } from "../events/claude-session-event-converter.js";
import type { ClaudeRunContext } from "./claude-agent-run-context.js";
import { projectClaudeAgentLifecycleSnapshot } from "../events/claude-status-projector.js";
import type {
  AgentRunBackendInputDispatch,
  AgentRunBackendInputDispatchResult,
} from "../../../input/agent-run-input-contract.js";

const logger = {
  error: (...args: unknown[]) => console.error(...args),
};

export class ClaudeAgentRunBackend implements AgentRunBackend {
  readonly backgroundTaskInspection = { kind: 'event-stream', current: () => this.session.listBackgroundTasks() } as const;
  readonly backgroundTaskNotices = { kind: "unsupported" } as const;
  readonly compactionRecovery = { kind: "unsupported" } as const;
  readonly inputCapabilities = { activeTurnAppend: "supported" } as const;
  private readonly context: ClaudeRunContext;
  private readonly session: ClaudeSession;
  private readonly sourceListeners = new Set<AgentRunSourceEventBatchListener>();
  private readonly eventConverter: ClaudeSessionEventConverter;
  private unsubscribeFromSession: (() => void) | null = null;
  /**
   * autobyteus-646 R-16: no recorded Agent SDK usage-limit payload is known, so Claude is classified by its limits read
   * after a terminal error, as Antigravity and Grok are.
   */
  private readonly lateClassification: LateUsageLimitClassification;

  constructor(context: ClaudeRunContext, session: ClaudeSession) {
    this.context = context;
    this.session = session;
    this.lateClassification = new LateUsageLimitClassification({ runId: context.runId, runtimeKind: context.config.runtimeKind,
      llmModelIdentifier: () => context.config.llmModelIdentifier,
      deliver: (events) => void this.publishSourceEvents(events).catch((error: unknown) =>
        logger.error(`Failed to deliver a Claude error classification for run '${this.runId}': ${String(error)}`)) });
    this.eventConverter = new ClaudeSessionEventConverter(
      this.runId,
      () => this.getLifecycleSnapshot(),
    );
  }

  get runId(): string {
    return this.context.runId;
  }

  processAccountId() { return this.session.processAccountId; }
  get runtimeKind() {
    return this.context.config.runtimeKind;
  }

  getContext(): ClaudeRunContext {
    return this.context;
  }

  isActive(): boolean {
    return this.session.isActive();
  }

  hasListeners(): boolean {
    return this.sourceListeners.size > 0;
  }

  subscribeToSourceEventBatches(listener: AgentRunSourceEventBatchListener): () => void {
    this.sourceListeners.add(listener);
    this.ensureSubscribed();
    return () => {
      this.sourceListeners.delete(listener);
      if (this.sourceListeners.size === 0) {
        this.unsubscribeFromSession?.();
        this.unsubscribeFromSession = null;
      }
    };
  }

  getPlatformAgentRunId(): string | null {
    return this.session.sessionId ?? null;
  }


  getLifecycleSnapshot() {
    return projectClaudeAgentLifecycleSnapshot({
      ...this.session.getStatusSnapshotSource(),
      isActive: this.isActive(),
    });
  }

  async dispatchUserInput(
    dispatch: AgentRunBackendInputDispatch,
  ): Promise<AgentRunBackendInputDispatchResult> {
    try {
      const result = await this.session.submitInput(
        dispatch.message,
        dispatch.kind === "start_turn"
          ? { kind: "start_turn" }
          : { kind: "append_to_active_turn", turnId: dispatch.turnId },
      );
      if (!result.accepted) {
        // The tracker rejects a mismatched append before anything is written to the CLI.
        const undelivered = dispatch.kind === "append_to_active_turn" &&
          result.code === "CLAUDE_APPEND_TURN_MISMATCH";
        return {
          forwarded: false,
          code: result.code,
          message: result.message,
          turnId: null,
          ...(undelivered ? { undeliveredRetryAsStart: true as const } : {}),
        };
      }
      return {
        forwarded: true,
        turnId: result.turnId,
        platformAgentRunId: this.getPlatformAgentRunId(),
      };
    } catch (error) {
      return {
        forwarded: false,
        code: "RUNTIME_COMMAND_FAILED",
        message: `Failed to send user input for runtime 'claude_agent_sdk': ${String(error)}`,
        turnId: null,
      };
    }
  }

  async approveToolInvocation(
    invocationId: string,
    approved: boolean,
    reason: string | null = null,
  ): Promise<AgentOperationResult> {
    try {
      await this.session.approveTool(invocationId, approved, reason);
      return { accepted: true };
    } catch (error) {
      return {
        accepted: false,
        code: "RUNTIME_COMMAND_FAILED",
        message: `Failed to approve tool for runtime 'claude_agent_sdk': ${String(error)}`,
      };
    }
  }

  async interrupt(turnId: string | null): Promise<AgentOperationResult> {
    if (!turnId) {
      return {
        accepted: false,
        code: NO_ACTIVE_TURN,
        message: "Claude interrupt requires the canonical active turn id from AgentRun.",
      };
    }
    if (this.session.activeTurnId !== turnId) {
      return { accepted: false, code: NO_ACTIVE_TURN, message: `Claude turn '${turnId}' is no longer the active turn.` };
    }
    try {
      await this.session.interrupt(turnId);
      return { accepted: true, turnId };
    } catch (error) {
      return {
        accepted: false,
        code: "RUNTIME_COMMAND_FAILED",
        message: `Failed to interrupt run for runtime 'claude_agent_sdk': ${String(error)}`,
      };
    }
  }

  async terminate(): Promise<AgentOperationResult> {
    try {
      await this.session.terminate();
      this.unsubscribeFromSession?.();
      this.unsubscribeFromSession = null;
      return {
        accepted: true,
      };
    } catch (error) {
      return {
        accepted: false,
        code: "RUNTIME_COMMAND_FAILED",
        message: `Failed to terminate run for runtime 'claude_agent_sdk': ${String(error)}`,
      };
    }
  }

  /**
   * Claude takes a new Agent Tools list from its next model call: the session is re-resolved against the tools
   * available now (replaced only when that changed it) and the CLI re-lists over its held GET stream; later process
   * generations read the run context.
   */
  async applyDefinitionTools(definition: AgentDefinition): Promise<AgentRunToolListApplyResult> {
    const exposure = resolveRuntimeAgentToolExposure(definition, this.context.config.memberExecutionContext);
    const before = this.getToolNames();
    const after = this.session.applyToolExposure(exposure);
    return { kind: isSameToolNameSet(before, after) ? "unchanged" : "applied", toolNames: [...after] };
  }

  getToolNames(): readonly string[] {
    return this.session.getAgentToolNames();
  }

  /**
   * Links the definition's skills the run does not have yet into the workspace's `.claude/skills`; the Claude CLI
   * lists a folder linked mid-session from its next turn.
   */
  applyDefinitionSkills(definition: AgentDefinition): Promise<void> {
    return this.context.runtimeContext.requireWorkspaceSkills().addFrom(definition);
  }

  private ensureSubscribed(): void {
    if (this.unsubscribeFromSession) {
      return;
    }
    this.unsubscribeFromSession = this.session.subscribeRuntimeEvents((event) => {
      const convertedEvents = labelRuntimeFailures(this.eventConverter.convert(event), this.runtimeKind, this.session.generationAccountId);
      if (convertedEvents.length === 0) {
        return;
      }
      void this.publishSourceEvents(convertedEvents).catch((error: unknown) => {
        logger.error(
          `Failed to process Claude runtime event for run '${this.runId}': ${String(error)}`,
        );
      });
    });
  }

  private async publishSourceEvents(events: readonly import("../../../domain/agent-run-event.js").AgentRunEvent[]): Promise<void> {
    for (const listener of this.sourceListeners) {
      await listener(events);
    }
    this.lateClassification.observe(events);
  }
}
