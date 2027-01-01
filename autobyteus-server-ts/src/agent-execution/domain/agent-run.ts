import type { AgentRunExecutionProfileKind } from "./agent-run-config.js";
import type { AgentBackgroundTaskView } from './agent-background-task-view.js';
import { runningBackgroundTaskCount } from './agent-background-task-count.js';
import type { BackgroundTaskEnd, BackgroundTaskStart } from "autobyteus-ts";
import { AgentRunExecutionAdmissionFence } from "../input/agent-run-execution-admission-fence.js";
import { randomUUID } from "node:crypto";
import type { AgentInputStateDto } from "@autobyteus/agent-presentation-contracts";
import { observeAgentRunInputEvents } from "../input/agent-run-input-lifecycle.js";
import { AgentRunCompactionRecovery } from "../input/agent-run-compaction-recovery.js";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { AgentRunBackend, AgentRunToolListApplyResult } from "../backends/agent-run-backend.js";
import type { AgentDefinition } from "../../agent-definition/domain/models.js";
import { dispatchRuntimeEvent } from "../backends/shared/runtime-event-dispatch.js";
import { AgentRunEventDispatchQueue } from "../events/agent-run-event-dispatch-queue.js";
import { dispatchProcessedAgentRunEvents } from "../events/dispatch-processed-agent-run-events.js";
import { AgentTurnLifecycleState } from "../events/processors/lifecycle-status/agent-turn-lifecycle-state.js";
import { AgentSegmentLifecycleState } from "../events/processors/segment-lifecycle/agent-segment-lifecycle-state.js";
import { AgentRunInputAdmissionState, type AgentRunInputDispatchClaim } from "../input/agent-run-input-admission-state.js";
import type {
  AgentRunInputReservationResult,
  AgentRunBackendInputDispatchResult,
  AgentRunBackendInputWaiting,
  AgentRunInputOptions,
} from "../input/agent-run-input-contract.js";
import { createAgentRunInputReservation } from "../input/agent-run-input-reservation.js";
import type { AgentRunProviderInputNormalizer } from "../input/agent-run-provider-input-normalizer.js";
import type { AgentRunContext } from "./agent-run-context.js";
import { AgentRunEventType, stampForDelivery, type AgentRunEvent } from "./agent-run-event.js";
import type { AgentRunInputPreface, AgentRunPreface } from "./agent-run-input-preface.js";
import { AgentRunInputPrefaceDispatch, canCarryPreface, combinePrefaces } from "./agent-run-input-preface-dispatch.js";
import { AgentRunInputRowLedger } from "../input/agent-run-input-row-ledger.js";
import { inputRowEvents } from "../input/agent-run-input-rows.js";
import type { AgentOperationResult } from "./agent-operation-result.js";
import { AgentRunInterruptState } from "./agent-run-interrupt-state.js";
import { AgentRunTermination } from "./agent-run-termination.js";
import type { PreparedAgentRunTermination } from "./prepared-agent-run-termination.js";
import {
  buildAgentStatusPayload, agentStatusHint,
  type AgentStatusPayload,
} from "./agent-status-payload.js";

type AgentRunEventListener = (event: AgentRunEvent) => void;
type ClaimedInputDispatch = { claim: AgentRunInputDispatchClaim; commandToken: number | null;
  /** The platform notices combined into this dispatch, until their delivery is settled. */
  prefaces: readonly AgentRunPreface[] };

type AgentRunOptions = {
  context: AgentRunContext<unknown | null>; backend: AgentRunBackend;
  providerInputNormalizer: Pick<AgentRunProviderInputNormalizer, "normalizeForProvider">;
  /** Supplies a pending platform notice to combine into the next external input (none by default). */
  inputPreface?: AgentRunInputPreface | null;
  executionProfileKind: AgentRunExecutionProfileKind;
};

const logger = console;

