import { applicationFailureText } from "./application-run-errors.js";
import type { ApplicationEngineLauncher } from "../../application-engine/services/application-engine-launcher.js";
import type { ApplicationAgentToolCallLifecycle } from "../../application-agent-tools/services/application-agent-tool-call-lifecycle.js";
import type {
  ApplicationAvailabilityRecord,
  ApplicationAvailabilityService,
} from "./application-availability-service.js";
import type { ApplicationExecutionEventDispatchService } from "./application-execution-event-dispatch-service.js";
import type { ApplicationOrchestrationRecoveryService } from "./application-orchestration-recovery-service.js";
import type { ApplicationRunBindingContinuationService } from "./application-run-binding-continuation-service.js";
import type { ApplicationRunControlService } from "./application-run-control-service.js";

type ParticipantRecord = Readonly<{
  applicationId: string;
  priorAvailability: ApplicationAvailabilityRecord | null;
}>;

export type ApplicationReentryParticipantToken = Readonly<{
  owner: ApplicationReentryService;
  participants: readonly ParticipantRecord[];
}>;

export class ApplicationReentryPreparationError extends AggregateError {
  constructor(
    readonly token: ApplicationReentryParticipantToken,
    errors: readonly unknown[],
  ) {
    super(errors, "Application catalog transition participant preparation failed.");
    this.name = "ApplicationReentryPreparationError";
  }
}

export class ApplicationReentryService {
  constructor(private readonly dependencies: {
    availabilityService: ApplicationAvailabilityService;
    recoveryService: Pick<ApplicationOrchestrationRecoveryService, "resumeApplication">;
    /** Takes a returned application's open conversations up again on the version in place (autobyteus-87), then applies the
     * switches that wait for its conversations (autobyteus-98). */
    continuationService: Pick<ApplicationRunBindingContinuationService, "takeUpOpenConversationsAgain" | "applyAllWaitingSwitches">;
    eventDispatchService: Pick<
      ApplicationExecutionEventDispatchService,
      "resumePendingEventsForApplication" | "suspendApplication"
    >;
    // Reentry only stops workers; a returned application's worker starts on demand once it is ACTIVE.
    engineLauncher: Pick<ApplicationEngineLauncher, "stop">;
    applicationAgentToolCallLifecycle: ApplicationAgentToolCallLifecycle;
    /** Returns a participant's tool lane to service: open, or closed as stopped for an app the user stopped. */
    runControl: Pick<ApplicationRunControlService, "returnToolLaneToService">;
  }) {}

  async prepareParticipants(
    applicationIds: Iterable<string>,
  ): Promise<ApplicationReentryParticipantToken> {
    const participants: ParticipantRecord[] = [];
    const errors: unknown[] = [];
    for (const applicationId of [...new Set(applicationIds)].sort()) {
      let priorAvailability: ApplicationAvailabilityRecord | null = null;
      try {
        priorAvailability = await this.dependencies.availabilityService
          .getAvailability(applicationId);
      } catch (error) {
        errors.push(error);
      }
      participants.push(Object.freeze({ applicationId, priorAvailability }));
      try {
        this.dependencies.availabilityService.beginReentry(applicationId);
        this.dependencies.eventDispatchService.suspendApplication(applicationId);
        await this.dependencies.applicationAgentToolCallLifecycle
          .quiesceAndDrain(applicationId);
        await this.dependencies.engineLauncher.stop(applicationId);
      } catch (error) {
        errors.push(error);
      }
    }
    const token = Object.freeze({
      owner: this,
      participants: Object.freeze(participants),
    });
    if (errors.length > 0) throw new ApplicationReentryPreparationError(token, errors);
    return token;
  }

