import { type ProcessAccount } from "../../../../runtime-management/runtime-accounts/runtime-account-types.js";
import { stampRuntimeFailures } from "../../shared/runtime-account-failures.js";
import { randomUUID } from "node:crypto";
import { LateUsageLimitClassification } from "../../shared/late-usage-limit-classification.js";
import { NO_ACTIVE_TURN, type AgentOperationResult } from "../../../domain/agent-operation-result.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../domain/agent-run-event.js";
import type {
  AgentRunBackend,
  AgentRunSourceEventBatchListener,
  AgentRunToolListApplyResult,
} from "../../agent-run-backend.js";
import type { AgentDefinition } from "../../../../agent-definition/domain/models.js";
import type { AgentToolMcpRunSessionExposure } from "../../../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import { resolveRuntimeAgentToolExposure } from "../../../shared/runtime-agent-tool-exposure.js";
import { isSameToolNameSet } from "../../shared/runtime-session-reopen.js";
import type { AgentRunBackendInputDispatch, AgentRunBackendInputDispatchResult } from "../../../input/agent-run-input-contract.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../domain/agent-runtime-lifecycle-snapshot.js";
import type { AgyRunContext } from "./agy-agent-run-context.js";
import { AgyStreamProcess } from "../stream/agy-stream-process.js";
import { buildAgyUserMessageText } from "../input/agy-user-message-text.js";
import { AgyStreamEventConverter, type AgyStreamEventConverterOptions } from "../stream/agy-stream-event-converter.js";
import { recordAgyProviderDiagnostic } from "../stream/agy-provider-diagnostic-sink.js";
import { AGY_DEFAULT_BRAIN_ROOT } from "../stream/agy-brain-file.js";
import { scanAgyTaskExitMessages } from "../stream/agy-task-exit-message-reader.js";
import { readAgyNativeImagePath } from "../stream/agy-step-output-reader.js";
import { readAgyNativeToolArguments } from "../stream/agy-native-tool-arguments-reader.js";
import { readAgyNativeToolResult } from "../stream/agy-native-tool-result-reader.js";
import type { AgyStreamMessage } from "../stream/agy-stream-message.js";
import { AgyBackgroundTaskMonitor } from "../stream/agy-background-task-monitor.js";
import { buildBackgroundTaskUpdatedPayload, type AgentBackgroundTask } from "../../../domain/agent-background-task.js";
import type { SkillService } from "../../../../skills/services/skill-service.js";
import { workspaceCollisionPolicyForScope } from "../../shared/workspace-skill-collision-policy.js";
import { addAgyRunCapsuleSkills, type AgyRunCapsule } from "../capsule/agy-run-capsule.js";

/** The run's Agent Tools session. */
export type AgyAgentToolsBinding = Readonly<{
  runSessions: AgentToolMcpRunSessionExposure;
}>;

/** The run's capsule (its skill links and manifest) and the catalog its definition's skills resolve through. */
export type AgyCapsuleSkillsBinding = Readonly<{
  capsule: AgyRunCapsule;
  skillService: Pick<SkillService, "resolveConfiguredSkillBindingsForAgent" | "resolveSkillScope">;
}>;

export class AgyAgentRunBackend implements AgentRunBackend {
  readonly backgroundTaskInspection = { kind: 'event-stream', current: () => this.backgroundTasks.list() } as const;
  readonly backgroundTaskNotices = { kind: "unsupported" } as const;
  readonly compactionRecovery = { kind: "unsupported" } as const;
  readonly inputCapabilities = { activeTurnAppend: "unsupported" } as const;
  private readonly listeners = new Set<AgentRunSourceEventBatchListener>();
  private readonly converter: AgyStreamEventConverter;
  /** autobyteus-646 R-16: AGY gives no usage-limit signal; its limits read after a terminal error classifies it. */
  private readonly lateClassification: LateUsageLimitClassification;
  private readonly backgroundTasks: AgyBackgroundTaskMonitor;
  private eventQueue: Promise<void> = Promise.resolve();
  private active = true;
  private processAlive = true;
  private turnId: string | null = null;
  private phase: AgentRuntimeLifecycleSnapshot["phase"] = "idle";
  private cancelled = false;
  private stepLookup: AbortController | null = null;
  private readonly agentToolSessions: AgentToolMcpRunSessionExposure;
  /** Skill adds, one after another. */
  private skillAdds: Promise<void> = Promise.resolve();

