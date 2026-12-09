import { toPublicApplicationAgentBinding, type ApplicationAgentBindingRecord } from "../domain/models.js";
import type {
  ApplicationEffectiveLaunchConfiguration,
  ApplicationAgentBinding,
  ApplicationAgentInput,
  ApplicationAgentTeamBinding,
  ApplicationAgentTargetAddress,
  ApplicationAgentBindingListFilter,
  ApplicationRuntimeInput,
  ApplicationExecutionResourceRef,
  ApplicationExecutionResourceSummary,
  ApplicationStartAgentInput,
  ApplicationStartAgentTeamInput,
} from "@autobyteus/application-sdk-contracts";
import { requireApplicationAgentInputWithinLimits } from "../domain/application-agent-input-validator.js";
import type { ApplicationExecutionEventIngressService } from "./application-execution-event-ingress-service.js";
import type { ApplicationOrchestrationStartupGate } from "./application-orchestration-startup-gate.js";
import type { ApplicationExecutionResourceResolver } from "./application-execution-resource-resolver.js";
import type { ApplicationRunBindingLaunchService } from "./application-run-binding-launch-service.js";
import type { ApplicationAvailabilityService } from "./application-availability-service.js";
import type { ApplicationLaunchConfigurationService } from "../../application-platform/launch-configuration/application-launch-configuration-service.js";
import type { ApplicationRunObserverService } from "./application-run-observer-service.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import type { ApplicationRunLookupStore } from "../stores/application-run-lookup-store.js";
import type { RunningApplicationsFeed } from "./running-applications-feed.js";
import type { ApplicationComputerService } from "../../application-computers/application-computer-service.js";
import type { AgentRunHistoryService } from "../../run-history/services/agent-run-history-service.js";
import type { TeamRunHistoryService } from "../../run-history/services/team-run-history-service.js";
import type {
  ApplicationAgentExecution,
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

export class ApplicationOrchestrationHostService {
  constructor(
    private readonly dependencies: {
      startupGate: ApplicationOrchestrationStartupGate;
      availabilityService: ApplicationAvailabilityService;
      executionResourceResolver: ApplicationExecutionResourceResolver;
      launchConfigurationService: ApplicationLaunchConfigurationService;
      runBindingLaunchService: ApplicationRunBindingLaunchService;
      bindingStore: ApplicationRunBindingStore;
      lookupStore: ApplicationRunLookupStore;
      runObserverService: ApplicationRunObserverService;
      agentExecution: ApplicationAgentExecution;
      teamExecution: ApplicationTeamExecution;
      ingressService: ApplicationExecutionEventIngressService;
      artifacts: ApplicationPublishedArtifactAccess;
      memory: ApplicationExecutionMemoryLookup;
      agentTargetAuthorizationService: ApplicationAgentTargetAuthorizationService;
      terminalTransitionService: ApplicationRunBindingTerminalTransitionService;
      runRemoval: ApplicationRunRemoval;
      /** Told when a deleted binding leaves the app's Agent activity. */
      agentActivity: Pick<RunningApplicationsFeed, "agentActivityChanged">;
      /** A deleted binding's computers (autobyteus-752 SR-004), removed before its lookup rows. */
      computers: Pick<ApplicationComputerService, "removeBindingComputers">;
    },
  ) {}

  private get startupGate(): ApplicationOrchestrationStartupGate {
    return this.dependencies.startupGate;
  }

  private get availabilityService(): ApplicationAvailabilityService {
    return this.dependencies.availabilityService;
  }

  private get executionResourceResolver(): ApplicationExecutionResourceResolver {
    return this.dependencies.executionResourceResolver;
  }

  private get launchConfigurationService(): ApplicationLaunchConfigurationService {
    return this.dependencies.launchConfigurationService;
  }

  private get runBindingLaunchService(): ApplicationRunBindingLaunchService {
    return this.dependencies.runBindingLaunchService;
  }

  private get bindingStore(): ApplicationRunBindingStore {
    return this.dependencies.bindingStore;
  }

  private get lookupStore(): ApplicationRunLookupStore {
    return this.dependencies.lookupStore;
  }

  private get runObserverService(): ApplicationRunObserverService {
    return this.dependencies.runObserverService;
  }

  private get agentExecution(): ApplicationAgentExecution {
    return this.dependencies.agentExecution;
  }

  private get teamExecution(): ApplicationTeamExecution {
    return this.dependencies.teamExecution;
  }

  private get artifacts(): ApplicationPublishedArtifactAccess {
    return this.dependencies.artifacts;
  }

  private get memory(): ApplicationExecutionMemoryLookup {
    return this.dependencies.memory;
  }

  private get agentTargetAuthorizationService(): ApplicationAgentTargetAuthorizationService {
    return this.dependencies.agentTargetAuthorizationService;
  }

  private get terminalTransitionService(): ApplicationRunBindingTerminalTransitionService {
    return this.dependencies.terminalTransitionService;
  }

  private async requireApplicationActive(applicationId: string): Promise<void> {
    await this.availabilityService.requireApplicationActive(applicationId);
  }

  async listAvailableExecutionResources(
    applicationId: string,
    filter?: { source?: "bundle" | "shared" | null; kind?: "AGENT" | "AGENT_TEAM" | null } | null,
  ): Promise<ApplicationExecutionResourceSummary[]> {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.executionResourceResolver.listAvailableExecutionResources(applicationId, filter);
  }

  async requireRunnableExecutionResource(
    applicationId: string,
    slotKey: string,
  ): Promise<ApplicationEffectiveLaunchConfiguration> {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.launchConfigurationService.requireRunnableConfiguration(applicationId, slotKey);
  }

  async getApplicationLaunchConfigurationView(applicationId: string) {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.launchConfigurationService.getApplicationLaunchConfigurationView(applicationId);
  }

  async previewSelectedApplicationResource(
    applicationId: string,
    slotKey: string,
    executionResourceRef: ApplicationExecutionResourceRef,
  ) {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.launchConfigurationService.previewSelectedResourceBaseline(
      applicationId,
      slotKey,
      executionResourceRef,
    );
  }

  async upsertApplicationLaunchOverride(
    applicationId: string,
    slotKey: string,
    input: Parameters<
      ApplicationLaunchConfigurationService["upsertOverride"]
    >[2],
  ) {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.launchConfigurationService.upsertOverride(
      applicationId,
      slotKey,
      input,
    );
  }

  async removeApplicationLaunchOverride(
    applicationId: string,
    slotKey: string,
  ) {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.launchConfigurationService.removeOverride(applicationId, slotKey);
  }

  async startAgent(
    applicationId: string,
    input: ApplicationStartAgentInput,
  ): Promise<ApplicationAgentBinding> {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.completeStartedBinding(
      await this.runBindingLaunchService.startAgentRunBinding(applicationId, input),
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
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.completeStartedBinding(
      await this.runBindingLaunchService.startAgentTeamRunBinding(applicationId, input),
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
    const attached = await this.runObserverService.attachBinding(binding, { emitAttachedEvent: true });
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
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.bindingStore.getBinding(applicationId, bindingId);
    return binding ? toPublicApplicationAgentBinding(binding) : null;
  }

  async findRunBindingByLaunchRequestId(
    applicationId: string,
    launchRequestId: string,
  ): Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding | null> {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.bindingStore.findBindingByLaunchRequestId(applicationId, launchRequestId);
    return binding ? toPublicApplicationAgentBinding(binding) : null;
  }

  async listRunBindings(
    applicationId: string,
    filter?: ApplicationAgentBindingListFilter | null,
  ): Promise<Array<ApplicationAgentBinding | ApplicationAgentTeamBinding>> {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return (await this.bindingStore.listBindings(applicationId, filter)).map(toPublicApplicationAgentBinding);
  }

  async listRunPublishedArtifacts(
    applicationId: string,
    runId: string,
  ) {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.requireBindingForRun(applicationId, runId);
    const memberMemoryDir = await this.resolveBoundMemberMemoryDir(binding, runId);
    if (memberMemoryDir) {
      return this.artifacts.getPublishedArtifactsFromMemoryDir(memberMemoryDir);
    }
    return this.artifacts.getRunPublishedArtifacts(
      binding.runtime.members.some((member) => member.agentRunId === runId)
        ? runId
        : binding.runtime.subject === "AGENT_RUN" ? binding.runtime.agentRunId : binding.runtime.teamRunId,
    );
  }

  async readPublishedArtifactRevision(
    applicationId: string,
    input: { runId: string; revisionId: string },
  ): Promise<string | null> {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.requireBindingForRun(applicationId, input.runId);
    const memberMemoryDir = await this.resolveBoundMemberMemoryDir(binding, input.runId);
    if (memberMemoryDir) {
      return this.artifacts.getPublishedArtifactRevisionTextFromMemoryDir({
        memoryDir: memberMemoryDir,
        revisionId: input.revisionId,
      });
    }
    return this.artifacts.getPublishedArtifactRevisionText(input);
  }

  async sendRunInput(
    applicationId: string,
    input: {
      address: ApplicationAgentTargetAddress;
      input: ApplicationAgentInput;
    },
  ): Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding> {
    await this.startupGate.awaitReady();
    rejectUnsupportedApplicationAgentInput(input.input);
    requireApplicationAgentInputWithinLimits(input.input);
    const descriptor = await this.agentTargetAuthorizationService.authorizeTarget(applicationId, input.address);
    await this.postAuthorizedRunInputInternal(descriptor.runtime, input.input);
    return structuredClone(descriptor.binding);
  }

  async terminateRunBinding(
    applicationId: string,
    bindingId: string,
  ): Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding | null> {
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    return this.endBinding(applicationId, bindingId, "explicit_terminate");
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
    await this.startupGate.awaitReady();
    await this.requireApplicationActive(applicationId);
    const binding = await this.bindingStore.getBinding(applicationId, bindingId);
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
    this.lookupStore.deleteBindingLookups(applicationId, bindingId);
    await this.bindingStore.deleteBinding(applicationId, bindingId);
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
    await this.startupGate.awaitReady();
    return this.endBinding(applicationId, bindingId, reason);
  }

  private async endBinding(
    applicationId: string,
    bindingId: string,
    reason: string,
  ): Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding | null> {
    const binding = await this.bindingStore.getBinding(applicationId, bindingId);
    if (!binding) {
      return null;
    }
    if (binding.status === "TERMINATED" || binding.status === "ORPHANED") {
      return toPublicApplicationAgentBinding(binding);
    }

    // Record D is read before the observer goes and before the stop's interrupt makes the run idle (DS-011).
    const endedWhileWorking = this.runObserverService.isWorking(binding.bindingId);
    await this.runObserverService.detachBinding(binding.bindingId);
    if (binding.runtime.subject === "AGENT_RUN") {
      await this.agentExecution.terminateAgentRun(binding.runtime.agentRunId);
    } else {
      await this.teamExecution.terminateTeamRun(binding.runtime.teamRunId);
    }

    const transitioned = await this.terminalTransitionService.transition({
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
    return this.agentTargetAuthorizationService.openLease(applicationId, address, onBindingEnded);
  }

  private async requireBindingForRun(
    applicationId: string,
    runId: string,
  ): Promise<ApplicationAgentBindingRecord> {
    const bindings = await this.bindingStore.listBindings(applicationId, null);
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

    const target = await this.memory.resolveTeamMemberLocation({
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
      const result = await this.agentExecution.postAgentInput(
        binding.runtime.agentRunId,
        message,
      );
      if (result.kind === "NOT_AVAILABLE") {
        throw new Error(`Application runtime '${binding.runtime.agentRunId}' is not available.`);
      }
      if (result.kind === "REJECTED") {
        throw new Error(result.message ?? "Application runtime rejected the input.");
      }
      return;
    }

    const targetMemberAddress = buildApplicationRuntimeInputTargetAddress(input);
    const targetAgentRunId = targetMemberAddress
      ? binding.runtime.members.find((member) => member.memberAddress === targetMemberAddress)?.agentRunId ?? null
      : null;
    if (targetMemberAddress && !targetAgentRunId) {
      throw new Error("Application runtime input target does not belong to the bound team runtime.");
    }
    const result = await this.teamExecution.postTeamInput(
      binding.runtime.teamRunId,
      message,
      targetAgentRunId,
    );
    if (result.kind === "NOT_AVAILABLE") {
      throw new Error(`Application runtime '${binding.runtime.teamRunId}' is not available.`);
    }
    if (result.kind === "REJECTED") {
      throw new Error(result.message ?? "Application runtime rejected the input.");
    }
  }

  private async postAuthorizedRunInputInternal(
    target: ResolvedApplicationAgentExecutionTarget,
    input: ApplicationAgentInput,
  ): Promise<void> {
    rejectUnsupportedApplicationAgentInput(input);
    const message = buildRuntimeInputMessage(input);
    if (target.subject === "AGENT_RUN") {
      const result = await this.agentExecution.postAgentInput(target.agentRunId, message);
      if (result.kind === "NOT_AVAILABLE") throw new Error(`Application runtime '${target.agentRunId}' is not available.`);
      if (result.kind === "REJECTED") throw new Error(result.message ?? "Application runtime rejected the input.");
      return;
    }
    const result = await this.teamExecution.postTeamInput(
      target.teamRunId,
      message,
      target.targetAgentRunId,
    );
    if (result.kind === "NOT_AVAILABLE") throw new Error(`Application runtime '${target.teamRunId}' is not available.`);
    if (result.kind === "REJECTED") throw new Error(result.message ?? "Application runtime rejected the input.");
  }
}
