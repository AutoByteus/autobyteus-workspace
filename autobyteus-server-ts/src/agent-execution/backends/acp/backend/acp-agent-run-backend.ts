import { labelRuntimeFailures } from "../../shared/runtime-account-failures.js";
import { randomUUID } from "node:crypto";
import { LateUsageLimitClassification } from "../../shared/late-usage-limit-classification.js";
import { NO_ACTIVE_TURN, type AgentOperationResult } from "../../../domain/agent-operation-result.js";
import type { AgentRunEvent } from "../../../domain/agent-run-event.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../domain/agent-runtime-lifecycle-snapshot.js";
import type { AgentRunBackendInputDispatch, AgentRunBackendInputDispatchResult } from "../../../input/agent-run-input-contract.js";
import type {
  AgentRunBackend,
  AgentRunSourceEventBatchListener,
  AgentRunToolListApplyResult,
} from "../../agent-run-backend.js";
import type { SystemInstructionTraceRecord } from "autobyteus-ts";
import type { AgentDefinition } from "../../../../agent-definition/domain/models.js";
import type { AgentToolMcpRunSessionExposure } from "../../../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import { PendingSystemInstructionEvent } from "../../../events/pending-system-instruction-event.js";
import { resolveRuntimeAgentToolExposure } from "../../../shared/runtime-agent-tool-exposure.js";
import {
  isSameToolNameSet,
  runtimeSessionReopenFailedResult,
} from "../../shared/runtime-session-reopen.js";
import { buildAcpPromptBlocks } from "../input/acp-prompt-builder.js";
import {
  AcpSessionEventSink,
  AcpSessionLauncher,
  type AcpPreparationOwner,
} from "../session/acp-session-launcher.js";
import type { AcpRunContext } from "./acp-agent-run-context.js";
import type { RunWorkspaceSkills } from "../../shared/run-workspace-skills.js";

const logger = { warn: (...args: unknown[]) => console.warn(...args) };

export type AcpAgentRunBackendInput = Readonly<{
  context: AcpRunContext;
  /** The directory the run's session was opened in; a reopen opens the session there again. */
  workingDirectory: string;
  /** The run's composed instructions; a reopen gives them to the new launch again (re-sent, not recomposed). */
  instructions: string;
  /** The single holder of the run's process, connection and session; the backend keeps no copies. */
  owner: AcpPreparationOwner;
  /** The run's workspace skill links (released by `cleanup`); a skill added mid-run is linked through it. */
  workspaceSkills: RunWorkspaceSkills;
  /** The sink of the session the owner holds now. */
  sink: AcpSessionEventSink;
  launcher: AcpSessionLauncher;
  agentTools: Readonly<{
    runSessions: AgentToolMcpRunSessionExposure;
    /** The Agent Tools names the session was opened with. */
    openedToolNames: readonly string[];
  }>;
  pendingSystemInstruction: SystemInstructionTraceRecord | null;
  /** Releases run-owned resources (what the owner holds, and the skill links) once, on terminate or failure. */
  cleanup: () => Promise<void>;
}>;

/**
 * The public ACP run boundary: turn id allocation for input turns (the session allocates the ids of the turns the
 * agent starts itself, provider-started turns), ordered event publication, lifecycle
 * snapshot, and fail/terminate semantics. Session, bridge and converter stay internal.
 *
 * The agent reads its tool list only when a session is opened: after a definition change the
 * next input turn start reopens the session (`reopenPending`). The open process is ended first, then a
 * new one restores the same session with the new list and the run's instructions. If that fails the run has no runtime session
 * (it stays active and idle) until the next turn start tries again.
 */
export class AcpAgentRunBackend implements AgentRunBackend {
  readonly backgroundTaskInspection = { kind: 'unsupported' } as const;
  readonly backgroundTaskNotices = { kind: "unsupported" } as const;
  readonly compactionRecovery = { kind: "unsupported" } as const;
  /** The agent takes a message into a turn it started itself; a message's own turn ends before the next one starts. */
  get inputCapabilities() {
    return { activeTurnAppend: this.input.owner.session?.activeTurnOrigin === "provider" ? "supported" : "unsupported" } as const;
  }
  private readonly listeners = new Set<AgentRunSourceEventBatchListener>();
  private readonly pendingSystemInstruction: PendingSystemInstructionEvent;
  private eventQueue: Promise<void> = Promise.resolve();
  private active = true;
  private failed = false;
  private sink: AcpSessionEventSink;
  /** The Agent Tools names the open session was opened with: what the agent has now. */
  private openedToolNames: readonly string[];
  /** The run's Agent Tools changed since the session was opened: the next input turn start reopens it. */
  private reopenPending = false;

  /** autobyteus-646 R-16: an ACP runtime gives no usage-limit signal; its limits read after a terminal error classifies it. */
  private readonly lateClassification: LateUsageLimitClassification;