  constructor(private readonly context: AgyRunContext, private readonly process: AgyStreamProcess,
    converterOptions: AgyStreamEventConverterOptions, agentTools: AgyAgentToolsBinding,
    private readonly capsuleSkills: AgyCapsuleSkillsBinding, private readonly account: ProcessAccount | null,
    /** Where AGY keeps this run's own files: under the home of the run's account. */
    private readonly brainRoot: string = AGY_DEFAULT_BRAIN_ROOT) {
    this.agentToolSessions = agentTools.runSessions;
    this.lateClassification = new LateUsageLimitClassification({ runId: context.runId, runtimeKind: context.config.runtimeKind,
      llmModelIdentifier: () => context.config.llmModelIdentifier, deliver: (events) => this.enqueue(() => this.deliver(events)) });
    const conversationId = context.runtimeContext.conversationId;
    // Background-task changes arrive between turns, so they bypass turn-scoped message handling.
    this.backgroundTasks = new AgyBackgroundTaskMonitor({ runId: context.runId, conversationId,
      scanExitMessages: (skipFiles) => scanAgyTaskExitMessages(conversationId, skipFiles, brainRoot),
      emit: (tasks) => this.enqueue(() => this.deliver(tasks.map((task) => this.backgroundTaskEvent(task)))) });
    this.converter = new AgyStreamEventConverter(context.runId, conversationId, context.config.llmModelIdentifier,
      (diagnostic) => {
        if (!context.config.memoryDir) return;
        void recordAgyProviderDiagnostic(context.config.memoryDir, diagnostic)
          .catch(() => console.warn(`AGY_PROVIDER_DIAGNOSTIC_WRITE_FAILED: run=${context.runId}`));
      },
      (stepIndex) => readAgyNativeImagePath(conversationId, stepIndex, brainRoot),
      (steps) => this.backgroundTasks.track(steps), converterOptions);
    process.subscribe((message) => {
      if (message.event === "init") return;
      this.enqueue(() => this.handleMessage(message));
    });
    process.onClose(() => this.handleClose());
  }

  get runId(): string { return this.context.runId; }
  processAccount() { return this.account; }
  get runtimeKind() { return this.context.config.runtimeKind; }
  getContext(): AgyRunContext { return this.context; }
  isActive(): boolean { return this.active && this.processAlive; }
  getPlatformAgentRunId(): string { return this.context.runtimeContext.conversationId; }
  getLifecycleSnapshot(): AgentRuntimeLifecycleSnapshot {
    return { availability: this.isActive() ? "active" : "offline", phase: this.phase,
      currentTurn: this.turnId ? { kind: "IDENTIFIED", turnId: this.turnId } : { kind: "NONE" } };
  }
  subscribeToSourceEventBatches(listener: AgentRunSourceEventBatchListener): () => void {
    this.listeners.add(listener); return () => this.listeners.delete(listener);
  }

