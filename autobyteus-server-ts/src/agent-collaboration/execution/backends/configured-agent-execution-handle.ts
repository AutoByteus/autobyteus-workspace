import { readRunProjectContext, type RunProjectRoot } from "../../../agent-execution/domain/run-project-context.js";
import { StoredModelNotOfferedError, storedModelStartRefusal, type StoredModelStartChecks } from "../../../llm-management/services/run-model-selection-refusal.js";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { readPlatformInputPreface } from "autobyteus-ts/agent/message/platform-input-preface-metadata.js";
import type { ApplicationExecutionContext } from "@autobyteus/application-sdk-contracts";
import type { AgentOperationResult } from "../../../agent-execution/domain/agent-operation-result.js";
import { AgentRunConfig } from "../../../agent-execution/domain/agent-run-config.js";
import type { AgentRun } from "../../../agent-execution/domain/agent-run.js";
import { isAgentRunEvent } from "../../../agent-execution/domain/agent-run-event.js";
import { createUnsentInputFailureObserver } from "../../../agent-execution/input/unsent-input-failure-observer.js";
import type { AgentRunInputOptions, AgentRunInputReservationResult } from "../../../agent-execution/input/agent-run-input-contract.js";
import { AgentRunManager } from "../../../agent-execution/services/agent-run-manager.js";
import { isOnOutdatedAccount } from "../../../agent-execution/services/outdated-account.js";
import type { AgentConversationActivityInspector } from "../../../agent-memory/services/agent-conversation-activity-inspector.js";
import { getWorkspaceManager, type WorkspaceManager } from "../../../workspaces/workspace-manager.js";
import { AgentRunMemoryLocator } from "../services/agent-run-memory-locator.js";
import type { AgentRunMemoryPlacement } from "../../../agent-memory/domain/agent-run-memory-placement.js";
import {
  cloneCollaborationMemberExecutionIdentity,
  createRootExecutionPhysicalScope,
  sameCollaborationMemberExecutionIdentity,
  sameRootExecutionIdentity,
  type CollaborationMemberExecutionIdentity,
  type RootExecutionPhysicalScope,
} from "../domain/root-execution-identity.js";
import type { MemberExecutionContext } from "../domain/member-execution-context.js";
import type { RootAgentExecutionCallbacks } from "../domain/root-agent-execution-callbacks.js";
import type {
  ConfiguredAgentActivationMode,
  ConfiguredAgentExecutionSpec,
  ConfiguredAgentSelection,
  RetainedAgentExecutionControl,
} from "../domain/configured-agent-execution.js";
import { CollaborationAgentActivationError } from "../domain/configured-agent-execution.js";
import { activationCleanupError, AgentActivationFence, completedLocalTermination, describeActivationFailure, wrapPreparedLocalTermination, type MemberInputFailure } from "./configured-agent-execution-support.js";
import { platformBindingChangeExecution, platformBindingChangeSessionId } from "../domain/collaboration-agent-platform-binding.js";
import type { RuntimeSwitchMemory } from "../../../agent-execution/domain/runtime-switch-memory-port.js";
import type { ConfiguredAgentSwitchAttempt } from "./configured-agent-switch-attempt.js";
import type { CollaborationAgentStatusSnapshot } from "../domain/collaboration-agent-execution-event.js";
import type { PreparedLocalExecutionTermination } from "../domain/prepared-local-execution-termination.js";
import type { AgentRunActivationOperation } from "../../../agent-execution/services/agent-run-activation-operation.js";
import { ConfiguredAgentActivationPlanner, type ConfiguredAgentActivationOperation } from "./configured-agent-activation-planner.js";
import { beginMemberSessionRenewal } from "./configured-agent-session-renewal.js";
import { ConfiguredAgentStatusOverlay } from "./configured-agent-status-overlay.js";
import { turnFailedOf } from "../../../agent-execution/turn-failures/turn-failure-records.js";

