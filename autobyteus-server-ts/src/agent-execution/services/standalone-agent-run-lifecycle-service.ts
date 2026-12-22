import { StandaloneRunTransitions } from "./standalone-run-transitions.js";
import { isOnOutdatedAccount } from "./outdated-account.js";
import { getAgentConversationActivityInspector } from "../../agent-memory/services/agent-conversation-activity-inspector.js";
import { changeRunSelection } from "./change-run-selection.js";
import { readRunProjectContext } from "../domain/run-project-context.js";
import { storedModelStartRefusal, type StoredModelStartChecks } from "../../llm-management/services/run-model-selection-refusal.js";
import { RootRunPackageReadinessIndex } from "../../run-history/services/root-run-package-readiness-index.js";
import type { AgentRun } from "../domain/agent-run.js";
import { AgentRunConfig } from "../domain/agent-run-config.js";
import { AgentRunContext } from "../domain/agent-run-context.js";
import { RuntimeKind, isExternalProviderRuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { AgentRunMetadata } from "../../run-history/store/agent-run-metadata-types.js";
import { AgentRunMetadataService } from "../../run-history/services/agent-run-metadata-service.js";
import { AgentRunHistoryCatalogService } from "../../run-history/services/agent-run-history-catalog-service.js";
import { getWorkspaceManager } from "../../workspaces/workspace-manager.js";
import { AgentRunManager } from "./agent-run-manager.js";
import type { AgentRunActivationCandidate } from "./agent-run-activation-candidate.js";
import type { AgentRunActivationOperation } from "./agent-run-activation-operation.js";
import {
  AgentRunActivationError,
  ConversationOnAnotherAccountError,
  SavedRuntimeSessionMissingError,
  isAgentRunActivationQuarantineError,
} from "../errors.js";
import { TokenUsageCapability } from "../../token-usage/providers/token-usage-capability.js";
import type { RunModelSelectionValidator } from "../../llm-management/services/run-model-selection-service.js";
import type { RunModelConfigUpdateResult } from "../../run-history/domain/run-model-config.js";
import type { MemberExecutionContext } from "../../agent-collaboration/execution/domain/member-execution-context.js";
import { isCollaborationEligibleStandaloneRun } from "./standalone-agent-run-eligibility.js";
import { buildRuntimeSwitch, buildSessionRenewal, type RuntimeSwitch } from "../domain/runtime-switch.js";
import type { RuntimeSwitchTicket, RuntimeSwitching } from "../domain/runtime-switch-memory-port.js";
import type { StandaloneRunAgentTerminationResult } from "./standalone-run-ports.js";
import {
  StandaloneStoppedRunSelectionUpdater,
  type StoppedRunSelectionInput, type AgentSelectionChange,
} from "./standalone-stopped-run-selection-updater.js";
import { StandaloneInPlaceRuntimeSwitch, type InPlaceRuntimeSwitchInput, type InPlaceRuntimeSwitchResult } from "./standalone-in-place-runtime-switch.js";

export type StandaloneAgentRunActivationResult = Readonly<{ run: AgentRun; metadata: AgentRunMetadata }>;

/**
 * The agent member context an activation attaches: required for a collaboration-eligible run
 * (its `StandaloneAgentRunRoot` builds it), absent for helpers and application-owned runs.
 */
export type StandaloneRunAgentActivationInput = Readonly<{
  memberExecutionContext: MemberExecutionContext | null;
}>;

const requiredRunId = (runId: string): string => {
  const normalized = runId.trim();
  if (!normalized) throw new Error("runId is required.");
  return normalized;
};

export class StandaloneAgentRunLifecycleService {
  private readonly readiness: RootRunPackageReadinessIndex;
  private readonly transitions = new StandaloneRunTransitions();
  private readonly quarantines = new Map<string, Error>();
  private readonly agentRunManager: AgentRunManager;
  private readonly metadataService: AgentRunMetadataService;
  private readonly historyCatalogService: AgentRunHistoryCatalogService;
  private readonly workspaceManager: ReturnType<typeof getWorkspaceManager>;
  private readonly tokenUsageReadiness: Pick<TokenUsageCapability,
    "assertCurrentSchemaReady" | "assertExistingRunRestoreReady">;
  private readonly selectionUpdater: StandaloneStoppedRunSelectionUpdater;
  private readonly inPlaceSwitch: StandaloneInPlaceRuntimeSwitch;
  /** The memory and notice ports of an agent runtime switch; none for runs that cannot switch (application-owned runs). */
  private readonly switching: RuntimeSwitching | null;

  private readonly storedModelChecks: StoredModelStartChecks;
  constructor(
    memoryDir: string,
    deps: {
      agentRunManager?: AgentRunManager;
      metadataService?: AgentRunMetadataService;
      historyCatalogService?: AgentRunHistoryCatalogService;
      workspaceManager?: ReturnType<typeof getWorkspaceManager>;
      tokenUsageReadiness?: Pick<TokenUsageCapability,
        "assertCurrentSchemaReady" | "assertExistingRunRestoreReady">;
      modelSelectionValidator: RunModelSelectionValidator;
      /** G-5: a restored run's definition, then whether its stored model is still offered. */
      storedModelChecks: StoredModelStartChecks;
      switching?: RuntimeSwitching | null;
    },
  ) {
    if (!deps.storedModelChecks) throw new Error("StandaloneAgentRunLifecycleService needs the stored-model checks.");
    this.storedModelChecks = deps.storedModelChecks;
    this.switching = deps.switching ?? null;
    this.readiness = new RootRunPackageReadinessIndex(memoryDir);
    this.agentRunManager = deps.agentRunManager ?? AgentRunManager.getInstance();
    this.metadataService = deps.metadataService ?? new AgentRunMetadataService(memoryDir);
    this.historyCatalogService = deps.historyCatalogService ?? new AgentRunHistoryCatalogService(memoryDir);
    this.workspaceManager = deps.workspaceManager ?? getWorkspaceManager();
    this.tokenUsageReadiness = deps.tokenUsageReadiness ?? new TokenUsageCapability();
    this.selectionUpdater = new StandaloneStoppedRunSelectionUpdater({
      agentRunManager: this.agentRunManager,
      metadataService: this.metadataService,
      historyCatalogService: this.historyCatalogService,
      modelSelectionValidator: deps.modelSelectionValidator,
    });
    this.inPlaceSwitch = new StandaloneInPlaceRuntimeSwitch({ agentRunManager: this.agentRunManager, metadataService: this.metadataService,
      historyCatalogService: this.historyCatalogService, modelSelectionValidator: deps.modelSelectionValidator });
  }

  /** G-5 (REQ-016): a run whose saved model its runtime no longer offers is refused before its runtime starts. */
  private async refuseStoredModelNotOffered(metadata: AgentRunMetadata): Promise<void> {
    const refusal = await storedModelStartRefusal(this.storedModelChecks,
      { ...metadata, agentName: metadata.address?.split("/").at(-1) || metadata.agentDefinitionId });
    if (refusal) throw new AgentRunActivationError(refusal.code, refusal.message);
  }

  /** The plain command path (helpers and application-owned runs): the live run, else its activation. */
  async resolveInputReadyAgentRun(runId: string): Promise<AgentRun> {
    const normalized = requiredRunId(runId);
    await this.readiness.assertAdmitted("agent", normalized);
    return this.transitions.run(normalized, async () => {
      const active = this.agentRunManager.getActiveRun(normalized);
      if (active) return active;
      return (await this.resolveInsideTransition(normalized, { memberExecutionContext: null })).run;
    });
  }

  /** Resolves when no transition of the run is under way: a replaced run is live again, or it has ended. */
  whenSettled(runId: string): Promise<void> {
    return this.transitions.run(requiredRunId(runId), async () => undefined);
  }

  /**
   * Stops the run when it is on an outdated account; `false` when it could not be stopped. It answers once the run is stopped.
   * An application's bound run must stay live, so it is started again in the same lane turn, after the answer.
   */
  stopForAccountChange(id: string): Promise<boolean> {
    const runId = requiredRunId(id);
    return new Promise<boolean>((resolve, reject) => {
      this.transitions.run(runId, async () => {
        const active = this.agentRunManager.getActiveRun(runId);
        const stopped = !active || !isOnOutdatedAccount(active) ? null : await this.agentRunManager.stopForAccountChange(active);
        resolve(stopped ?? true);
        if (!stopped || active!.executionProfileKind !== "application") return;
        await this.resolveInsideTransition(runId, { memberExecutionContext: null }).catch((error) =>
          console.warn("RUNTIME_ACCOUNT_CHANGE_RESTORE_FAILED", { runId, reason: String(error) }));
      }).catch(reject);
    });
  }

  /**
   * Activates a prepared run or restores a stopped or crashed one in its transition lane, or
   * returns the live run. The only writer of `run_metadata.json`. An eligible run must be given
   * its root-built member context; activating it without one is a bypass of its root and fails.
   */
  activateRunAgent(runId: string, input: StandaloneRunAgentActivationInput): Promise<StandaloneAgentRunActivationResult> {
    const normalized = requiredRunId(runId);
    return this.transitions.run(normalized, () => this.resolveInsideTransition(normalized, input));
  }

  /** A non-root owner's Stop queues behind any move and stops its replacement in the same lane. */
  terminateAsOwner(runId: string): Promise<StandaloneRunAgentTerminationResult> {
    const id = requiredRunId(runId);
    return this.transitions.run(id, () => this.terminateRunAgent(id));
  }

  /** Stops the run's live agent and records it terminated in the catalog; an agent that is not running is left as is. */
  async terminateRunAgent(runId: string, onFenced?: () => void): Promise<StandaloneRunAgentTerminationResult> {
    const normalized = requiredRunId(runId);
    const active = this.agentRunManager.getActiveRun(normalized);
    if (!active) return Object.freeze({ outcome: "not_active", runtimeKind: null });
    if (!await this.agentRunManager.terminateAgentRun(normalized, onFenced)) {
      return Object.freeze({ outcome: "rejected", runtimeKind: active.runtimeKind });
    }
    await this.historyCatalogService.recordRunTerminated({ runId: normalized });
    return Object.freeze({ outcome: "terminated", runtimeKind: active.runtimeKind });
  }

  /** One lane turn: an arriving message cannot restore between the stop and the Save. */
  updateSelection(input: AgentSelectionChange) {
    const id = requiredRunId(input.agentRunId);
    return this.transitions.run(id, () => changeRunSelection(id, input, this.selectionUpdater, this.agentRunManager,
      this.historyCatalogService, onFenced => this.terminateRunAgent(id, onFenced)));
  }

  /** Saves a stopped run's model settings, serialized with its activation in the transition lane. */
  updateStoppedSelection(input: StoppedRunSelectionInput): Promise<RunModelConfigUpdateResult<AgentRunMetadata | null>> {
    const runId = requiredRunId(input.agentRunId);
    return this.transitions.run(runId, () => this.selectionUpdater.update(runId, input));
  }

  /** autobyteus-646 R-11: the automatic switch's checks, in the transition lane, without writing. */
  checkInPlaceRuntimeSwitch(input: InPlaceRuntimeSwitchInput): Promise<Exclude<InPlaceRuntimeSwitchResult, { kind: "switched" }> | null> {
    return this.transitions.run(requiredRunId(input.agentRunId), () => this.inPlaceSwitch.check(input));
  }

  /** autobyteus-646 R-11: the automatic switch (its own checks, then the commit primitive), in the transition lane. */
  switchRuntimeInPlace(input: InPlaceRuntimeSwitchInput): Promise<InPlaceRuntimeSwitchResult> {
    return this.transitions.run(requiredRunId(input.agentRunId), () => this.inPlaceSwitch.commit(input));
  }

  private async resolveInsideTransition(
    runId: string,
    input: StandaloneRunAgentActivationInput,
  ): Promise<StandaloneAgentRunActivationResult> {
    const active = this.agentRunManager.getActiveRun(runId);
    if (active) {
      const state = await this.metadataService.readMetadataState(runId);
      if (state.kind !== "present") throw new Error(`Run '${runId}' active metadata is unavailable.`);
      return { run: active, metadata: state.metadata };
    }
    const quarantine = this.quarantines.get(runId);
    if (quarantine) throw quarantine;
    // Its retryable failure is never quarantined, so the next send retries or joins the release.
    await this.transitions.awaitPreviousRuntimeRelease(this.agentRunManager.releaseRetiredRun(runId));
    try {
      let started = await this.activateOnce(runId, input);
      // The account changed while the program was starting: start once more, before anything is posted.
      while (isOnOutdatedAccount(started.run)) {
        if (!await this.agentRunManager.stopForAccountChange(started.run)) {
          throw new Error(`Run '${runId}' started on an account that is no longer in use and could not be stopped.`);
        }
        started = await this.activateOnce(runId, input);
      }
      return started;
    } catch (error) {
      if (isAgentRunActivationQuarantineError(error)) {
        this.quarantines.set(runId, error instanceof Error ? error : new Error(String(error)));
      }
      throw error;
    }
  }

  private async activateOnce(runId: string, input: StandaloneRunAgentActivationInput): Promise<StandaloneAgentRunActivationResult> {
    await this.readiness.assertAdmitted("agent", runId);
    const state = await this.metadataService.readMetadataState(runId);
    if (state.kind === "missing") throw new Error(`Run '${runId}' was not found.`);
    if (state.kind === "unreadable") throw new Error(`Run '${runId}' metadata is unreadable.`);
    const metadata = state.metadata;
    if (isCollaborationEligibleStandaloneRun(metadata) !== Boolean(input.memberExecutionContext)) {
      throw new Error(isCollaborationEligibleStandaloneRun(metadata)
        ? `Run '${runId}' is activated only by its standalone run root (its agent's member context is missing).`
        : `Run '${runId}' is not collaboration-eligible; it takes no member context.`);
    }
    // The explicit pending field decides, not a missing session ID.
    if (metadata.pendingRuntimeSwitch) return this.activateSwitched(metadata, input);
    if (metadata.preparedAt && !metadata.startedAt) return this.activatePrepared(metadata, input);
    if (!metadata.startedAt) throw new Error(`Run '${runId}' is not in a supported activation state.`);
    return this.restoreStarted(metadata, input);
  }

  /** The first start of a prepared run, or a plain new one of a run nobody spoke with, which keeps its first start time. */
  private async activatePrepared(metadata: AgentRunMetadata, input: StandaloneRunAgentActivationInput): Promise<StandaloneAgentRunActivationResult> {
    this.tokenUsageReadiness.assertCurrentSchemaReady();
    const config = await this.buildConfig(metadata, input);
    const candidate = await this.agentRunManager.beginActivation({ kind: "new", runId: metadata.runId, config }).prepare();
    await this.validateCandidateOrAbort(candidate, metadata.runtimeKind, metadata.runId);
    const startedAt = metadata.startedAt ?? new Date().toISOString();
    return this.persistAndPublish({
      candidate,
      original: metadata,
      target: {
        ...metadata,
        runtimeKind: candidate.runtimeKind,
        platformAgentRunId: candidate.platformAgentRunId,
        startedAt,
      },
      unchangedIsRetryable: true,
    });
  }

  /**
   * The first input after a saved agent runtime switch (autobyteus-316). In order: a ticket (the switch and the watermark: the
   * last record the previous agent wrote; nothing is written), a fresh session of the new agent runtime (its candidate may
   * write records of its own while it prepares), the archive step behind the marker, the metadata commit that clears the
   * pending switch, and the publication. The hand-over notice is not registered here: it is derived from the raw traces when
   * the first input is dispatched.
   *
   * A failure before the archive step succeeded leaves nothing behind: the candidate is aborted, and only when its release is
   * confirmed are the records it wrote after the watermark removed, so the previous agent's file is what it was. A failure
   * after the marker leaves the metadata pending; sending again finds the marker and the segment and completes the switch.
   */
  private async activateSwitched(metadata: AgentRunMetadata, input: StandaloneRunAgentActivationInput): Promise<StandaloneAgentRunActivationResult> {
    const runtimeSwitch = buildRuntimeSwitch(metadata);
    if (!this.switching || !runtimeSwitch) {
      // Fails closed before anything changes; the save of a switch is rejected for runs built without the port.
      throw new Error(`Run '${metadata.runId}' has a pending agent runtime switch that this activation cannot make.`);
    }
    return this.activateInFreshSession(metadata, input, runtimeSwitch);
  }

  /**
   * A session renewal (autobyteus-599): the run's runtime reported that its saved session no longer exists. Only once the
   * failed restore is confirmed released, the run continues in a fresh session of the same runtime and model through the
   * switch steps, with the lost-session marker; the key holds the lost session, so a retry after a failure part-way finds its
   * marker and segment. A release that is not confirmed, or a lifecycle built without the switch port, keeps the error.
   * A session of another account (autobyteus-498) is renewed the same way; where nothing was said, there is nothing to hand over.
   */
  private async renewLostSession(metadata: AgentRunMetadata, input: StandaloneRunAgentActivationInput,
    failed: AgentRunActivationOperation, lost: SavedRuntimeSessionMissingError): Promise<StandaloneAgentRunActivationResult> {
    if (!this.switching || (await failed.releasePrivate()).kind !== "released") throw lost;
    const accountChanged = lost instanceof ConversationOnAnotherAccountError;
    if (accountChanged && getAgentConversationActivityInspector()
      .inspect({ agentRunId: metadata.runId, memoryDir: metadata.memoryDir }).kind === "none") return this.activatePrepared(metadata, input);
    console.warn(accountChanged ? "RUNTIME_ACCOUNT_CHANGED" : "RUNTIME_SESSION_LOST", { runId: metadata.runId, runtimeKind: metadata.runtimeKind, lostPlatformAgentRunId: lost.platformAgentRunId });
    return this.activateInFreshSession(metadata, input, buildSessionRenewal({ runId: metadata.runId,
      side: { runtimeKind: metadata.runtimeKind, llmModelIdentifier: metadata.llmModelIdentifier }, lostPlatformAgentRunId: lost.platformAgentRunId, accountChanged }));
  }

  /** The fresh-session steps of a switch or a renewal (the order and failure rules above); needs the switch port. */
  private async activateInFreshSession(metadata: AgentRunMetadata, input: StandaloneRunAgentActivationInput,
    runtimeSwitch: RuntimeSwitch): Promise<StandaloneAgentRunActivationResult> {
    const memory = this.switching!.memory;
    this.tokenUsageReadiness.assertExistingRunRestoreReady();
    const config = await this.buildConfig(metadata, input);
    const ticket = memory.begin(metadata.memoryDir, runtimeSwitch);
    const operation = this.agentRunManager.beginActivation({ kind: "new", runId: metadata.runId, config });
    let prepared: AgentRunActivationCandidate | null = null;
    try {
      prepared = await operation.prepare();
      const mismatch = this.candidateIdentityError(prepared, metadata.runtimeKind, metadata.runId);
      if (mismatch) throw mismatch;
      memory.record(metadata.memoryDir, ticket);
    } catch (error) {
      await this.discardFailedSwitchAttempt(operation, prepared, ticket, metadata.memoryDir);
      throw error;
    }
    // From here the marker is in the file: a failure leaves the switch pending and nothing is discarded.
    const { pendingRuntimeSwitch: _pending, ...withoutPending } = metadata;
    return this.persistAndPublish({
      candidate: prepared,
      original: metadata,
      target: {
        ...withoutPending,
        runtimeKind: prepared.runtimeKind,
        platformAgentRunId: prepared.platformAgentRunId,
        startedAt: metadata.startedAt!,
      },
      unchangedIsRetryable: true,
    });
  }

  /**
   * Removes what a failed switch attempt's candidate wrote after the watermark, but only when the candidate's release is
   * confirmed: a candidate that is quarantined or still closing may still write, so nothing is discarded and the run stays
   * quarantined until restart or until its release is joined (as the activation code does for every failure). A prepared
   * candidate is aborted first, and an abort that cannot be confirmed ends the attempt with the cleanup error; when prepare
   * itself threw there is no candidate, and the activation operation says whether its own cleanup was confirmed. A discard that
   * itself fails is logged and does not hide the attempt's own error.
   */
  private async discardFailedSwitchAttempt(
    operation: AgentRunActivationOperation,
    candidate: AgentRunActivationCandidate | null,
    ticket: RuntimeSwitchTicket,
    memoryDir: string,
  ): Promise<void> {
    if (candidate) await this.abortForRetry(candidate);
    else if (operation.inspect() !== "released") return;
    try {
      this.switching!.memory.discard(memoryDir, ticket);
    } catch (error) {
      console.warn(`RUNTIME_SWITCH_DISCARD_FAILED:${ticket.runtimeSwitch.runId}: ${String(error)}`);
    }
  }

  private async restoreStarted(metadata: AgentRunMetadata, input: StandaloneRunAgentActivationInput): Promise<StandaloneAgentRunActivationResult> {
    this.tokenUsageReadiness.assertExistingRunRestoreReady();
    await this.refuseStoredModelNotOffered(metadata);
    const config = await this.buildConfig(metadata, input);
    let candidate: AgentRunActivationCandidate;
    if (isExternalProviderRuntimeKind(metadata.runtimeKind)) {
      const platformAgentRunId = metadata.platformAgentRunId?.trim();
      if (!platformAgentRunId || platformAgentRunId === metadata.runId) {
        throw new AgentRunActivationError(
          "PLATFORM_AGENT_RUN_BINDING_INVALID",
          "The persisted provider conversation identity is missing or invalid.",
        );
      }
      const operation = this.agentRunManager.beginActivation({ kind: "platform_restore",
        runId: metadata.runId,
        config,
        platformAgentRunId,
      });
      try {
        candidate = await operation.prepare();
      } catch (error) {
        // Only the runtime's own "this session does not exist" renews; an AggregateError (a quarantined cleanup) never does.
        if (error instanceof SavedRuntimeSessionMissingError) return this.renewLostSession(metadata, input, operation, error);
        throw error;
      }
    } else {
      candidate = await this.agentRunManager.beginActivation({ kind: "restore", context: new AgentRunContext({
        runId: metadata.runId,
        config,
        runtimeContext: null,
      }) }).prepare();
    }
    await this.validateCandidateOrAbort(candidate, metadata.runtimeKind, metadata.runId);
    return this.persistAndPublish({
      candidate,
      original: metadata,
      target: {
        ...metadata,
        runtimeKind: candidate.runtimeKind,
        platformAgentRunId: candidate.platformAgentRunId,
        startedAt: metadata.startedAt!,
      },
      unchangedIsRetryable: false,
    });
  }

  private async persistAndPublish(input: {
    candidate: AgentRunActivationCandidate;
    original: AgentRunMetadata;
    target: AgentRunMetadata & { startedAt: string };
    /** True when a commit that did not land leaves the stored metadata equal to `original` and sending again is safe: a prepared start and a switch. */
    unchangedIsRetryable: boolean;
  }): Promise<StandaloneAgentRunActivationResult> {
    let persisted: AgentRunMetadata | null = null;
    try {
      persisted = await this.historyCatalogService.recordRunStarted({
        ...input.target,
        // The one writer of the activation commit also removes the pending switch the commit makes real.
        clearPendingRuntimeSwitch: Boolean(input.original.pendingRuntimeSwitch),
      });
    } catch {
      persisted = null;
    }
    if (!persisted || !this.isExactly(persisted, input.target)) {
      const state = await this.metadataService.readMetadataState(input.target.runId);
      if (state.kind === "present" && this.isExactly(state.metadata, input.target)) {
        persisted = state.metadata;
      } else if (
        input.unchangedIsRetryable &&
        state.kind === "present" &&
        this.isExactly(state.metadata, input.original)
      ) {
        await this.abortForRetry(input.candidate);
        throw new Error(`Run '${input.target.runId}' activation metadata did not commit.`);
      } else {
        throw await this.abortForIndeterminateCommit(input.candidate, input.target.runId);
      }
    }

    let run: AgentRun;
    try {
      run = input.candidate.commitPublication();
    } catch (error) {
      const cleanup = await input.candidate.abort();
      const cause = cleanup.kind === "quarantined"
        ? new AggregateError([error, cleanup.error], "Publication and private candidate cleanup failed.")
        : error;
      const commitError = new AgentRunActivationError(
        "STANDALONE_AGENT_RUN_ACTIVATION_COMMIT_INDETERMINATE",
        `Run '${input.target.runId}' publication failed after durable activation.`,
        { cause },
      );
      this.quarantines.set(input.target.runId, commitError);
      throw commitError;
    }
    return { run, metadata: persisted };
  }

  private async abortForRetry(candidate: AgentRunActivationCandidate): Promise<void> {
    const cleanup = await candidate.abort();
    if (cleanup.kind === "quarantined") {
      throw new AgentRunActivationError(
        "AGENT_RUN_ACTIVATION_CLEANUP_FAILED",
        `Agent run '${candidate.runId}' cleanup could not be confirmed.`,
        { cause: cleanup.error },
      );
    }
  }

  private async abortForIndeterminateCommit(
    candidate: AgentRunActivationCandidate,
    runId: string,
  ): Promise<AgentRunActivationError> {
    const cleanup = await candidate.abort();
    const cause = cleanup.kind === "quarantined" ? cleanup.error : undefined;
    return new AgentRunActivationError(
      "STANDALONE_AGENT_RUN_ACTIVATION_COMMIT_INDETERMINATE",
      `Run '${runId}' activation commit is indeterminate and is quarantined until restart.`,
      { cause },
    );
  }

  private candidateIdentityError(
    candidate: AgentRunActivationCandidate,
    runtimeKind: RuntimeKind,
    runId: string,
  ): Error | null {
    return candidate.runId !== runId || candidate.runtimeKind !== runtimeKind
      ? new Error("AgentRun activation candidate identity does not match its metadata.")
      : isExternalProviderRuntimeKind(runtimeKind) &&
          (!candidate.platformAgentRunId || candidate.platformAgentRunId === runId)
        ? new AgentRunActivationError(
            "PLATFORM_AGENT_RUN_BINDING_INVALID",
            "The external runtime did not provide a valid provider conversation identity.",
          )
        : null;
  }

  private async validateCandidateOrAbort(
    candidate: AgentRunActivationCandidate,
    runtimeKind: RuntimeKind,
    runId: string,
  ): Promise<void> {
    const error = this.candidateIdentityError(candidate, runtimeKind, runId);
    if (!error) return;
    await this.abortForRetry(candidate);
    throw error;
  }

  private async buildConfig(metadata: AgentRunMetadata, input: StandaloneRunAgentActivationInput): Promise<AgentRunConfig> {
    const workspace = await this.workspaceManager.ensureWorkspaceByRootPath(metadata.workspaceRootPath);
    return new AgentRunConfig({
      runtimeKind: metadata.runtimeKind,
      agentDefinitionId: metadata.agentDefinitionId,
      llmModelIdentifier: metadata.llmModelIdentifier,
      autoExecuteTools: metadata.autoExecuteTools,
      workspaceId: workspace.workspaceId,
      memoryDir: metadata.memoryDir,
      llmConfig: metadata.llmConfig,
      applicationExecutionContext: metadata.applicationExecutionContext ?? null,
      memberExecutionContext: input.memberExecutionContext,
      // A run started under a Project is told it again on every start (DS-005); a deleted Project yields none.
      project: await readRunProjectContext({ kind: "agent", runId: metadata.runId }),
    });
  }

  private isExactly(current: AgentRunMetadata, expected: AgentRunMetadata): boolean {
    return JSON.stringify(current) === JSON.stringify(expected);
  }
}
