import { type ProcessAccount } from "../../../../runtime-management/runtime-accounts/runtime-account-types.js";
import { stampRuntimeFailures } from "../../shared/runtime-account-failures.js";
import { randomUUID } from "node:crypto";
import { LateUsageLimitClassification } from "../../shared/late-usage-limit-classification.js";
import { NO_ACTIVE_TURN, type AgentOperationResult } from "../../../domain/agent-operation-result.js";
import { AgentCreationError, SavedRuntimeSessionMissingError } from "../../../errors.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../domain/agent-run-event.js";
import type {
  AgentRunBackend,
  AgentRunSourceEventBatchListener,
  AgentRunToolListApplyResult,
} from "../../agent-run-backend.js";
import type { AgentDefinition } from "../../../../agent-definition/domain/models.js";
import type { AgentToolMcpRunSessionExposure } from "../../../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import { profileKindOf } from "../../../domain/agent-run-config.js";
import { resolveRuntimeAgentToolExposure } from "../../../shared/runtime-agent-tool-exposure.js";
import { isSameToolNameSet } from "../../shared/runtime-session-reopen.js";
import type { AgentRunBackendInputDispatch, AgentRunBackendInputDispatchResult } from "../../../input/agent-run-input-contract.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../domain/agent-runtime-lifecycle-snapshot.js";
import type { AgyRunContext } from "./agy-agent-run-context.js";
import type { AgyStreamProcess } from "../stream/agy-stream-process.js";
import { AgyStartupRefusedError } from "../stream/agy-startup-refused-error.js";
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

/** Opens the run's conversation in a new program. `own` receives the program before it starts, so it can be stopped. */
export type AgyProgramOpener = (
  assertAccepting: () => void,
  own: (process: AgyStreamProcess, account: ProcessAccount | null) => void,
) => Promise<void>;

/**
 * What the run can do; every state but `ended` is an active run. A Stop ends the program, not the run: `stopped` until the
 * next turn opens the conversation in a new program (`opening`), and then `running` again.
 */
type AgyRunState = "running" | "stopped" | "opening" | "ended";

const refusedInput = (code: string, message: string): AgentRunBackendInputDispatchResult =>
  ({ forwarded: false, code, message, turnId: null });

/**
 * The answer to a start that `terminate` overtook while the conversation was reopening: nothing was published or written.
 * Every `terminate` that can meet a start has fenced the run's input first, so AgentRun cancels this input as it cancels
 * what waits behind it, without an error.
 */