/** Root-neutral owner of one configured or task AgentRun's provider/local mechanics. */
export class ConfiguredAgentExecutionHandle implements RetainedAgentExecutionControl {
  readonly identity: CollaborationMemberExecutionIdentity;
  readonly physicalScope: RootExecutionPhysicalScope;
  private activationOperation: AgentRunActivationOperation | null = null;
  private configurationPreparing = false;
  private agentRun: AgentRun | null = null;
  private readinessAttempt: Promise<AgentRun> | null = null;
  /** A readiness attempt that failed and is kept (not retry-safe): settled, so no longer work in flight (CR-461-061). */
  private settledReadiness: Promise<AgentRun> | null = null;
  private rootShutdownFenced = false;
  private unsubscribe: (() => void) | null = null;
  private platformAgentRunId: string | null;
  /** Constructor mode until the first publication; any later re-activation (after the run died) restores. */
  private activationMode: ConfiguredAgentActivationMode;
  private readonly overlay: ConfiguredAgentStatusOverlay;
  private readonly planner: ConfiguredAgentActivationPlanner;
  /** The spec the next activation uses; it changes only while stopped (a restore refreshes it) and when a switch commits. */
  private execution: ConfiguredAgentExecutionSpec;
  /** The in-flight attempt to make a pending switch real (its ticket was taken before the candidate prepared). */
  private switchAttempt: ConfiguredAgentSwitchAttempt | null = null;
  private readonly activationFence = new AgentActivationFence();

  constructor(private readonly options: {
    identity: CollaborationMemberExecutionIdentity;
    physicalScope: RootExecutionPhysicalScope;
    /** Where this agent's memory directory is (contract L1), decided by whoever builds the agent. */
    memoryPlacement: AgentRunMemoryPlacement;
    execution: ConfiguredAgentExecutionSpec;
    activationMode: ConfiguredAgentActivationMode;
    buildMemberExecutionContext(): Promise<MemberExecutionContext>; // what this member is told, read anew at each start
    applicationExecutionContext?: ApplicationExecutionContext | null;
    /** The root Team run whose Project its members are told (DS-005); absent for task agents and Org members. */
    projectRunRoot?: RunProjectRoot | null;
    callbacks: RootAgentExecutionCallbacks;
    agentRunManager?: AgentRunManager;
    memoryLocator?: AgentRunMemoryLocator;
    activityInspector?: AgentConversationActivityInspector;
    runtimeSwitchMemory?: RuntimeSwitchMemory;
    workspaceManager?: Pick<WorkspaceManager, "ensureWorkspaceByRootPath">;
    assertInputAllowed?: () => void;
    storedModelChecks: StoredModelStartChecks; // G-5: the definition, then the stored model's offer, before each start
  }) {
    this.identity = cloneCollaborationMemberExecutionIdentity(options.identity);
    this.physicalScope = createRootExecutionPhysicalScope(options.physicalScope);
    if (!sameRootExecutionIdentity(this.identity.root, this.physicalScope.root)) {
      throw new Error("Agent identity and physical scope must belong to the same root.");
    }
    if (!options.callbacks || typeof options.callbacks.publishAgentEvent !== "function"
      || typeof options.callbacks.commitPlatformBindingChange !== "function") {
      throw new Error("RootAgentExecutionCallbacks are required.");
    }
    this.execution = options.execution;
    this.platformAgentRunId = options.execution.platformAgentRunId?.trim() || null;
    this.activationMode = options.activationMode;
    this.overlay = new ConfiguredAgentStatusOverlay(this.identity, (snapshot) => {
      options.callbacks.publishAgentEvent(this.identity, { kind: "status_overlay", snapshot });
    });
    this.planner = new ConfiguredAgentActivationPlanner({
      identity: this.identity,
      manager: options.agentRunManager,
      activityInspector: options.activityInspector,
      runtimeSwitchMemory: options.runtimeSwitchMemory,
    });
  }

