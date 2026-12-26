import { applicationErrorText } from "autobyteus-ts/secrets/key-problem.js";
import { throwApplicationRunError } from "./application-run-errors.js";
import { toPublicApplicationAgentBinding, type ApplicationAgentBindingRecord } from "../domain/models.js";
import {
  ApplicationAgentTargetError,
  type ApplicationAgentContinueResult, type ApplicationAgentContinueTurnInput,
  type ApplicationAgentSwitchModelInput, type ApplicationAgentSwitchOptions, type ApplicationAgentSwitchResult,
} from "@autobyteus/application-sdk-contracts";
import { turnIdOfReplayTurnGroup } from "../../run-history/projection/historical-replay-event-identity.js";
import { turnFailureOf } from "../../agent-execution/turn-failures/turn-failure-records.js";
import { conversationSwitchTarget } from "./conversation-switch-target.js";
import type { ConversationSwitchOptions } from "../../model-routing/services/conversation-switch-options.js";
import { requireConversationModelSwitch, requireConversationTurnId } from "../domain/application-conversation-change-validator.js";
import type {
  ApplicationEffectiveLaunchConfiguration,
  ApplicationAgentBinding,
  ApplicationAgentInput,
  ApplicationAgentTeamBinding,
  ApplicationAgentTargetAddress,
  ApplicationAgentBindingListFilter,
  ApplicationRuntimeInput,
  ApplicationExecutionResourceSummary,
  ApplicationStartAgentInput,
  ApplicationStartAgentTeamInput,
} from "@autobyteus/application-sdk-contracts";
import { requireApplicationAgentInputWithinLimits } from "../domain/application-agent-input-validator.js";
import type { ApplicationOrchestrationStartupGate } from "./application-orchestration-startup-gate.js";
import type { ApplicationExecutionResourceResolver } from "./application-execution-resource-resolver.js";
import type { ApplicationRunBindingLaunchService } from "./application-run-binding-launch-service.js";
import type { ApplicationAvailabilityService } from "./application-availability-service.js";
import type { ApplicationLaunchConfigurationService } from "../../application-platform/launch-configuration/application-launch-configuration-service.js";
import type { ApplicationRunObserverService } from "./application-run-observer-service.js";
import type { ApplicationBindingOperationQueue } from "./application-binding-operation-queue.js";
import type { ApplicationRunBindingContinuationService } from "./application-run-binding-continuation-service.js";
import type { ApplicationLaunchSaveService } from "./application-launch-save-service.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import type { ApplicationRunLookupStore } from "../stores/application-run-lookup-store.js";
import type { RunningApplicationsFeed } from "./running-applications-feed.js";
import type { ApplicationComputerRemoval } from "../domain/application-computer-removal.js";
import type { AgentRunHistoryService } from "../../run-history/services/agent-run-history-service.js";
import type { TeamRunHistoryService } from "../../run-history/services/team-run-history-service.js";
import type {
  ApplicationAgentExecution,
  ApplicationExecutionConversationRuns,
  ApplicationExecutionInputDisposition,
  ApplicationExecutionMemoryLookup,
  ApplicationPublishedArtifactAccess,
  ResolvedApplicationAgentExecutionTarget,
  ApplicationTeamExecution,
} from "../../application-platform/execution/application-execution-scope-contracts.js";
import {
  ApplicationAgentTargetAuthorizationService,
  type ApplicationAgentTargetAuthorizationLease,
} from "./application-agent-target-authorization-service.js";
import {
  ApplicationRunBindingTerminalTransitionService,
} from "./application-run-binding-terminal-transition-service.js";
import {
  buildApplicationRuntimeInputTargetAddress,
  buildRuntimeInputMessage,
  rejectUnsupportedApplicationAgentInput,
  rejectUnsupportedApplicationRuntimeTargetName,
} from "./application-runtime-input-normalizer.js";

/** The run history's removal of an application's own runs: the user's removal without the owner refusal (UC-002). */
export type ApplicationRunRemoval = Pick<AgentRunHistoryService, "deleteApplicationRun">
  & Pick<TeamRunHistoryService, "deleteApplicationTeamRun">;