export class AgentRun {
  readonly context: AgentRunContext<unknown | null>;
  /** The profile the `AgentRunManager` built this run with: read it, never derive it again from the config. */
  readonly executionProfileKind: AgentRunExecutionProfileKind;
  private readonly backend: AgentRunBackend;
  private readonly providerInputNormalizer: Pick<AgentRunProviderInputNormalizer, "normalizeForProvider">;
  private readonly prefaces: AgentRunInputPrefaceDispatch;
  private readonly listeners = new Set<AgentRunEventListener>();
  private readonly dispatchQueue = new AgentRunEventDispatchQueue();
  private readonly lifecycleState = new AgentTurnLifecycleState();
  private readonly segmentLifecycleState = new AgentSegmentLifecycleState();
  private readonly inputAdmissionState = new AgentRunInputAdmissionState();
  /** autobyteus-688 C-3: each input's row event, published once in its turn. */
  private readonly inputRows = new AgentRunInputRowLedger(this.inputAdmissionState);
  private readonly unsubscribeFromBackendSource: () => void;
  private readonly runInstanceId = randomUUID();
  private inputRevision = 0;
  private lastInputSignature = '';
  /** The highest input-state revision every current listener has received. */
  private publishedInputRevision = 0;
  private readonly compactionRecovery: AgentRunCompactionRecovery;
  private activeInputDispatch: Promise<void> | null = null;
  private readonly interruptState: AgentRunInterruptState;
  /** The termination lifecycle and root-shutdown fence attempts (internal owner). */
  private readonly termination: AgentRunTermination;
  /** Task-scoped exact admission: once force-released, no input reaches the provider again. */
  private readonly executionAdmissionFence = new AgentRunExecutionAdmissionFence();

  constructor(options: AgentRunOptions) {
    this.context = options.context;
    this.executionProfileKind = options.executionProfileKind;
    this.backend = options.backend;
    if (!options.providerInputNormalizer || typeof options.providerInputNormalizer.normalizeForProvider !== "function")
      throw new Error("AgentRun provider input normalizer is required.");
    this.providerInputNormalizer = options.providerInputNormalizer;
    this.prefaces = new AgentRunInputPrefaceDispatch({ run: this, port: options.inputPreface ?? null });
    this.compactionRecovery = new AgentRunCompactionRecovery({ runInstanceId: this.runInstanceId, backend: this.backend,
      highWaterMark: () => this.inputAdmissionState.highWaterMark,
      serialize: action => this.dispatchQueue.enqueue(this.runId, action),
      changed: () => { this.reconcileAndPublishInputState(); void this.drainInputAfterLifecycleChange(); },
    });
    this.interruptState = new AgentRunInterruptState({
      runId: this.runId,
      backend: this.backend,
      dispatchQueue: this.dispatchQueue,
      lifecycleState: this.lifecycleState,
      onReservationReleased: () => {
        void this.drainInputAfterLifecycleChange();
        this.termination.scheduleRootShutdownEvaluation();
      },
    });
    this.termination = new AgentRunTermination({
      runId: this.runId,
      backend: this.backend,
      dispatchQueue: this.dispatchQueue,
      lifecycleState: this.lifecycleState,
      segmentLifecycleState: this.segmentLifecycleState,
      inputAdmissionState: this.inputAdmissionState,
      interruptState: this.interruptState,
      inputDispatch: { active: () => this.activeInputDispatch },
      interrupt: () => this.interrupt(),
      reconcileRecovery: () => this.reconcileRecovery(),
      publishInputState: () => this.publishInputState(),
      drainInput: () => this.drainInputAfterLifecycleChange(),
      dispatchCanonicalStatus: () => this.dispatchCanonicalStatus(),
      detachFromBackendSource: () => this.unsubscribeFromBackendSource(),
      warn: (message) => logger.warn(message),
    });
    this.lifecycleState.reconcileRuntimeSnapshot(this.backend.getLifecycleSnapshot());
    this.unsubscribeFromBackendSource = this.backend.subscribeToSourceEventBatches(
      async (events) => {
        try {
          await this.publishSourceEvents(events);
        } catch (error) {
          logger.error(
            `[AgentRun] failed to publish runtime events for run '${this.runId}': ${String(error)}`,
          );
        }
      },
    );
  }