  isActive(): boolean { return this.agentRun?.isActive() ?? false; }
  hasOpenExecutionWork(): boolean {
    return ["initializing", "running", "error"].includes(this.getStatusSnapshot().details.status);
  }
  /** This member's memory directory: where its raw traces, its failed turns (`turn_failure` records) among them, are kept. */
  private memoryDir(): string {
    return (this.options.memoryLocator ?? new AgentRunMemoryLocator())
      .getMemoryDir(this.options.memoryPlacement, this.identity.agentRunId);
  }
  getStatusSnapshot(): CollaborationAgentStatusSnapshot {
    const memoryDir = () => this.memoryDir();
    // A member without a run is offline: no background tasks running; its latest failure may still be open in its file
    // (`status` stays `offline`: it is liveness, autobyteus-83).
    return this.overlay.get(() => this.agentRun?.getStatusSnapshot() ?? {
      status: "offline", background_tasks_running: 0,
      // A getter: `hasOpenExecutionWork` and the running-agents recorder read `status` only, every few seconds.
      get last_turn_failed() { return turnFailedOf("offline", memoryDir()); },
    });
  }
  getInputStateSnapshots() {
    return this.agentRun?.isActive()
      ? [{ agent_run_id: this.identity.agentRunId, state: this.agentRun.getInputStateSnapshot() }] : [];
  }
  getOrCreateAgentRun(): Promise<AgentRun> { return this.ensureReady(); }

  /** Teammate delivery (input reservation). Starts the member on its first input; see `startForInput`. */
  async reserveInput(message: AgentInputUserMessage, options: AgentRunInputOptions = {}): Promise<AgentRunInputReservationResult> {
    const start = await this.startForInput();
    if (!start.started) return {
      reserved: false, code: start.code, message: start.message,
      ...(start.keyProblem ? { keyProblem: start.keyProblem } : {}),
    };
    this.assertInputAllowed();
    return start.run.reserveUserMessage(message, options);
  }

  /** Direct input (delegated seed, user or application input); starts the member on its first input (`startForInput`). Options
   * pass through (the caller's observer runs beside this one); a platform notice shows as a run notice, so no `member_input`. */
  async postMessage(message: AgentInputUserMessage, options: AgentRunInputOptions = {}): Promise<AgentOperationResult> {
    const platformNotice = readPlatformInputPreface(message.metadata) !== null;
    const start = await this.startForInput();
    if (!start.started) {
      return {
        accepted: false, code: start.code, message: start.message,
        agentRunId: this.identity.agentRunId, displayName: this.displayName,
        ...(start.keyProblem ? { keyProblem: start.keyProblem } : {}),
      };
    }
    const run = start.run;
    this.assertInputAllowed();
    const unsent = createUnsentInputFailureObserver({ runId: run.runId,
      publish: (event) => this.options.callbacks.publishAgentEvent(this.identity, { kind: "agent_run", event }) });
    const caller = options.lifecycleObserver;
    const result = await run.postUserMessage(message, { ...options, lifecycleObserver: caller ? (fact) => { unsent(fact); caller(fact); } : unsent });
    if (result.accepted) {
      if (!platformNotice) this.options.callbacks.publishAgentEvent(this.identity, { kind: "member_input", message });
    } else this.publishCommandStatus("error", result.message ?? null);
    return { ...result, agentRunId: run.runId, displayName: this.displayName };
  }