const CANCELLED_START: AgentRunBackendInputDispatchResult = { forwarded: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT",
  message: "The agent ended before it took this message.", turnId: null, undeliveredRetryAsStart: true };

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
  private state: AgyRunState = "running";
  /** The program started last. It is replaced only once `stop()` has proven its end, so two never run at once. */
  private process!: AgyStreamProcess;
  /** The start that has not answered yet. */
  private pendingStart: Promise<AgentRunBackendInputDispatchResult> | null = null;
  /** `terminate` was asked: a start still under way is then cancelled, not failed. */
  private terminating = false;
  private turnId: string | null = null;
  private phase: AgentRuntimeLifecycleSnapshot["phase"] = "idle";
  private cancelled = false;
  private stepLookup: AbortController | null = null;
  private readonly agentToolSessions: AgentToolMcpRunSessionExposure;
  /** Skill adds, one after another. */
  private skillAdds: Promise<void> = Promise.resolve();

  constructor(private readonly context: AgyRunContext, process: AgyStreamProcess, private readonly reopen: AgyProgramOpener,
    converterOptions: AgyStreamEventConverterOptions, agentTools: AgyAgentToolsBinding,
    private readonly capsuleSkills: AgyCapsuleSkillsBinding, private account: ProcessAccount | null,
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
      // An ended run's late result reports no task: its program is gone.
      (steps) => { if (this.state === "running") this.backgroundTasks.track(steps); }, converterOptions);
    this.adopt(process);
  }

  get runId(): string { return this.context.runId; }
  processAccount() { return this.account; }
  get runtimeKind() { return this.context.config.runtimeKind; }
  getContext(): AgyRunContext { return this.context; }
  isActive(): boolean { return this.state !== "ended"; }
  getPlatformAgentRunId(): string { return this.context.runtimeContext.conversationId; }
  getLifecycleSnapshot(): AgentRuntimeLifecycleSnapshot {
    return { availability: this.isActive() ? "active" : "offline", phase: this.phase,
      currentTurn: this.turnId ? { kind: "IDENTIFIED", turnId: this.turnId } : { kind: "NONE" } };
  }
  subscribeToSourceEventBatches(listener: AgentRunSourceEventBatchListener): () => void {
    this.listeners.add(listener); return () => this.listeners.delete(listener);
  }

  dispatchUserInput(dispatch: AgentRunBackendInputDispatch): Promise<AgentRunBackendInputDispatchResult> {
    // `terminate` waits for this same promise: AgentRun continues on it first, so the message is settled before it closes.
    const start = this.startTurn(dispatch);
    this.pendingStart = start;
    const answered = () => { if (this.pendingStart === start) this.pendingStart = null; };
    void start.then(answered, answered);
    return start;
  }

  private async startTurn(dispatch: AgentRunBackendInputDispatch): Promise<AgentRunBackendInputDispatchResult> {
    if (dispatch.kind !== "start_turn") return refusedInput("UNSUPPORTED_RUNTIME_COMMAND", "AGY cannot append to an active turn.");
    if (!this.isActive() || this.turnId) return refusedInput("AGENT_RUN_NOT_ACCEPTING_INPUT", "AGY is unavailable or already running a turn.");
    if (this.state === "stopped") {
      try { await this.openProgram(); } catch (error) {
        if (!this.terminating) return this.endAfterFailedOpening(error);
      }
      // Ended while it reopened: no turn is published and nothing is written.
      if (this.terminating) return CANCELLED_START;
    }
    const turnId = randomUUID();
    this.turnId = turnId; this.phase = "running"; this.cancelled = false;
    try {
      const started = this.converter.startTurn(turnId);
      this.enqueue(() => this.deliver(started));
      await this.eventQueue;
      if (this.state !== "running") throw new Error("AGY_TURN_CANCELLED");
      await this.process.sendUserMessage(buildAgyUserMessageText(dispatch.message));
      return { forwarded: true, turnId, platformAgentRunId: this.getPlatformAgentRunId() };
    } catch {
      // A Stop or `terminate` came before the text was written. That is no failed start: the turn is published and closed
      // as interrupted, so the message ends with it and shows no error. After a Stop the run stays `stopped`, and what
      // waits behind this message follows.
      if (this.state === "stopped" || this.terminating) {
        await this.eventQueue;
        return { forwarded: true, turnId, platformAgentRunId: this.getPlatformAgentRunId(), interruptedBeforeDelivery: true };
      }
      if (this.state === "running") {
        this.endRun();
        this.closeTurn("error");
      }
      await this.eventQueue;
      return refusedInput("RUNTIME_COMMAND_FAILED", "Antigravity could not accept this message.");
    }
  }

  /** Opens the conversation in a new program. The stopped one's end is proven first. */
  private async openProgram(): Promise<void> {
    const assertNotEnded = () => { if (this.state === "ended") throw new Error("AGY_RUN_ENDED"); };
    await this.process.stop();
    assertNotEnded();
    this.state = "opening";
    await this.reopen(assertNotEnded, (process, account) => { this.account = account; this.adopt(process); });
    assertNotEnded();
    this.state = "running";
  }

  private async endAfterFailedOpening(error: unknown): Promise<AgentRunBackendInputDispatchResult> {
    console.warn(`AGY_PROGRAM_REOPEN_FAILED run=${this.runId}: ${String(error)}`);
    this.endRun();
    await this.eventQueue;
    // Only a reason the opener knows is shown: any other failure can hold the program's stderr.
    const known = error instanceof AgentCreationError || error instanceof SavedRuntimeSessionMissingError
      || error instanceof AgyStartupRefusedError;
    return refusedInput("RUNTIME_COMMAND_FAILED", known ? error.message : "Antigravity could not accept this message.");
  }

  /** Takes the run's program. What an earlier program still reports, its end included, is ignored. */
  private adopt(process: AgyStreamProcess): void {
    this.process = process;
    process.subscribe((message) => {
      if (message.event === "init") return;
      this.enqueue(async () => { if (process === this.process) await this.handleMessage(message); });
    });
    process.onClose(() => { if (process === this.process) this.handleClose(); });
  }

  async approveToolInvocation(): Promise<AgentOperationResult> {
    return { accepted: false, code: "UNSUPPORTED_RUNTIME_COMMAND", message: "AGY headless runs have no interactive tool approval response." };
  }

  /** Ends the turn and the program, not the run: what waits for the turn's end follows in a new program. */
  async interrupt(turnId: string | null): Promise<AgentOperationResult> {
    if (this.state !== "running" || !turnId || this.turnId !== turnId) {
      return { accepted: false, code: NO_ACTIVE_TURN, message: "AGY has no matching active turn." };
    }
    this.state = "stopped";
    this.stepLookup?.abort();
    const ended = this.process.stop();
    this.closeTurn("idle");
    this.backgroundTasks.stopAll();
    try {
      await Promise.all([ended, this.eventQueue]);
    } catch (error) {
      // The end is not proven: the run is over and keeps this program, which `terminate` asks again.
      this.state = "ended"; this.phase = "error";
      throw error;
    }
    return { accepted: true, turnId };
  }

  /**
   * Resolves the definition against the tools available now (an unchanged definition too: a configured MCP tool
   * may have come or gone). AGY re-lists its Agent Tools over the held GET stream when the session is replaced, so
   * a change applies from its next model call.
   */
  async applyDefinitionTools(definition: AgentDefinition): Promise<AgentRunToolListApplyResult> {
    const exposure = await resolveRuntimeAgentToolExposure(definition, this.context.config.memberExecutionContext);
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
      bindings: skillService.resolveConfiguredSkillBindingsForAgent(definition, profileKindOf(this.context.config)),
      workspaceCollisionPolicy: workspaceCollisionPolicyForScope(skillService.resolveSkillScope(definition)),
    })).catch((error: unknown) => {
      console.warn(`AGY_CAPSULE_SKILLS_ADD_FAILED: run=${this.runId}: ${String(error)}`);
    });
    this.skillAdds = next;
    return next;
  }

  /** Accepted only when no program is left: the registry and a Team member's stop rely on it. */
  async terminate(): Promise<AgentOperationResult> {
    // `ended` first, so no start opens a program or publishes a turn any more.
    this.terminating = true;
    this.state = "ended";
    this.stepLookup?.abort();
    this.closeTurn("idle");
    const start = this.pendingStart;
    const ended = this.process.stop();
    if (start) {
      // A program being opened is stopped at once; the start then answers, and what it left is asked again.
      await Promise.allSettled([ended, start]);
      await this.process.stop();
    } else {
      await ended;
    }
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
      this.phase = this.state === "ended" ? "error" : "idle";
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
    // Source-listener failures stop this backend; the app still owns public delivery.
    this.eventQueue = this.eventQueue.then(task).catch(() => this.endRun());
  }

  /** The run is over: no program is opened any more, and the last one is asked to end. */
  private endRun(): void {
    this.state = "ended"; this.phase = "error";
    this.stepLookup?.abort();
    void this.process.stop().catch((error) => console.warn("AGY_EXACT_STOP_FAILED", error));
    this.backgroundTasks.stopAll();
  }

  /** Ends an open turn as interrupted. It is closed before the event goes out: that delivery brings the next message. */
  private closeTurn(phase: AgentRuntimeLifecycleSnapshot["phase"]): void {
    this.cancelled = true;
    this.enqueue(async () => {
      if (!this.turnId) return;
      this.turnId = null; this.phase = phase;
      await this.deliver(this.converter.interrupt());
    });
  }

  private backgroundTaskEvent(task: AgentBackgroundTask): AgentRunEvent {
    return { eventType: AgentRunEventType.BACKGROUND_TASK_UPDATED, runId: this.runId,
      payload: buildBackgroundTaskUpdatedPayload(task), statusHint: null };
  }

  private handleClose(): void {
    const hadPendingLookup = this.stepLookup !== null;
    this.stepLookup?.abort();
    // A program the run ended itself, or one still opening (its start then fails), ends nothing here.
    if (this.state !== "running") return;
    this.state = "ended";
    this.backgroundTasks.stopAll();
    // A close during the await invalidates this turn's queued provider messages as
    // well as the pending step. A result already queued without an await retains
    // the existing result-before-close behavior.
    if (hadPendingLookup) this.cancelled = true;
    this.enqueue(async () => {
      if (!this.turnId) { this.phase = "error"; return; }
      const events: AgentRunEvent[] = [{
        eventType: AgentRunEventType.ERROR, runId: this.runId, statusHint: "ERROR",
        payload: { code: "AGY_PROCESS_ERROR", message: "Antigravity runtime stopped unexpectedly.", turn_id: this.turnId },
      }, ...this.converter.interrupt()];
      await this.deliver(events);
      this.turnId = null; this.phase = "error";
    });
  }
}