  bindExecutionAdmissionFence(assertAllowed: () => void): void { this.executionAdmissionFence.bind(assertAllowed); }

  /** Task-scoped force release: no quiet wait, restoration, or provider-global action. */
  async forceReleaseRuntime(): Promise<AgentOperationResult> {
    this.executionAdmissionFence.close();
    this.inputAdmissionState.fenceForRootShutdown();
    return this.termination.forceTerminate();
  }

  get runId(): string { return this.context.runId; }
  get processAccount() { return this.backend.processAccount(); }
  get runtimeKind() { return this.context.config.runtimeKind; }
  get config() { return this.context.config; }
  isActive(): boolean { return this.backend.isActive(); }
  /** True while this run's own stop is ending its runtime: it can be inactive before its last events are sent. */
  isTerminating(): boolean { return this.termination.isFinishUnderWay; }
  getPlatformAgentRunId() { return this.backend.getPlatformAgentRunId(); }

  /**
   * Gives the runtime the tools of this definition: at once where it can take them, otherwise at
   * its next turn start (see `AgentRunBackend.applyDefinitionTools`). Rejected on a stopped run.
   */
  async applyDefinitionTools(definition: AgentDefinition): Promise<AgentRunToolListApplyResult> {
    if (!this.backend.isActive()) throw new Error(`Agent run '${this.runId}' is not active.`);
    return this.backend.applyDefinitionTools(definition);
  }

  /** The tool names the runtime has now (the names the agent calls). */
  getToolNames(): readonly string[] { return this.backend.getToolNames(); }

  /**
   * Sets up this definition's skills that the runtime does not have yet (see
   * `AgentRunBackend.applyDefinitionSkills`). Rejected on a stopped run.
   */
  async applyDefinitionSkills(definition: AgentDefinition): Promise<void> {
    if (!this.backend.isActive()) throw new Error(`Agent run '${this.runId}' is not active.`);
    await this.backend.applyDefinitionSkills(definition);
  }

  /** True when the platform delivers this run's background-task completion notices (native runs). */
  get backgroundTaskNoticesSupported(): boolean { return this.backend.backgroundTaskNotices.kind === "platform"; }

  /** The ends of this run's background tasks not yet reported to the agent, now taken (each end once). */
  takeUnreportedBackgroundTaskEnds(): readonly BackgroundTaskEnd[] {
    const notices = this.backend.backgroundTaskNotices;
    return notices.kind === "platform" ? notices.takeUnreportedEnds() : [];
  }

  /** This run's background tasks still running. */
  listRunningBackgroundTasks(): readonly BackgroundTaskStart[] {
    const notices = this.backend.backgroundTaskNotices;
    return notices.kind === "platform" ? notices.listRunning() : [];
  }

  /** True while the runtime reports a running background task (false for runtimes that report none). */
  hasRunningBackgroundTasks(): boolean { return this.runningBackgroundTaskCount() > 0; }

  /** Background tasks the run has running now, from its runtime's background-task view (the one derivation). */
  private runningBackgroundTaskCount(): number { return runningBackgroundTaskCount(this.backend.backgroundTaskInspection); }

  async inspectBackgroundTasks(): Promise<AgentBackgroundTaskView> {
    const inspection = this.backend.backgroundTaskInspection;
    if (inspection.kind === 'unsupported') return { kind: 'unsupported', agentRunId: this.runId, reason: 'unsupported' };
    if (inspection.kind === 'event-stream') return { kind: 'event-stream', agentRunId: this.runId, tasks: inspection.current() };
    const observation = await inspection.read();
    return observation.kind === 'snapshot'
      ? { ...observation, agentRunId: this.runId, runInstanceId: this.runInstanceId }
      : { ...observation, agentRunId: this.runId };
  }