  /**
   * The one step that starts this member for an input or reports why it could not. A failure on a
   * live run is unexpected and rethrown. Input closed for this member (Task DONE, root shutdown) is
   * not-accepting, without an error status. Any other failure is an activation failure: the member
   * shows `error` and the caller gets the cause.
   */
  private async startForInput(): Promise<Readonly<{ started: true; run: AgentRun }> | MemberInputFailure> {
    while (this.activationFence.inputsHeld) await this.activationFence.inputsHeld;
    const initializing = this.publishCommandStatus("initializing");
    try {
      return { started: true, run: await this.ensureReady() };
    } catch (error) {
      // A run on an outdated account that could not be released is a failed start, not a live run.
      if (this.agentRun?.isActive() && !isOnOutdatedAccount(this.agentRun)) throw error;
      const closed = this.inputClosedReason();
      if (closed !== null) {
        // Withdraw only our own `initializing`; never an existing `error`.
        if (initializing && this.getStatusSnapshot().details.status === "initializing") this.overlay.clear();
        return { started: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT", message: closed };
      }
      const { description, keyProblem } = describeActivationFailure(error);
      this.publishCommandStatus("error", description);
      return {
        started: false, code: "AGENT_RUN_ACTIVATION_FAILED", message: description,
        ...(keyProblem ? { keyProblem } : {}),
      };
    }
  }

  private inputClosedReason(): string | null {
    try { this.assertInputAllowed(); return null; }
    catch (error) { return error instanceof Error ? error.message : String(error); }
  }

  async approveToolInvocation(invocationId: string, approved: boolean, reason: string | null = null): Promise<AgentOperationResult> {
    const run = await this.ensureReady();
    this.assertInputAllowed();
    return run.approveToolInvocation(invocationId, approved, reason);
  }
  async interrupt(): Promise<AgentOperationResult> {
    return this.agentRun ? this.agentRun.interrupt() : { accepted: true };
  }
  isStopped(): boolean {
    return !this.agentRun?.isActive() && !this.readinessAttempt && !this.activationOperation && !this.configurationPreparing;
  }

  withActivationFence<T>(operation: () => Promise<T> | T): Promise<T> {
    return this.activationFence.run(() => this.readinessAttempt, operation);
  }

  /**
   * User Stop (DS-002): interrupt, then release the exact runtime with input left open (restorable). A member that had a
   * runtime then reads `offline` and says so on its stream (autobyteus-729 V-1: the release itself publishes nothing).
   */
  async releaseRuntimeForUserStop(): Promise<AgentOperationResult> {
    const hadRuntime = Boolean(this.agentRun || this.activationOperation);
    if (this.agentRun?.isActive()) await this.agentRun.interrupt().catch(() => undefined);
    const result = await this.releaseRuntime(false);
    if (result.accepted && hadRuntime) this.publishStatus();
    return result;
  }
  /** Stops this member when it is on an outdated account (autobyteus-498). Its inputs wait for that, then start it again. */
  stopForAccountChange(): Promise<AgentOperationResult> {
    return this.activationFence.runHoldingInputs(() => this.readinessAttempt, async () => {
      const run = this.agentRun;
      if (!run?.isActive() || !isOnOutdatedAccount(run)) return { accepted: true };
      await this.manager.interruptForAccountChange(run);
      const result = await this.releaseRuntime(false);
      if (result.accepted) this.publishStatus();
      return result;
    });
  }
  private publishStatus(): void { this.options.callbacks.publishAgentEvent(this.identity, { kind: "status_overlay", snapshot: this.getStatusSnapshot() }); }

  replaceSelection(selection: ConfiguredAgentSelection): void {
    if (!this.isStopped()) {
      throw new Error(`AgentRun '${this.identity.agentRunId}' is running; its selection can change only while it is stopped.`);
    }
    const { pendingRuntimeSwitch: _pending, ...base } = this.execution;
    const { runtimeKind, llmModelIdentifier, llmConfig, platformAgentRunId, pendingRuntimeSwitch } = selection;
    this.execution = Object.freeze({ ...base, runtimeKind, llmModelIdentifier, llmConfig, platformAgentRunId,
      ...(pendingRuntimeSwitch ? { pendingRuntimeSwitch } : {}) });
    this.platformAgentRunId = platformAgentRunId?.trim() || null;
  }

  async fenceForRootShutdown(onFenced?: (address: string) => void): Promise<AgentOperationResult> {
    // Fence before the stale check so root shutdown can never re-activate a dead member.
    this.cancelActivation();
    if (this.readinessAttempt) await this.readinessAttempt.catch(() => null);
    const run = this.agentRun;
    if (!run || this.isStale(run)) return { accepted: true };
    const result = await run.fenceInputAndInterruptForRootShutdown();
    if (result.accepted) onFenced?.(this.identity.memberAddress);
    return result;
  }

  cancelActivation(): void {
    this.rootShutdownFenced = true;
    this.activationOperation?.cancel();
  }

  private runtimeReleased = false;
  async releaseRuntime(closeInput = true): Promise<AgentOperationResult> {
    if (this.runtimeReleased) return { accepted: true };
    if (closeInput) this.cancelActivation();
    else this.activationOperation?.cancel();
    if (this.agentRun) {
      const result = await this.manager.releaseExactRun(this.agentRun);
      if (result.accepted) { this.runtimeReleased = closeInput; this.activationOperation = null; this.agentRun = null; this.dispose(); }
      return result;
    }
    if (this.activationOperation) {
      const result = await this.activationOperation.releasePrivate();
      if (result.kind === "released") { this.runtimeReleased = closeInput; this.activationOperation = null; this.agentRun = null; this.dispose(); return { accepted: true }; }
      if (result.kind === "quarantined") throw result.error;
      return { accepted: false, code: "RUNTIME_RELEASE_PENDING", message: `Exact Agent release remains ${result.kind}.` };
    }
    return this.configurationPreparing
      ? { accepted: false, code: "RUNTIME_RELEASE_PENDING", message: "Configured activation continuation has not settled." }
      : { accepted: true };
  }

  async prepareTermination(): Promise<PreparedLocalExecutionTermination> {
    if (this.readinessAttempt) await this.readinessAttempt.catch(() => null);
    if (this.agentRun) return this.wrapTermination(await this.manager.prepareAgentRunTermination(this.agentRun));
    // Private rejection still has retained authority; never mistake a missing published run for release.
    return Object.freeze({ cancel: () => undefined, commit: () => Object.freeze({ finish: () => this.releaseRuntime() }) });
  }

  async tryPrepareTerminationIfQuiescent(): Promise<PreparedLocalExecutionTermination | null> {
    if (this.readinessAttempt && this.readinessAttempt !== this.settledReadiness) return null;
    const run = this.agentRun;
    if (!run) return this.activationOperation ? null : completedLocalTermination(() => this.dispose());
    const prepared = await this.manager.tryPrepareAgentRunTerminationIfQuiescent(run);
    if (!prepared) return null;
    // autobyteus-729 DS-002: a member stopped while quiet (a live Save, a switch, a member leaving) reads `offline` and says so.
    return this.wrapTermination(prepared, true);
  }

  async terminate(): Promise<AgentOperationResult> {
    const prepared = await this.prepareTermination();
    return prepared.commit().finish();
  }
  dispose(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    // Listener disposal is not a physical cleanup certificate. Keep exact published authority.
    this.overlay.clear();
  }

  private ensureReady(): Promise<AgentRun> {
    try { this.assertInputAllowed(); } catch (error) { return Promise.reject(error); }
    if (this.rootShutdownFenced) {
      return Promise.reject(new Error(`AgentRun '${this.identity.agentRunId}' is fenced for root shutdown.`));
    }
    if (this.agentRun?.isActive()) return Promise.resolve(this.agentRun);
    if (this.readinessAttempt) return this.readinessAttempt;
    // A user Stop or model change holds activation; this activation starts after it, on the new spec.
    const fenced = this.activationFence.held;
    if (fenced) return fenced.then(() => this.ensureReady());
    let retrySafe = false;
    const attempt = this.initializeReady(() => { retrySafe = true; });
    this.readinessAttempt = attempt;
    void attempt.then(
      () => { if (this.readinessAttempt === attempt) this.readinessAttempt = null; },
      () => { if (this.readinessAttempt === attempt) { if (retrySafe) this.readinessAttempt = null; else this.settledReadiness = attempt; } },
    );
    return attempt;
  }

  private async initializeReady(markRetrySafe: () => void): Promise<AgentRun> {
    let run = await this.startRun(markRetrySafe);
    // The account changed while the program was starting: start once more, before anything is posted.
    while (isOnOutdatedAccount(run)) { this.assertInputAllowed(); run = await this.startRun(markRetrySafe, true); }
    return run;
  }

  /** Releases the previous runtime, then starts this member's run and publishes it. */
  private async startRun(markRetrySafe: () => void, again = false): Promise<AgentRun> {
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (this.agentRun) {
      try {
        const cleanup = await this.manager.releaseExactRun(this.agentRun);
        if (!cleanup.accepted) throw new Error(cleanup.message ?? "Prior exact Agent runtime cleanup failed.");
      } catch (error) {
        // The exact previous run stays retained, so the next work retries the same release.
        markRetrySafe();
        if (again) { this.overlay.clear(); this.publishStatus(); } // it is no longer starting
        throw error;
      }
      this.agentRun = null; this.dispose();
      if (again) this.publishCommandStatus("initializing"); // the released run's own status was the last one shown
    }
    let prepared: Awaited<ReturnType<ConfiguredAgentActivationOperation["prepare"]>> | null = null;
    let durabilityCommitted = false;
    try {
      prepared = await this.prepareActivation();
      const change = prepared.bindingChange;
      if (change) {
        if (!sameCollaborationMemberExecutionIdentity(this.identity, platformBindingChangeExecution(change))) {
          throw new Error("Provider binding change does not match the configured Agent identity.");
        }
        // A switch: the previous agent's records are archived behind the marker before the durable commit.
        this.switchAttempt?.record();
        await this.options.callbacks.commitPlatformBindingChange(change);
        durabilityCommitted = true;
        this.platformAgentRunId = platformBindingChangeSessionId(change);
        if (change.kind === "runtime_switch" || change.kind === "replace_lost_session") { // M-7: this handle takes the committed binding, so a later re-activation restores
          const { pendingRuntimeSwitch: _pending, ...rest } = this.execution;
          this.execution = Object.freeze({ ...rest, platformAgentRunId: this.platformAgentRunId });
          this.switchAttempt = null;
        }
      }
      const run = prepared.candidate.commitPublication();
      this.activationMode = "restore";
      this.agentRun = run;
      this.activationOperation = null;
      this.bindEvents(run);
      return run;
    } catch (error) {
      let cleanupConfirmed = prepared === null;
      const cause = describeActivationFailure(error);
      let failure = durabilityCommitted
        ? new CollaborationAgentActivationError(
            cause.code ?? "COLLABORATION_AGENT_ACTIVATION_FAILED",
            `Provider binding committed durably but Agent readiness publication failed: ${cause.message}`,
            { cause: error, indeterminate: true },
          )
        : error;
      if (this.activationOperation || this.agentRun) {
        try { cleanupConfirmed = (await this.releaseRuntime(false)).accepted; }
        catch (error) { cleanupConfirmed = false; failure = activationCleanupError(this.identity.agentRunId, error instanceof Error ? error : new Error(String(error))); }
      }
      if (again) this.overlay.clear();
      // A failed switch attempt leaves nothing behind: what its candidate wrote after the watermark goes, once its release is confirmed.
      if (cleanupConfirmed) this.switchAttempt?.discardUnlessRecorded();
      this.switchAttempt = null;
      if (cleanupConfirmed && this.planner.isRetrySafe(failure) && !durabilityCommitted) markRetrySafe();
      // The member's conversation error card, once per failed start. Input closed for this member
      // (Task DONE, root shutdown) is not a failure: `startForInput` reports it as not accepting input.
      if (this.inputClosedReason() === null) {
        const card = describeActivationFailure(failure);
        this.options.callbacks.publishAgentEvent(this.identity, {
          kind: "readiness_failure",
          code: card.code ?? "COLLABORATION_AGENT_ACTIVATION_FAILED",
          message: card.message,
          ...(card.keyProblem ? { keyProblem: card.keyProblem } : {}),
        });
      }
      throw failure;
    }
  }

  private async prepareActivation() {
    this.configurationPreparing = true;
    try {
      const config = await this.buildAgentRunConfig();
      this.assertInputAllowed();
      // G-5 (REQ-016): a member whose saved model its runtime no longer offers is refused before its runtime starts.
      const refusal = await storedModelStartRefusal(this.options.storedModelChecks,
        { ...this.execution, agentName: this.identity.memberAddress.split("/").at(-1) || this.identity.agentRunId });
      if (refusal) throw new StoredModelNotOfferedError(refusal.message);
      const begun = this.planner.begin(config, this.platformAgentRunId, this.activationMode, this.execution.pendingRuntimeSwitch);
      this.activationOperation = begun.operation;
      this.switchAttempt = begun.switching;
      try { return await begun.prepare(); } catch (failure) {
        // autobyteus-599: a lost saved session continues in a fresh one; anything else is rethrown unchanged.
        const renewal = await beginMemberSessionRenewal({ failure, failed: begun, planner: this.planner, config, runId: this.identity.agentRunId });
        this.activationOperation = renewal.operation;
        this.switchAttempt = renewal.switching;
        return await renewal.prepare();
      }
    } finally { this.configurationPreparing = false; }
  }

  private readonly inputFence = () => this.assertInputAllowed();
  private assertInputAllowed(): void {
    if (this.rootShutdownFenced) throw new Error(`AgentRun '${this.identity.agentRunId}' is closed for input.`);
    this.options.assertInputAllowed?.();
  }

  private async buildAgentRunConfig(): Promise<AgentRunConfig> {
    const execution = this.execution;
    let workspaceId: string | null = null;
    if (execution.workspaceRootPath) {
      try {
        workspaceId = (await (this.options.workspaceManager ?? getWorkspaceManager())
          .ensureWorkspaceByRootPath(execution.workspaceRootPath)).workspaceId;
      } catch (error) {
        throw new CollaborationAgentActivationError(
          "COLLABORATION_AGENT_WORKSPACE_ACTIVATION_FAILED",
          "The configured workspace could not be activated.",
          { cause: error },
        );
      }
    }
    const memberExecutionContext = await this.options.buildMemberExecutionContext();
    if (!sameCollaborationMemberExecutionIdentity(this.identity, memberExecutionContext.identity)) {
      throw new Error("Agent identity and member context must identify the same execution.");
    }
    return new AgentRunConfig({
      agentDefinitionId: execution.agentDefinitionId,
      llmModelIdentifier: execution.llmModelIdentifier,
      autoExecuteTools: execution.autoExecuteTools,
      workspaceId,
      memoryDir: this.memoryDir(),
      llmConfig: execution.llmConfig as Record<string, unknown> | null,
      runtimeKind: execution.runtimeKind,
      memberExecutionContext,
      applicationExecutionContext: this.options.applicationExecutionContext ?? null,
      project: this.options.projectRunRoot ? await readRunProjectContext(this.options.projectRunRoot) : null,
    });
  }

  private bindEvents(run: AgentRun): void {
    this.unsubscribe?.();
    run.bindExecutionAdmissionFence(this.inputFence);
    this.unsubscribe = run.subscribeToEvents((event: unknown) => {
      if (!isAgentRunEvent(event)) return;
      if (event.runId !== this.identity.agentRunId) {
        throw new Error(`AgentRun event '${event.runId}' does not match '${this.identity.agentRunId}'.`);
      }
      this.options.callbacks.publishAgentEvent(this.identity, { kind: "agent_run", event });
      if (event.eventType === "AGENT_STATUS") this.overlay.clear();
    });
  }

  /** Returns whether the overlay was set (it is not once a run exists, nor `initializing` over `error`). */
  private publishCommandStatus(status: "initializing" | "error", errorMessage: string | null = null): boolean {
    if (this.agentRun) return false;
    return this.overlay.set(status, this.getStatusSnapshot().details.status, errorMessage);
  }
  private get manager(): AgentRunManager { return this.options.agentRunManager ?? AgentRunManager.getInstance(); }

  /**
   * A run the manager no longer gives out died and was removed on inactive discovery, or is ending in
   * its own stop, which releases its resources: either way it has nothing left to fence or terminate.
   */
  private isStale(run: AgentRun): boolean {
    try {
      return this.manager.getActiveRun(run.runId) !== run;
    } catch (error) {
      // Resource release failed on first discovery; the run is removed, so a retry sees it as stale.
      console.warn(`COLLABORATION_STALE_RUN_DISCOVERY_FAILED agentRunId=${run.runId}`, error);
      throw error;
    }
  }

  private wrapTermination(prepared: Parameters<typeof wrapPreparedLocalTermination>[0], announce = false): PreparedLocalExecutionTermination {
    return wrapPreparedLocalTermination(prepared, { agentRunId: this.identity.agentRunId,
      onFinished: () => { this.agentRun = null; this.dispose(); if (announce) this.publishStatus(); } });
  }
  private get displayName(): string { return this.identity.memberAddress.split("/").at(-1) ?? this.identity.agentRunId; }
}