  async dispatchUserInput(dispatch: AgentRunBackendInputDispatch): Promise<AgentRunBackendInputDispatchResult> {
    if (dispatch.kind !== "start_turn") return { forwarded: false, code: "UNSUPPORTED_RUNTIME_COMMAND", message: "AGY cannot append to an active turn.", turnId: null };
    if (!this.isActive() || this.turnId) return { forwarded: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT", message: "AGY is unavailable or already running a turn.", turnId: null };
    const turnId = randomUUID();
    this.turnId = turnId; this.phase = "running"; this.cancelled = false;
    try {
      const started = this.converter.startTurn(turnId);
      this.enqueue(() => this.deliver(started));
      await this.eventQueue;
      if (!this.isActive() || this.cancelled) throw new Error("AGY_TURN_CANCELLED");
      await this.process.sendUserMessage(buildAgyUserMessageText(dispatch.message));
      return { forwarded: true, turnId, platformAgentRunId: this.getPlatformAgentRunId() };
    } catch {
      if (this.active) {
        this.cancelled = true; this.active = false; this.processAlive = false; this.phase = "error";
        this.stepLookup?.abort();
        void this.process.stop().catch((error) => console.warn("AGY_EXACT_STOP_FAILED", error));
        this.enqueue(async () => { await this.deliver(this.converter.interrupt()); this.turnId = null; });
        this.backgroundTasks.stopAll();
      }
      await this.eventQueue;
      return { forwarded: false, code: "RUNTIME_COMMAND_FAILED", message: "Antigravity could not accept this message.", turnId: null };
    }
  }

  async approveToolInvocation(): Promise<AgentOperationResult> {
    return { accepted: false, code: "UNSUPPORTED_RUNTIME_COMMAND", message: "AGY headless runs have no interactive tool approval response." };
  }

  async interrupt(turnId: string | null): Promise<AgentOperationResult> {
    if (!turnId || this.turnId !== turnId) return { accepted: false, code: NO_ACTIVE_TURN, message: "AGY has no matching active turn." };
    this.cancelled = true; this.active = false; this.processAlive = false;
    this.stepLookup?.abort();
    const stopped = this.process.stop();
    this.enqueue(async () => {
      await this.deliver(this.converter.interrupt());
      this.turnId = null; this.phase = "error";
    });
    this.backgroundTasks.stopAll();
    await Promise.all([stopped, this.eventQueue]);
    return { accepted: true, turnId };
  }

  /**
   * Resolves the definition against the tools available now (an unchanged definition too: a configured MCP tool
   * may have come or gone). AGY re-lists its Agent Tools over the held GET stream when the session is replaced, so
   * a change applies from its next model call.
   */
  async applyDefinitionTools(definition: AgentDefinition): Promise<AgentRunToolListApplyResult> {
    const exposure = resolveRuntimeAgentToolExposure(definition, this.context.config.memberExecutionContext);
    const before = this.getToolNames();
    const descriptor = this.agentToolSessions.replaceForRun({ runId: this.runId, runtimeExposure: exposure });
    return { kind: isSameToolNameSet(before, descriptor.enabledTools) ? "unchanged" : "applied", toolNames: [...descriptor.enabledTools] };
  }

  getToolNames(): readonly string[] {
    return [...this.agentToolSessions.describeForRun(this.runId).enabledTools];
  }

  /**
   * Links the definition's skills the run does not have yet into its capsule (`.agents/skills`) and its manifest,
   * so a resume keeps them. Whether a live AGY process lists a new folder is not proven; the skill notice gives the
   * agent its path either way. No release ordering is needed: the capsule is this run's own and kept for resume.
   */
  applyDefinitionSkills(definition: AgentDefinition): Promise<void> {
    const { capsule, skillService } = this.capsuleSkills;
    const next = this.skillAdds.then(() => addAgyRunCapsuleSkills({
      capsule, runId: this.runId, agentDefinitionId: this.context.config.agentDefinitionId,
      bindings: skillService.resolveConfiguredSkillBindingsForAgent(definition),
      workspaceCollisionPolicy: workspaceCollisionPolicyForScope(skillService.resolveSkillScope(definition)),
    })).catch((error: unknown) => {
      console.warn(`AGY_CAPSULE_SKILLS_ADD_FAILED: run=${this.runId}: ${String(error)}`);
    });
    this.skillAdds = next;
    return next;
  }

  async terminate(): Promise<AgentOperationResult> {
    if (this.turnId) return this.interrupt(this.turnId);
    this.active = false;
    this.stepLookup?.abort();
    await this.process.stop();
    this.processAlive = false;
    this.backgroundTasks.stopAll();
    await this.eventQueue;
    return { accepted: true };
  }

  private async handleMessage(message: AgyStreamMessage): Promise<void> {
    if (!this.turnId || this.cancelled) return;
    const turnId = this.turnId;
    const lookup = this.converter.getPendingNativeToolArgumentLookup(message);
    const resultLookup = this.converter.getPendingNativeToolResultLookup(message);
    let nativeArguments: Record<string, unknown> | null = null;
    let nativeResult: { text: string } | null = null;
    if (lookup || resultLookup) {
      if (!this.isActive()) return;
      const controller = new AbortController();
      this.stepLookup = controller;
      try {
        // Optional observability must not turn a valid provider event into process failure.
        if (lookup) {
          try {
            nativeArguments = await readAgyNativeToolArguments(this.context.runtimeContext.conversationId, lookup,
              { signal: controller.signal, brainRoot: this.brainRoot });
          } catch { nativeArguments = null; }
        }
        if (resultLookup && !controller.signal.aborted) {
          try {
            const read = await readAgyNativeToolResult(this.context.runtimeContext.conversationId, resultLookup,
              { signal: controller.signal, brainRoot: this.brainRoot });
            if ("text" in read) nativeResult = read;
            else if (!controller.signal.aborted) console.warn(
              `AGY_TOOL_RESULT_UNRECOVERED run=${this.runId} step=${resultLookup.stepIndex} tool=${resultLookup.toolName} reason=${read.reason}`);
          } catch { nativeResult = null; }
        }
      } finally {
        this.stepLookup = null;
      }
      if (controller.signal.aborted || this.turnId !== turnId || this.cancelled || !this.isActive()) return;
    }
    const events = this.converter.convert(message, nativeArguments, nativeResult);
    if (message.event === "result") {
      this.turnId = null;
      this.phase = this.processAlive ? "idle" : "error";
    }
    await this.deliver(events);
  }

  private async deliver(events: readonly AgentRunEvent[]): Promise<void> {
    if (!events.length) return;
    const stamped = stampRuntimeFailures(events, this.account);
    for (const listener of this.listeners) await listener(stamped);
    this.lateClassification.observe(stamped);
  }

  private enqueue(task: () => Promise<void>): void {
    this.eventQueue = this.eventQueue.then(task).catch(() => {
      // Source-listener failures stop this backend; the app still owns public delivery.
      this.active = false; this.processAlive = false; this.phase = "error";
      this.stepLookup?.abort();
      void this.process.stop().catch((error) => console.warn("AGY_EXACT_STOP_FAILED", error));
      this.backgroundTasks.stopAll();
    });
  }

  private backgroundTaskEvent(task: AgentBackgroundTask): AgentRunEvent {
    return { eventType: AgentRunEventType.BACKGROUND_TASK_UPDATED, runId: this.runId,
      payload: buildBackgroundTaskUpdatedPayload(task), statusHint: null };
  }

  private handleClose(): void {
    const hadPendingLookup = this.stepLookup !== null;
    this.stepLookup?.abort();
    if (!this.processAlive) return;
    this.processAlive = false;
    this.backgroundTasks.stopAll();
    if (this.cancelled) return;
    // A close during the await invalidates this turn's queued provider messages as
    // well as the pending step. A result already queued without an await retains
    // the existing result-before-close behavior.
    if (hadPendingLookup) this.cancelled = true;
    this.enqueue(async () => {
      if (!this.turnId) { this.active = false; this.phase = "error"; return; }
      const events: AgentRunEvent[] = [{
        eventType: AgentRunEventType.ERROR, runId: this.runId, statusHint: "ERROR",
        payload: { code: "AGY_PROCESS_ERROR", message: "Antigravity runtime stopped unexpectedly.", turn_id: this.turnId },
      }, ...this.converter.interrupt()];
      await this.deliver(events);
      this.turnId = null; this.active = false; this.phase = "error";
    });
  }
}