  /** A run restored with its latest failure still open reads `error` until its next turn starts (autobyteus-83 DS-005); the resource manager calls it at attach. */
  restoreOpenTurnFailure(turnId: string): void { this.lifecycleState.restoreOpenTurnFailure(turnId); }

  /**
   * The status payload's `last_turn_failed` (autobyteus-83): on `error` the latest failure is open; on `offline` the run's own
   * lifecycle state says whether it was (it holds the open failure: set by the failure, cleared by a newer turn, restored at
   * attach from the traces); any other status is a turn in progress. The run reads no file; this domain does not import the reader.
   */
  private lastTurnFailedOf(status: string): boolean { return status === "offline" ? this.lifecycleState.openTurnFailureId !== null : status === "error"; }

  getStatusSnapshot(): AgentStatusPayload {
    this.lifecycleState.reconcileRuntimeSnapshot(this.backend.getLifecycleSnapshot());
    this.lifecycleState.observeBackgroundTasksRunning(this.runningBackgroundTaskCount());
    return buildAgentStatusPayload({ status: this.lifecycleState.status, backgroundTasksRunning: this.lifecycleState.backgroundTasksRunning,
      lastTurnFailed: this.lastTurnFailedOf(this.lifecycleState.status), agentId: this.runId, recoverableBlock: this.lifecycleState.recoverableBlock });
  }

  subscribeToEvents(listener: AgentRunEventListener): () => void {
    let closed = false;
    void this.dispatchQueue.enqueue(this.runId, () => {
      if (closed) return;
      this.reconcileRecovery();
      const snapshot = stampForDelivery(this.inputStateEvent(this.refreshInputState()));
      this.broadcastUnpublishedInputState(snapshot);
      this.listeners.add(listener);
      try { listener(snapshot); } catch (error) { logger.warn(`[AgentRun] snapshot listener failed: ${String(error)}`); }
    });
    return () => { closed = true; this.listeners.delete(listener); };
  }

  async publishEvent(event: AgentRunEvent): Promise<void> {
    if (event.runId !== this.runId)
      throw new Error(`Cannot publish event for run '${event.runId}' through run '${this.runId}'.`);
    await this.publishSourceEvents([event]);
  }

  /**
   * Admits one input. The returned `turnId` is a claim-time hint only: it names the turn an
   * append was claimed into, and an append the backend proves undelivered is requeued into a
   * later turn. Consumers must observe input lifecycle facts, not this value.
   */
  async postUserMessage(
    message: AgentInputUserMessage,
    options: AgentRunInputOptions = {},
  ): Promise<AgentOperationResult> {
    const observer = options.lifecycleObserver ?? null;
    const decision = await this.dispatchQueue.enqueue(this.runId, () => {
      this.executionAdmissionFence.assertOpen();
      this.reconcileRecovery();
      const admission = this.inputAdmissionState.admit(
        message,
        observer,
        this.backend.isActive(),
        options.onlyAsFirstInput === true,
      );
      if (!admission.accepted) return { admission, appendTurnId: null, retry: null } as const;
      const retry = this.compactionRecovery.claimAdmission(message, admission.entrySequence);
      const dispatch = this.claimNextInput();
      const appendTurnId = dispatch?.claim.dispatch.kind === "append_to_active_turn"
        ? dispatch.claim.dispatch.turnId
        : null;
      if (dispatch) this.startInputDispatch(dispatch);
      this.publishInputState();
      return { admission, appendTurnId, retry } as const;
    });

    if (decision.retry) void this.compactionRecovery.authorize(decision.retry);
    if (!decision.admission.accepted) {
      return decision.admission;
    }
    return { accepted: true, turnId: decision.appendTurnId };
  }