  constructor(private readonly input: AcpAgentRunBackendInput) {
    this.lateClassification = new LateUsageLimitClassification({ runId: input.context.runId, runtimeKind: input.context.config.runtimeKind,
      llmModelIdentifier: () => input.context.config.llmModelIdentifier, deliver: (events) => this.publish(events) });
    this.pendingSystemInstruction = new PendingSystemInstructionEvent(input.pendingSystemInstruction);
    this.sink = input.sink;
    this.openedToolNames = [...input.agentTools.openedToolNames];
  }

  get runId(): string { return this.input.context.runId; }
  processAccountId() { return this.input.owner.process ? this.input.owner.accountId : null; }
  get runtimeKind() { return this.input.context.config.runtimeKind; }
  getContext(): AcpRunContext { return this.input.context; }
  isActive(): boolean { return this.active; }
  getPlatformAgentRunId(): string { return this.input.context.runtimeContext.sessionId; }


  getLifecycleSnapshot(): AgentRuntimeLifecycleSnapshot {
    const turnId = this.input.owner.session?.activeTurnId ?? null;
    return {
      availability: this.active ? "active" : "offline",
      phase: this.failed ? "error" : turnId ? "running" : "idle",
      currentTurn: turnId ? { kind: "IDENTIFIED", turnId } : { kind: "NONE" },
    };
  }