  /**
   * Returns each participant to service, as startup does: bindings recovered, its open conversations at rest taken up again
   * on the version in place (autobyteus-87), ACTIVE with the worker stopped, pending
   * events dispatched, tools open (closed as stopped, events held, for an app the user stopped). The worker starts on demand (ensure-ready, a tool call, a pending event), when its
   * own host calls are admitted. A current application with a setup-required detail is quarantined with it.
   */
  async recoverParticipants(
    token: ApplicationReentryParticipantToken,
    currentApplicationIds: Iterable<string>,
    setupRequiredDetails: ReadonlyMap<string, string>,
    options: Readonly<{ recoverPreviouslyInactive?: boolean }> = {},
  ): Promise<ReadonlyMap<string, ApplicationAvailabilityRecord>> {
    this.assertToken(token);
    const current = new Set(currentApplicationIds);
    const participantByApplicationId = new Map(
      token.participants.map((participant) => [participant.applicationId, participant]),
    );
    const results = new Map<string, ApplicationAvailabilityRecord>();

    for (const participant of token.participants) {
      if (current.has(participant.applicationId)) continue;
      this.dependencies.applicationAgentToolCallLifecycle.close(participant.applicationId);
      results.set(
        participant.applicationId,
        this.dependencies.availabilityService.quarantineApplication(
          participant.applicationId,
          participant.priorAvailability?.state === "QUARANTINED"
            && participant.priorAvailability.detail
            ? participant.priorAvailability.detail
            : "Application is no longer present in the current catalog.",
        ),
      );
    }

    for (const applicationId of [...current].sort()) {
      const participant = participantByApplicationId.get(applicationId);
      const setupRequired = setupRequiredDetails.get(applicationId);
      if (setupRequired) {
        this.dependencies.applicationAgentToolCallLifecycle.close(applicationId);
        results.set(
          applicationId,
          this.dependencies.availabilityService.quarantineApplication(applicationId, setupRequired),
        );
        continue;
      }
      if (!participant) {
        try {
          const record = this.dependencies.availabilityService
            .activateApplication(applicationId);
          await this.dependencies.runControl.returnToolLaneToService(applicationId);
          results.set(applicationId, record);
        } catch (error) {
          this.dependencies.applicationAgentToolCallLifecycle.close(applicationId);
          results.set(
            applicationId,
            this.dependencies.availabilityService.quarantineApplication(
              applicationId,
              applicationFailureText(error),
            ),
          );
        }
        continue;
      }
      if (
        participant.priorAvailability?.state !== "ACTIVE"
        && !options.recoverPreviouslyInactive
      ) {
        this.dependencies.applicationAgentToolCallLifecycle.close(applicationId);
        results.set(
          applicationId,
          this.dependencies.availabilityService.quarantineApplication(
            applicationId,
            participant.priorAvailability?.detail
              ?? "Application was not active before the catalog transition.",
          ),
        );
        continue;
      }
      try {
        await this.dependencies.recoveryService.resumeApplication(applicationId);
        await this.dependencies.continuationService.takeUpOpenConversationsAgain(applicationId);
        // Only now, so no switch starts a run between that operation's two passes; not waited for: it starts a runtime.
        void this.dependencies.continuationService.applyAllWaitingSwitches(applicationId);
        const record = this.dependencies.availabilityService
          .activateApplication(applicationId);
        // Dispatch needs ACTIVE; it starts the worker for a pending event.
        await this.dependencies.eventDispatchService
          .resumePendingEventsForApplication(applicationId);
        await this.dependencies.runControl.returnToolLaneToService(applicationId);
        results.set(applicationId, record);
      } catch (error) {
        let detail = applicationFailureText(error);
        try {
          await this.dependencies.engineLauncher.stop(applicationId);
        } catch (stopError) {
          detail += `; worker stop failed: ${applicationFailureText(stopError)}`;
        }
        this.dependencies.applicationAgentToolCallLifecycle.close(applicationId);
        results.set(
          applicationId,
          this.dependencies.availabilityService.quarantineApplication(
            applicationId,
            detail,
          ),
        );
      }
    }
    return results;
  }

  async quarantineParticipants(
    token: ApplicationReentryParticipantToken,
    error: unknown,
  ): Promise<void> {
    this.assertToken(token);
    const failureDetail = applicationFailureText(error);
    for (const participant of token.participants) {
      let detail = failureDetail;
      this.dependencies.eventDispatchService.suspendApplication(participant.applicationId);
      try {
        await this.dependencies.applicationAgentToolCallLifecycle
          .quiesceAndDrain(participant.applicationId);
      } catch (drainError) {
        detail += `; application tool drain failed: ${applicationFailureText(drainError)}`;
      }
      try {
        await this.dependencies.engineLauncher.stop(participant.applicationId);
      } catch (stopError) {
        detail += `; worker stop failed: ${applicationFailureText(stopError)}`;
      }
      this.dependencies.availabilityService.quarantineApplication(
        participant.applicationId,
        detail,
      );
    }
  }

  private assertToken(token: ApplicationReentryParticipantToken): void {
    if (token.owner !== this) {
      throw new Error("Application reentry participant token belongs to another service.");
    }
  }
}