  async reserveUserMessage(
    message: AgentInputUserMessage,
    options: AgentRunInputOptions = {},
  ): Promise<AgentRunInputReservationResult> {
    const observer = options.lifecycleObserver ?? null;
    const admission = await this.dispatchQueue.enqueue(this.runId, () => {
      this.executionAdmissionFence.assertOpen();
      this.lifecycleState.reconcileRuntimeSnapshot(this.backend.getLifecycleSnapshot());
      return this.inputAdmissionState.reserve(message, observer, this.backend.isActive(), options.onlyAsFirstInput === true);
    });
    if (!admission.accepted) return { reserved: false, ...admission };

    const entrySequence = admission.entrySequence;
    return {
      reserved: true,
      reservation: createAgentRunInputReservation({
        agentRunId: this.runId,
        entrySequence,
        commitEntry: () => { this.executionAdmissionFence.assertOpen(); return this.inputAdmissionState.commitReservation(entrySequence); },
        releaseEntry: () => { this.executionAdmissionFence.assertOpen(); return this.inputAdmissionState.releaseReservation(entrySequence); },
        cancelEntry: () => this.inputAdmissionState.cancelReservation(entrySequence),
        eligibilityChanged: () => {
          queueMicrotask(() => { void this.drainInputAfterLifecycleChange(); });
        },
      }),
    };
  }

  async approveToolInvocation(
    invocationId: string,
    approved: boolean,
    reason: string | null = null,
  ) {
    this.executionAdmissionFence.assertOpen();
    return this.backend.approveToolInvocation(invocationId, approved, reason);
  }

  async interrupt(turnId: string | null = null): Promise<AgentOperationResult> {
    return this.interruptState.interrupt(turnId);
  }

  prepareTermination(): Promise<PreparedAgentRunTermination> {
    return this.termination.prepare();
  }

  tryPrepareTerminationIfQuiescent(): Promise<PreparedAgentRunTermination | null> {
    return this.termination.tryPrepareIfQuiescent();
  }

  fenceInputAndInterruptForRootShutdown(): Promise<AgentOperationResult> {
    return this.termination.fenceForRootShutdown();
  }

  terminate(): Promise<AgentOperationResult> {
    return this.termination.terminate();
  }

  private async publishSourceEvents(events: readonly AgentRunEvent[]): Promise<void> {
    await dispatchProcessedAgentRunEvents({
      runContext: this.backend.getContext(),
      deliver: (event) => this.deliverToListeners(event, `listener failed for run '${this.runId}'`),
      events,
      dispatchQueue: this.dispatchQueue,
      lifecycleState: this.lifecycleState,
      segmentLifecycleState: this.segmentLifecycleState,
      getRuntimeLifecycleSnapshot: () => this.backend.getLifecycleSnapshot(),
      inputRows: this.inputRows,
      getBackgroundTasksRunning: () => this.runningBackgroundTaskCount(),
      onCanonicalEventsDispatched: (canonicalEvents) => {
        observeAgentRunInputEvents(canonicalEvents, this.inputAdmissionState, this.interruptState);
        this.reconcileAndPublishInputState();
        this.termination.scheduleRootShutdownEvaluation();
      },
    });
    await this.drainInputAfterLifecycleChange();
  }

  private claimNextInput(): ClaimedInputDispatch | null {
    // Events arriving after closure must not drain queued work back into a provider.
    try { this.executionAdmissionFence.assertOpen(); } catch { return null; }
    if (this.activeInputDispatch) return null; // one provider dispatch at a time
    this.reconcileRecovery();
    if (!this.compactionRecovery.canDispatch()) return null;
    if (this.interruptState.hasActiveReservation) return null;
    const claim = this.inputAdmissionState.claimNext({
      activeTurn: this.lifecycleState.activeTurn,
      hasPendingTurnStart: this.lifecycleState.hasPendingCommand,
      capabilities: this.backend.inputCapabilities,
    });
    if (!claim) return null;
    if (claim.dispatch.kind === "append_to_active_turn") {
      return { claim, commandToken: null, prefaces: [] };
    }
    const commandToken = this.lifecycleState.beginCommand();
    if (commandToken === null) {
      throw new Error("AgentRun input start was claimed without an idle canonical lifecycle.");
    }
    this.dispatchCanonicalStatus();
    return { claim, commandToken, prefaces: [] };
  }