  subscribeToSourceEventBatches(listener: AgentRunSourceEventBatchListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Session event sink; also used by the factory wiring. */
  publish(events: readonly AgentRunEvent[]): void {
    if (events.length === 0) return;
    const stamped = labelRuntimeFailures(events, this.runtimeKind, this.input.owner.accountId);
    this.eventQueue = this.eventQueue
      .then(async () => {
        for (const listener of this.listeners) await listener(stamped);
        this.lateClassification.observe(stamped);
      })
      .catch((error: unknown) => {
        // A failing source listener stops this backend; AgentRun owns public delivery.
        logger.warn(`ACP_EVENT_PUBLISH_FAILED: run=${this.runId}: ${String(error)}`);
        void this.shutdown(true);
      });
  }

  /** Session failure sink: the run becomes inactive and its process is stopped. */
  handleSessionFailure(): void {
    this.failed = true;
    void this.shutdown(false);
  }

  async dispatchUserInput(dispatch: AgentRunBackendInputDispatch): Promise<AgentRunBackendInputDispatchResult> {
    if (dispatch.kind === "append_to_active_turn") {
      try {
        return this.joinAgentTurn(dispatch);
      } catch (error) {
        return this.dispatchFailed(error);
      }
    }
    const refusal = this.startRefusal();
    if (refusal) return refusal;
    // A turn start is where the session takes new tools, and where a failed reopen is retried.
    if (this.reopenPending || !this.input.owner.session) {
      const failed = await this.reopenWithCurrentTools();
      if (failed) return failed;
    }
    const session = this.input.owner.session;
    if (!session) {
      return { forwarded: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT", message: "The runtime has no open session.", turnId: null };
    }
    try {
      await this.pendingSystemInstruction.publishOnce(this.runId, this.listeners);
      // Reopening and publishing can yield to a provider turn. Recheck just before sending.
      const lateRefusal = this.startRefusal();
      if (lateRefusal) return lateRefusal;
      const prompt = buildAcpPromptBlocks(dispatch.message);
      const turnId = randomUUID();
      this.publish(session.startTurn(turnId, prompt));
      await this.eventQueue;
      return { forwarded: true, turnId, platformAgentRunId: this.getPlatformAgentRunId() };
    } catch (error) {
      return this.dispatchFailed(error);
    }
  }

  private startRefusal(): AgentRunBackendInputDispatchResult | null {
    const running = this.input.owner.session;
    // The agent woke after the start was claimed. Nothing was sent: let admission reclaim
    // the same FIFO entry as an append if that turn still runs.
    if (this.active && running?.activeTurnId && running.activeTurnOrigin === "provider") {
      return { forwarded: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT", message: "The agent is running a turn it started on its own.",
        turnId: null, undeliveredRetryAsStart: true };
    }
    if (!this.active || running?.activeTurnId) {
      return { forwarded: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT", message: "The runtime is unavailable or already running a turn.", turnId: null };
    }
    return null;
  }

  private dispatchFailed(error: unknown): AgentRunBackendInputDispatchResult {
    return { forwarded: false, code: "RUNTIME_COMMAND_FAILED", message: `${this.input.launcher.agentLabel} could not accept this message: ${String(error)}`, turnId: null };
  }

  private joinAgentTurn(dispatch: Extract<AgentRunBackendInputDispatch, { kind: "append_to_active_turn" }>): AgentRunBackendInputDispatchResult {
    if (!this.active || !this.input.owner.session?.joinTurn(dispatch.turnId, buildAcpPromptBlocks(dispatch.message))) {
      return { forwarded: false, code: "ACP_TURN_NOT_ACCEPTING_INPUT", message: "The turn ended before it took this message.",
        turnId: null, undeliveredRetryAsStart: true };
    }
    return { forwarded: true, turnId: dispatch.turnId, platformAgentRunId: this.getPlatformAgentRunId() };
  }

  async approveToolInvocation(invocationId: string, approved: boolean, reason: string | null = null): Promise<AgentOperationResult> {
    const session = this.input.owner.session;
    // With no session none can be pending: a reopen runs only with no active turn.
    if (!session) return { accepted: false, code: "NO_PENDING_APPROVAL", message: "No tool approval is pending." };
    const result = session.approve(invocationId, approved, reason);
    await this.eventQueue;
    return result.accepted ? { accepted: true } : { accepted: false, code: result.code, message: result.message };
  }

  async interrupt(turnId: string | null): Promise<AgentOperationResult> {
    if (!turnId) return { accepted: false, code: NO_ACTIVE_TURN, message: "Interrupt requires the active turn id." };
    const session = this.input.owner.session;
    if (!session) return { accepted: false, code: NO_ACTIVE_TURN, message: "No matching active turn." };
    try {
      if (!(await session.cancel(turnId))) {
        return { accepted: false, code: NO_ACTIVE_TURN, message: "No matching active turn." };
      }
      return { accepted: true, turnId };
    } catch (error) {
      return { accepted: false, code: "RUNTIME_COMMAND_FAILED", message: `Interrupt failed: ${String(error)}` };
    }
  }

  async terminate(): Promise<AgentOperationResult> {
    await this.shutdown(false);
    await this.eventQueue;
    return { accepted: true };
  }

  /**
   * Resolves the definition against the tools available now (an unchanged definition too: a configured MCP tool
   * may have come or gone). The server enforces the new list at once; the agent takes it when its session is
   * reopened, at the next input turn start (`reopenPending`). A change reverted before then needs no reopen.
   */
  async applyDefinitionTools(definition: AgentDefinition): Promise<AgentRunToolListApplyResult> {
    const { runSessions } = this.input.agentTools;
    const exposure = resolveRuntimeAgentToolExposure(definition, this.input.context.config.memberExecutionContext);
    const descriptor = runSessions.replaceForRun({ runId: this.runId, runtimeExposure: exposure });
    this.reopenPending = !isSameToolNameSet(descriptor.enabledTools, this.openedToolNames);
    return this.reopenPending
      ? { kind: "on_next_turn", toolNames: [...descriptor.enabledTools] }
      : { kind: "unchanged", toolNames: [...this.openedToolNames] };
  }

  getToolNames(): readonly string[] {
    return [...this.openedToolNames];
  }

  /**
   * Links the definition's skills the run does not have yet into the workspace's skill folder of the run's agent
   * (its launch profile's materializer). Whether the agent lists a new folder before its next launch is not proven;
   * the skill notice gives the agent its path either way.
   */
  applyDefinitionSkills(definition: AgentDefinition): Promise<void> {
    return this.input.workspaceSkills.addFrom(definition);
  }

  /**
   * End first, then restore (two live processes never hold one session):
   * 1. the open session is ended as a reopen: its sink is detached first, so its exit is not a
   *    run failure, and the run's skills stay (they belong to `cleanup`);
   * 2. a new process restores the same session into the owner with the current descriptor and the
   *    run's instructions.
   * On failure the half-opened process is ended, the run is left with no runtime session,
   * `reopenPending` stays set, and the dispatch fails with a plain message (the input is not sent).
   */
  private async reopenWithCurrentTools(): Promise<AgentRunBackendInputDispatchResult | null> {
    const { owner, launcher, context } = this.input;
    await this.endSessionAsReopen();
    let openedWith: readonly string[];
    try {
      const descriptor = this.input.agentTools.runSessions.describeForRun(this.runId);
      const sink = new AcpSessionEventSink();
      this.sink = sink;
      await launcher.open({
        owner, runId: this.runId, config: context.config,
        workingDirectory: this.input.workingDirectory,
        descriptor, sink, assertAccepting: () => this.assertActive(),
        instructions: this.input.instructions,
        mode: "restore", sessionId: this.getPlatformAgentRunId(),
      });
      sink.bind(this);
      openedWith = descriptor.enabledTools;
    } catch (error) {
      await this.endSessionAsReopen();
      this.reopenPending = true;
      logger.warn(`ACP_REOPEN_FAILED: run=${this.runId}: ${String(error)}`);
      return runtimeSessionReopenFailedResult(error);
    }
    this.openedToolNames = [...openedWith];
    this.reopenPending = !isSameToolNameSet(
      this.input.agentTools.runSessions.describeForRun(this.runId).enabledTools,
      this.openedToolNames,
    );
    return null;
  }

  /** Ends whatever the owner holds, its sink detached first; never `cleanup` (the skills stay). */
  private async endSessionAsReopen(): Promise<void> {
    this.sink.detach();
    try {
      await AcpSessionLauncher.end(this.input.owner);
    } catch (error) {
      logger.warn(`ACP_REOPEN_END_FAILED: run=${this.runId}: ${String(error)}`);
    }
  }

  private assertActive(): void {
    if (!this.active) throw new Error("The run was stopped.");
  }

  private async shutdown(dropEvents: boolean): Promise<void> {
    this.active = false;
    const closing = this.input.owner.session?.close() ?? [];
    if (!dropEvents) this.publish(closing);
    await this.input.cleanup();
  }
}