const cloneBinding = (binding: ApplicationAgentBindingRecord): ApplicationAgentBindingRecord => structuredClone(binding);

/** Initial and later inputs, for agents and Team members, share this boundary. */
const requireAcceptedInput = async (runId: string, post: Promise<ApplicationExecutionInputDisposition>): Promise<void> => {
  const result = await post.catch(throwApplicationRunError);
  if (result.kind === "NOT_AVAILABLE") throw new Error(`Application runtime '${runId}' is not available.`);
  if (result.kind === "REJECTED") {
    throw new Error(applicationErrorText(result.message, result.keyProblem) ?? "Application runtime rejected the input.");
  }
};

export class ApplicationOrchestrationHostService {
  constructor(
    private readonly dependencies: {
      startupGate: ApplicationOrchestrationStartupGate;
      availabilityService: ApplicationAvailabilityService;
      executionResourceResolver: ApplicationExecutionResourceResolver;
      launchConfigurationService: ApplicationLaunchConfigurationService;
      launchSaveService: ApplicationLaunchSaveService;
      runBindingLaunchService: ApplicationRunBindingLaunchService;
      bindingStore: ApplicationRunBindingStore;
      lookupStore: ApplicationRunLookupStore;
      runObserverService: ApplicationRunObserverService;
      agentExecution: ApplicationAgentExecution;
      teamExecution: ApplicationTeamExecution;
      artifacts: ApplicationPublishedArtifactAccess;
      memory: ApplicationExecutionMemoryLookup;
      conversationRuns: ApplicationExecutionConversationRuns;
      switchOptions: Pick<ConversationSwitchOptions, "read">;
      agentTargetAuthorizationService: ApplicationAgentTargetAuthorizationService;
      terminalTransitionService: ApplicationRunBindingTerminalTransitionService;
      runRemoval: ApplicationRunRemoval;
      /** Told when a deleted binding leaves the app's Agent activity. */
      agentActivity: Pick<RunningApplicationsFeed, "agentActivityChanged">;
      /** A deleted binding's computers (autobyteus-752 SR-004), removed before its lookup rows. */
      computers: Pick<ApplicationComputerRemoval, "removeBindingComputers">;
      /** One operation at a time per binding (autobyteus-789): send, reopen, idle shutdown, terminate, end, delete. */
      queue: ApplicationBindingOperationQueue;
      continuation: ApplicationRunBindingContinuationService;
    },
  ) {}

  private async requireApplicationActive(applicationId: string): Promise<void> {
    await this.dependencies.availabilityService.requireApplicationActive(applicationId);
  }