  private startInputDispatch(input: ClaimedInputDispatch): void {
    if (this.activeInputDispatch) {
      throw new Error("AgentRun attempted more than one provider input dispatch at once.");
    }
    const task = this.executeInputDispatch(input);
    this.activeInputDispatch = task;
    const settle = () => {
      if (this.activeInputDispatch === task) this.activeInputDispatch = null;
      void this.drainInputAfterLifecycleChange();
      this.termination.scheduleRootShutdownEvaluation();
    };
    void task.then(settle, settle);
  }

  private async executeInputDispatch(input: ClaimedInputDispatch): Promise<void> {
    let result: AgentRunBackendInputDispatchResult | AgentRunBackendInputWaiting | null = null;
    let failure: unknown = null;
    try {
      this.executionAdmissionFence.assertOpen();
      let dispatch = this.providerInputNormalizer.normalizeForProvider(input.claim.dispatch);
      if (canCarryPreface(dispatch.message)) {
        input.prefaces = await this.prefaces.take(dispatch.kind);
        dispatch = combinePrefaces(dispatch, input.prefaces);
        this.inputRows.holdPrefaces(input.claim, input.prefaces);
      }
      result = await this.backend.dispatchUserInput(dispatch);
    } catch (error) {
      failure = error;
    }
    if (!result || !("settled" in result)) return this.settleInputDispatch(input, result, failure);

    // The running turn holds the message: this dispatch ends here, and its result is settled when it comes.
    await this.dispatchQueue.enqueue(this.runId, () => { this.inputAdmissionState.keepWaitingInTurn(input.claim); });
    // Listened to only now, so a result never comes before the state. `settled` never rejects.
    void result.settled
      .then(async (settled) => {
        await this.settleInputDispatch(input, settled, null);
        await this.drainInputAfterLifecycleChange();
      })
      .catch((error) => logger.warn(`[AgentRun] failed to settle a waiting input of run '${this.runId}': ${String(error)}`));
  }

  private async settleInputDispatch(
    input: ClaimedInputDispatch,
    result: AgentRunBackendInputDispatchResult | null,
    failure: unknown,
  ): Promise<void> {
    this.settlePrefaces(input, result?.forwarded === true && !result.interruptedBeforeDelivery ? result.turnId : undefined);
    await this.dispatchQueue.enqueue(this.runId, () => {
      if (!this.inputAdmissionState.awaitsResult(input.claim)) return;
      if (result) {
        const application = this.inputAdmissionState.applyDispatchResult(input.claim, result);
        // C-3: an input entering a turn already started shows its row at its forward (not awaited: this is the queue).
        const joined = application.forwarded ? this.inputRows.forwardedRow(input.claim, application.turnId) : null;
        if (joined) for (const event of inputRowEvents(this.runId, joined)) void this.publishEvent(event).catch(() => undefined);
        if (input.commandToken !== null) {
          if (application.forwarded) {
            this.lifecycleState.acceptCommand(input.commandToken, application.turnId);
            this.segmentLifecycleState.acceptCommand(application.turnId);
          } else {
            this.lifecycleState.rollbackCommand(input.commandToken);
          }
        }
      } else {
        if (input.commandToken !== null) this.lifecycleState.rollbackCommand(input.commandToken);
        this.inputAdmissionState.applyDispatchFailure(input.claim, failure);
      }
      this.reconcileAndPublishInputState();
      this.dispatchCanonicalStatus();
      this.termination.scheduleRootShutdownEvaluation();
    });
  }

  private async drainInputAfterLifecycleChange(): Promise<void> {
    if (this.activeInputDispatch) return;
    await this.dispatchQueue.enqueue(this.runId, () => {
      const next = this.claimNextInput();
      if (next) this.startInputDispatch(next);
    });
  }

  /** Settles the notices combined into a dispatch (undefined turn: not forwarded). */
  private settlePrefaces(input: ClaimedInputDispatch, forwardedTurnId: string | null | undefined): void {
    const prefaces = input.prefaces;
    input.prefaces = [];
    // A forwarded notice is published with its input's row (C-3); one that was not returns to pending.
    if (forwardedTurnId === undefined) this.inputRows.dropPrefaces(input.claim);
    this.prefaces.settle(prefaces, forwardedTurnId);
  }

  private reconcileRecovery(): void {
    this.lifecycleState.reconcileRuntimeSnapshot(this.backend.getLifecycleSnapshot());
    this.inputAdmissionState.observeRecovery(this.compactionRecovery.reconcile());
  }

  getInputStateSnapshot(): AgentInputStateDto {
    this.reconcileRecovery();
    return this.refreshInputState();
  }

  /**
   * The current input content. Side effect: `compactionRecovery.reconcile()` runs here, after the
   * pending entries are read and before the revision check, as it always has.
   */
  private readInputStateContent(): Pick<AgentInputStateDto, "entries" | "recoverableBlock"> {
    const entries = this.inputAdmissionState.pendingSnapshot();
    const recoverableBlock = this.compactionRecovery.reconcile();
    return { entries, recoverableBlock };
  }

  /** The only writer of the input revision: a new revision when the content changed, else the current one. */
  private advanceInputRevision(content: Pick<AgentInputStateDto, "entries" | "recoverableBlock">): number {
    const signature = JSON.stringify({ entries: content.entries, recoverableBlock: content.recoverableBlock });
    if (signature !== this.lastInputSignature) {
      this.lastInputSignature = signature;
      this.inputRevision += 1;
    }
    return this.inputRevision;
  }

  /** Reads the input content and advances its revision when it changed. */
  private refreshInputState(): AgentInputStateDto {
    const content = this.readInputStateContent();
    const revision = this.advanceInputRevision(content);
    return { run_instance_id: this.runInstanceId, revision, entries: content.entries, recoverableBlock: content.recoverableBlock };
  }

  private inputStateEvent(state: AgentInputStateDto): AgentRunEvent {
    return { eventType: AgentRunEventType.AGENT_INPUT_STATE, runId: this.runId, payload: state, statusHint: null };
  }

  private publishInputState(): void {
    this.broadcastUnpublishedInputState(this.inputStateEvent(this.refreshInputState()));
  }

  private reconcileAndPublishInputState(): void {
    this.reconcileRecovery();
    this.publishInputState();
  }

  /** Sends each input-state revision once: a revision listeners already have is not repeated. */
  private broadcastUnpublishedInputState(event: AgentRunEvent): void {
    const revision = (event.payload as AgentInputStateDto).revision;
    if (revision === this.publishedInputRevision) return;
    this.publishedInputRevision = revision;
    this.deliverToListeners(event, "input projection listener failed");
  }

  private dispatchCanonicalStatus(): void {
    const status = this.lifecycleState.status;
    this.deliverToListeners({
      eventType: AgentRunEventType.AGENT_STATUS,
      runId: this.runId,
      payload: buildAgentStatusPayload({ status, backgroundTasksRunning: this.lifecycleState.backgroundTasksRunning,
        lastTurnFailed: this.lastTurnFailedOf(status), agentId: this.runId, recoverableBlock: this.lifecycleState.recoverableBlock }),
      statusHint: agentStatusHint(status),
    }, `listener failed for run '${this.runId}'`);
  }

  /**
   * Every delivery to the run's listeners passes here: the processed events, the input state, the canonical status and
   * the subscribe snapshot (autobyteus-628 D-3). Each event gets the node's time once; an event already stamped keeps it.
   */
  private deliverToListeners(event: AgentRunEvent, failure: string): void {
    dispatchRuntimeEvent({ listeners: this.listeners, event: stampForDelivery(event),
      onListenerError: (error) => logger.warn(`[AgentRun] ${failure}: ${String(error)}`) });
  }


}