  async listAvailableExecutionResources(
    applicationId: string,
    filter?: { source?: "bundle" | "shared" | null; kind?: "AGENT" | "AGENT_TEAM" | null } | null,
  ): Promise<ApplicationExecutionResourceSummary[]> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.dependencies.executionResourceResolver.listAvailableExecutionResources(applicationId, filter);
  }

  async requireRunnableExecutionResource(
    applicationId: string,
    slotKey: string,
  ): Promise<ApplicationEffectiveLaunchConfiguration> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.dependencies.launchConfigurationService.requireRunnableConfiguration(applicationId, slotKey);
  }

  async getApplicationLaunchConfigurationView(applicationId: string) {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.dependencies.launchConfigurationService.getApplicationLaunchConfigurationView(applicationId);
  }

  async upsertApplicationLaunchOverride(
    applicationId: string,
    slotKey: string,
    input: Parameters<ApplicationLaunchConfigurationService["upsertOverride"]>[2],
  ) {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.dependencies.launchSaveService.save(applicationId, slotKey, input);
  }

  async removeApplicationLaunchOverride(
    applicationId: string,
    slotKey: string,
  ) {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.dependencies.launchSaveService.save(applicationId, slotKey, null);
  }

  async startAgent(
    applicationId: string,
    input: ApplicationStartAgentInput,
  ): Promise<ApplicationAgentBinding> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.completeStartedBinding(
      await this.dependencies.runBindingLaunchService.startAgentRunBinding(applicationId, input),
      input.initialInput,
    );
    const publicBinding = toPublicApplicationAgentBinding(binding);
    if (publicBinding.runtime.subject !== "AGENT_RUN") {
      throw new Error("Agent launch returned a non-agent binding.");
    }
    return publicBinding as ApplicationAgentBinding;
  }

  async startAgentTeam(
    applicationId: string,
    input: ApplicationStartAgentTeamInput,
  ): Promise<ApplicationAgentTeamBinding> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.completeStartedBinding(
      await this.dependencies.runBindingLaunchService.startAgentTeamRunBinding(applicationId, input),
      input.initialInput,
    );
    const publicBinding = toPublicApplicationAgentBinding(binding);
    if (publicBinding.runtime.subject !== "TEAM_RUN") {
      throw new Error("Agent-team launch returned a non-team binding.");
    }
    return publicBinding as ApplicationAgentTeamBinding;
  }

  private async completeStartedBinding(
    binding: ApplicationAgentBindingRecord,
    initialInput: ApplicationRuntimeInput | null | undefined,
  ): Promise<ApplicationAgentBindingRecord> {
    const attached = await this.dependencies.runObserverService.attachBinding(binding, { emitAttachedEvent: true });
    if (!attached) {
      throw new Error(`Runtime observer could not attach to application run binding '${binding.bindingId}'.`);
    }
    if (initialInput) {
      await this.postRunInputInternal(binding, initialInput);
    }
    return cloneBinding(binding);
  }

  async getRunBinding(
    applicationId: string,
    bindingId: string,
  ): Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding | null> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
    return binding ? toPublicApplicationAgentBinding(binding) : null;
  }

  async findRunBindingByLaunchRequestId(
    applicationId: string,
    launchRequestId: string,
  ): Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding | null> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.dependencies.bindingStore.findBindingByLaunchRequestId(applicationId, launchRequestId);
    return binding ? toPublicApplicationAgentBinding(binding) : null;
  }

  async listRunBindings(
    applicationId: string,
    filter?: ApplicationAgentBindingListFilter | null,
  ): Promise<Array<ApplicationAgentBinding | ApplicationAgentTeamBinding>> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return (await this.dependencies.bindingStore.listBindings(applicationId, filter)).map(toPublicApplicationAgentBinding);
  }

  async listRunPublishedArtifacts(
    applicationId: string,
    runId: string,
  ) {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.requireBindingForRun(applicationId, runId);
    const memberMemoryDir = await this.resolveBoundMemberMemoryDir(binding, runId);
    if (memberMemoryDir) {
      return this.dependencies.artifacts.getPublishedArtifactsFromMemoryDir(memberMemoryDir);
    }
    return this.dependencies.artifacts.getRunPublishedArtifacts(
      binding.runtime.members.some((member) => member.agentRunId === runId)
        ? runId
        : binding.runtime.subject === "AGENT_RUN" ? binding.runtime.agentRunId : binding.runtime.teamRunId,
    );
  }

  async readPublishedArtifactRevision(
    applicationId: string,
    input: { runId: string; revisionId: string },
  ): Promise<string | null> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.requireBindingForRun(applicationId, input.runId);
    const memberMemoryDir = await this.resolveBoundMemberMemoryDir(binding, input.runId);
    if (memberMemoryDir) {
      return this.dependencies.artifacts.getPublishedArtifactRevisionTextFromMemoryDir({
        memoryDir: memberMemoryDir,
        revisionId: input.revisionId,
      });
    }
    return this.dependencies.artifacts.getPublishedArtifactRevisionText(input);
  }

  async sendRunInput(
    applicationId: string,
    input: {
      address: ApplicationAgentTargetAddress;
      input: ApplicationAgentInput;
    },
  ): Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding> {
    await this.dependencies.startupGate.awaitReady();
    rejectUnsupportedApplicationAgentInput(input.input);
    requireApplicationAgentInputWithinLimits(input.input);
    return this.dependencies.queue.run(applicationId, String(input.address?.bindingId), async () => {
      const descriptor = await this.dependencies.agentTargetAuthorizationService.authorizeTarget(applicationId, input.address);
      await this.dependencies.continuation.beforeInput(applicationId, descriptor.binding.bindingId);
      await this.postAuthorizedRunInputInternal(descriptor.runtime, input.input);
      return structuredClone(descriptor.binding);
    });
  }

  /** Reopen of an ended binding (autobyteus-789 DS-F2): the continuation service's order, in the binding's queue. */
  async reopenRunBinding(applicationId: string, bindingId: string): Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return toPublicApplicationAgentBinding(await this.dependencies.continuation.reopen(applicationId, bindingId));
  }

  /** Idle shutdown (autobyteus-789 DS-F2): ends the binding's run only when its owner finds it quiet. */
  async shutDownRunBindingIfIdle(applicationId: string, bindingId: string): Promise<{
    shutDown: boolean; binding: ApplicationAgentBinding | ApplicationAgentTeamBinding | null;
  }> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const { shutDown, binding } = await this.dependencies.continuation.shutDownIfIdle(applicationId, bindingId);
    return { shutDown, binding: binding ? toPublicApplicationAgentBinding(binding) : null };
  }

  /**
   * Interrupts the addressed run's current turn (autobyteus-789 DS-F3, the page's Stop): an ATTACHED or FAILED binding of
   * the app; a team address without a member interrupts each of its members. The run stays open.
   */
  async interruptRun(applicationId: string, address: ApplicationAgentTargetAddress): Promise<void> {
    const { runtime } = await this.dependencies.agentTargetAuthorizationService.authorizeTarget(applicationId, address);
    if (runtime.subject === "AGENT_RUN") return this.dependencies.agentExecution.interruptAgentRun(runtime.agentRunId);
    await Promise.all(runtime.producers.map((producer) =>
      this.dependencies.teamExecution.interruptTeamMember(runtime.teamRunId, producer.agentRunId)));
  }

  /**
   * Switches one conversation's runtime and model (autobyteus-844 DS-003), for its page or its app's backend. The request
   * names a failed turn as the page's entries do; one that names no turn of a run can no longer be continued.
   */
  async switchConversationModel(applicationId: string, input: ApplicationAgentSwitchModelInput): Promise<ApplicationAgentSwitchResult> {
    const change = requireConversationModelSwitch(input);
    const { bindingId, memberRunId } = await this.dependencies.agentTargetAuthorizationService.authorizeConversation(applicationId, input.address);
    const turnId = change.turnId === null ? null : turnIdOfReplayTurnGroup(change.turnId);
    if (change.turnId !== null && !turnId) return { outcome: "ALREADY_CONTINUED", reason: null };
    const result = await this.dependencies.continuation.switchModel(applicationId, bindingId, { memberRunId, from: change.from, to: change.to, turnId });
    if (result.outcome === "SWITCHED") await this.dependencies.launchSaveService.savePick(applicationId, input.address, change.to);
    return result;
  }

  /** Continues one conversation's failed turn on its current model (DS-004). */
  async continueConversationTurn(applicationId: string, input: ApplicationAgentContinueTurnInput): Promise<ApplicationAgentContinueResult> {
    const turnGroupId = requireConversationTurnId(input?.turnId);
    const { bindingId, memberRunId } = await this.dependencies.agentTargetAuthorizationService.authorizeConversation(applicationId, input.address);
    const turnId = turnIdOfReplayTurnGroup(turnGroupId);
    if (!turnId) return { outcome: "NOT_CONTINUABLE", reason: null };
    return this.dependencies.continuation.continueTurn(applicationId, bindingId, { memberRunId, turnId });
  }

  /** What one conversation's model picker offers (DS-002); `turnGroupId`: the failed turn it is for, `null`: none. */
  async readSwitchOptions(
    applicationId: string,
    address: ApplicationAgentTargetAddress,
    turnGroupId: string | null,
  ): Promise<ApplicationAgentSwitchOptions> {
    const { run } = await this.dependencies.agentTargetAuthorizationService.authorizeConversation(applicationId, address);
    const facts = await this.dependencies.conversationRuns.factsOf(run);
    if (!facts) throw new ApplicationAgentTargetError("TARGET_NOT_AVAILABLE", "The application agent target is not available: its run is gone.");
    const turnId = turnGroupId ? turnIdOfReplayTurnGroup(turnGroupId) : null;
    const failure = turnId ? turnFailureOf(facts.memoryDir, turnId) : null;
    return this.dependencies.switchOptions.read(failure ? {
      ...conversationSwitchTarget(run), turnId: failure.turnId, agentDefinitionId: facts.agentDefinitionId,
      failed: { runtimeKind: failure.runtimeKind, llmModelIdentifier: failure.llmModelIdentifier },
    } : { failed: null });
  }

  /** Whether the binding's run is working now, as its observer saw it (autobyteus-789 conversation read). */
  isBindingWorking(bindingId: string): boolean {
    return this.dependencies.runObserverService.isWorking(bindingId);
  }

  async terminateRunBinding(
    applicationId: string,
    bindingId: string,
  ): Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding | null> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.dependencies.queue.run(applicationId, bindingId, () => this.endBinding(applicationId, bindingId, "explicit_terminate"));
  }

  /**
   * Deletes one of the app's bindings with its runs (autobyteus-80 UC-002, DS-004): ends it if open, removes its runs
   * (the history refuses a run still live or one whose delegated run works: the call rejects with its message), then the
   * computers its runs created (autobyteus-752 SR-004, `run_deleted`, no event; one that cannot be removed rejects the
   * call), then its lookup rows (a computer's owner is derived from them, so they go only after its computers), then its
   * own rows, last, so a repeated delete finishes a partial one. A binding the app does not have (deleted, never existed,
   * another app's) resolves with nothing changed.
   */
  async deleteRunBinding(applicationId: string, bindingId: string): Promise<void> {
    await this.dependencies.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    await this.dependencies.queue.run(applicationId, bindingId, () => this.deleteBinding(applicationId, bindingId));
  }

  private async deleteBinding(applicationId: string, bindingId: string): Promise<void> {
    const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
    if (!binding) return;
    await this.endBinding(applicationId, bindingId, "explicit_delete");
    const removal = binding.runtime.subject === "AGENT_RUN"
      ? await this.dependencies.runRemoval.deleteApplicationRun(binding.runtime.agentRunId)
      : await this.dependencies.runRemoval.deleteApplicationTeamRun(binding.runtime.teamRunId);
    if (!removal.success) throw new Error(removal.message);
    const computerFailures = await this.dependencies.computers.removeBindingComputers(applicationId, bindingId);
    if (computerFailures.length > 0) {
      throw new Error(`The run's computers could not be removed: ${computerFailures
        .map((failure) => `${failure.computerId ?? "(list)"}: ${String(failure.error)}`).join("; ")}`);
    }
    this.dependencies.lookupStore.deleteBindingLookups(applicationId, bindingId);
    await this.dependencies.bindingStore.deleteBinding(applicationId, bindingId);
    this.dependencies.agentActivity.agentActivityChanged(applicationId);
  }

  /**
   * Ends one open binding on the user's request (autobyteus-732): Stop of its app (DS-003), or a stop of its run from the
   * run view or run row (SR-007). `terminateRunBinding` with the reason, without the availability check: an app that
   * became unavailable (a package update's quarantine) can still have open bindings, and the user may stop them.
   */
  async endRunBinding(
    applicationId: string,
    bindingId: string,
    reason: "application_stopped" | "user_stopped",
  ): Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding | null> {
    await this.dependencies.startupGate.awaitReady();
    return this.dependencies.queue.run(applicationId, bindingId, () => this.endBinding(applicationId, bindingId, reason));
  }

  private async endBinding(
    applicationId: string,
    bindingId: string,
    reason: string,
  ): Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding | null> {
    const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
    if (!binding) {
      return null;
    }
    if (binding.status === "TERMINATED" || binding.status === "ORPHANED") {
      return toPublicApplicationAgentBinding(binding);
    }

    // Record D is read before the observer goes and before the stop's interrupt makes the run idle (DS-011).
    const endedWhileWorking = this.dependencies.runObserverService.isWorking(binding.bindingId);
    await this.dependencies.runObserverService.detachBinding(binding.bindingId);
    if (binding.runtime.subject === "AGENT_RUN") {
      await this.dependencies.agentExecution.terminateAgentRun(binding.runtime.agentRunId);
    } else {
      await this.dependencies.teamExecution.terminateTeamRun(binding.runtime.teamRunId);
    }

    const transitioned = await this.dependencies.terminalTransitionService.transition({
      applicationId,
      bindingId,
      status: "TERMINATED",
      reason,
      endedWhileWorking,
    });
    return transitioned ? toPublicApplicationAgentBinding(transitioned) : null;
  }

  async openAgentEventStreamLease(
    applicationId: string,
    address: ApplicationAgentTargetAddress,
    onBindingEnded: () => void,
  ): Promise<ApplicationAgentTargetAuthorizationLease> {
    return this.dependencies.agentTargetAuthorizationService.openLease(applicationId, address, onBindingEnded);
  }

  private async requireBindingForRun(
    applicationId: string,
    runId: string,
  ): Promise<ApplicationAgentBindingRecord> {
    const bindings = await this.dependencies.bindingStore.listBindings(applicationId, null);
    const binding = bindings.find((candidate) =>
      (candidate.runtime.subject === "AGENT_RUN" ? candidate.runtime.agentRunId : candidate.runtime.teamRunId) === runId ||
        candidate.runtime.members.some((member) => member.agentRunId === runId),
    ) ?? null;
    if (!binding) {
      throw new Error(`Application runtime '${runId}' is not bound to application '${applicationId}'.`);
    }
    return binding;
  }

  private async resolveBoundMemberMemoryDir(
    binding: ApplicationAgentBindingRecord,
    runId: string,
  ): Promise<string | null> {
    if (binding.runtime.subject !== "TEAM_RUN" || !binding.runtime.members.some((member) => member.agentRunId === runId)) {
      return null;
    }

    const target = await this.dependencies.memory.resolveTeamMemberLocation({
      teamRunId: binding.runtime.teamRunId,
      agentRunId: runId,
    });
    if (!target) {
      return null;
    }

    return target.memoryDir;
  }

  private async postRunInputInternal(
    binding: ApplicationAgentBindingRecord,
    input: ApplicationRuntimeInput,
  ): Promise<void> {
    rejectUnsupportedApplicationRuntimeTargetName(input);
    const message = buildRuntimeInputMessage(input);
    if (binding.runtime.subject === "AGENT_RUN") {
      return requireAcceptedInput(
        binding.runtime.agentRunId,
        this.dependencies.agentExecution.postAgentInput(binding.runtime.agentRunId, message),
      );
    }

    const targetMemberAddress = buildApplicationRuntimeInputTargetAddress(input);
    const targetAgentRunId = targetMemberAddress
      ? binding.runtime.members.find((member) => member.memberAddress === targetMemberAddress)?.agentRunId ?? null
      : null;
    if (targetMemberAddress && !targetAgentRunId) {
      throw new Error("Application runtime input target does not belong to the bound team runtime.");
    }
    return requireAcceptedInput(
      binding.runtime.teamRunId,
      this.dependencies.teamExecution.postTeamInput(binding.runtime.teamRunId, message, targetAgentRunId),
    );
  }

  private async postAuthorizedRunInputInternal(
    target: ResolvedApplicationAgentExecutionTarget,
    input: ApplicationAgentInput,
  ): Promise<void> {
    rejectUnsupportedApplicationAgentInput(input);
    const message = buildRuntimeInputMessage(input);
    if (target.subject === "AGENT_RUN") {
      return requireAcceptedInput(
        target.agentRunId,
        this.dependencies.agentExecution.postAgentInput(target.agentRunId, message),
      );
    }
    return requireAcceptedInput(
      target.teamRunId,
      this.dependencies.teamExecution.postTeamInput(target.teamRunId, message, target.targetAgentRunId),
    );
  }
}
