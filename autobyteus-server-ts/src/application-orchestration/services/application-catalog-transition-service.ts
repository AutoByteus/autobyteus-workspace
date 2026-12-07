import type {
  ApplicationBundleCatalogCandidate,
  ApplicationBundleService,
} from "../../application-bundles/services/application-bundle-service.js";
import type {
  ApplicationCatalogDiagnostic,
  ApplicationCatalogSnapshot,
} from "../../application-bundles/domain/application-catalog-snapshot.js";
import type { ApplicationAgentToolCatalog } from "../../application-agent-tools/services/application-agent-tool-catalog.js";
import type { ApplicationConfigurationService } from "../../application-platform/configuration/application-configuration-service.js";
import type { ApplicationCatalogReconciliationService } from "../../application-platform/runtime/application-catalog-reconciliation-service.js";
import type { ApplicationDefinitionRuntimeReadiness } from "../../application-platform/runtime/application-definition-runtime-readiness.js";
import type { ApplicationStorageLifecycleService } from "../../application-storage/services/application-storage-lifecycle-service.js";
import {
  buildApplicationCatalogTransitionPlan,
  type ApplicationCatalogTransitionPlan,
} from "../domain/application-catalog-transition-plan.js";
import type {
  ApplicationAvailabilityRecord,
  ApplicationAvailabilityService,
} from "./application-availability-service.js";
import {
  ApplicationReentryPreparationError,
  type ApplicationReentryParticipantToken,
  type ApplicationReentryService,
} from "./application-reentry-service.js";

export type ApplicationPackageCatalogMutation<T> = Readonly<{
  kind: "import" | "update" | "reload" | "remove";
  packageId: string;
  applyBeforeStage: () => Promise<T>;
  /** After the commit; `goneApplicationIds` are the package's applications the committed catalog no longer has. */
  finalizeAfterCommit?: (value: T, committed: Readonly<{ goneApplicationIds: readonly string[] }>) => Promise<void>;
  rollbackSource: (value: T | undefined, cause: unknown) => Promise<void>;
}>;

/** The applications a live catalog lists as invalid (an invalid-manifest diagnostic), for one package or application. */
const invalidApplicationIdsOf = (
  snapshot: Pick<ApplicationCatalogSnapshot, "diagnostics">,
  selects: (diagnostic: ApplicationCatalogDiagnostic) => boolean,
): readonly string[] => snapshot.diagnostics.filter(selects).map((diagnostic) => diagnostic.applicationId);

export class ApplicationCatalogTransitionService {
  private transitionTail: Promise<void> = Promise.resolve();

  constructor(private readonly dependencies: Readonly<{
    bundleService: ApplicationBundleService;
    applicationAgentToolCatalog: ApplicationAgentToolCatalog;
    reentryService: ApplicationReentryService;
    catalogReconciliation: ApplicationCatalogReconciliationService;
    definitionReadiness: ApplicationDefinitionRuntimeReadiness;
    availabilityService: ApplicationAvailabilityService;
    storageLifecycleService: Pick<
      ApplicationStorageLifecycleService,
      "ensureWorkingDirectoriesPrepared"
    >;
    /** Gone applications lose their configuration secrets after a committed transition (autobyteus-37, autobyteus-39). */
    configuration: Pick<ApplicationConfigurationService, "removeSecretsOfGoneApplications">;
  }>) {}

  runPackageTransition<T>(mutation: ApplicationPackageCatalogMutation<T>): Promise<T> {
    return this.runExclusive(() => this.runPackageTransitionExclusive(mutation));
  }

  reloadAndReenter(applicationId: string): Promise<ApplicationAvailabilityRecord> {
    return this.runExclusive(async () => {
      const normalizedApplicationId = applicationId.trim();
      if (!normalizedApplicationId) throw new Error("applicationId is required.");
      const oldInvalidApplicationIds = invalidApplicationIdsOf(
        await this.dependencies.bundleService.getCatalogSnapshot(),
        (diagnostic) => diagnostic.applicationId === normalizedApplicationId,
      );
      let token: ApplicationReentryParticipantToken;
      try {
        token = await this.dependencies.reentryService
          .prepareParticipants([normalizedApplicationId]);
      } catch (error) {
        if (error instanceof ApplicationReentryPreparationError) {
          await this.dependencies.reentryService
            .quarantineParticipants(error.token, error);
        }
        return this.requireAvailability(normalizedApplicationId);
      }

      try {
        const candidate = await this.dependencies.bundleService
          .stageApplicationCatalog(normalizedApplicationId);
        const plan = await this.commitAndRecover(token, candidate, oldInvalidApplicationIds, {
          recoverPreviouslyInactive: true,
        });
        // Only after a committed reload: an application deleted from its package loses its secrets (never throws).
        await this.dependencies.configuration.removeSecretsOfGoneApplications(plan.goneApplicationIds);
      } catch (error) {
        await this.dependencies.reentryService.quarantineParticipants(token, error);
      }
      return this.requireAvailability(normalizedApplicationId);
    });
  }

  private async runPackageTransitionExclusive<T>(
    mutation: ApplicationPackageCatalogMutation<T>,
  ): Promise<T> {
    const packageId = mutation.packageId.trim();
    if (!packageId) throw new Error("packageId is required.");
    const liveSnapshot = await this.dependencies.bundleService.getCatalogSnapshot();
    const oldApplicationIds = liveSnapshot.applications
      .filter((application) => application.packageId === packageId)
      .map((application) => application.id);
    const oldInvalidApplicationIds = invalidApplicationIdsOf(
      liveSnapshot,
      (diagnostic) => diagnostic.packageId === packageId,
    );
    let token: ApplicationReentryParticipantToken;
    try {
      token = await this.dependencies.reentryService
        .prepareParticipants(oldApplicationIds);
    } catch (error) {
      if (error instanceof ApplicationReentryPreparationError) {
        await this.dependencies.reentryService
          .quarantineParticipants(error.token, error);
      }
      throw error;
    }

    let appliedValue: T | undefined;
    let committedPlan: ApplicationCatalogTransitionPlan;
    try {
      appliedValue = await mutation.applyBeforeStage();
      const candidate = await this.dependencies.bundleService.stagePackageCatalog(packageId);
      committedPlan = await this.commitAndRecover(token, candidate, oldInvalidApplicationIds);
    } catch (cause) {
      try {
        await mutation.rollbackSource(appliedValue, cause);
        const restored = await this.dependencies.bundleService.stagePackageCatalog(packageId);
        // The restoring commit's plan is never used for the clean-up: a rolled-back transition removes nothing.
        await this.commitAndRecover(token, restored, oldInvalidApplicationIds);
      } catch (rollbackError) {
        await this.dependencies.reentryService.quarantineParticipants(token, rollbackError);
        throw new AggregateError(
          [cause, rollbackError],
          `Application package '${packageId}' transition and rollback failed.`,
        );
      }
      throw cause;
    }
    // Every kind: after the commit and its readiness have succeeded, gone applications lose their secrets (an invalid
    // application is not gone). A failure above rolls back and removes nothing. It never throws, so it runs before the
    // finalizer, which may.
    await this.dependencies.configuration.removeSecretsOfGoneApplications(committedPlan.goneApplicationIds);
    await mutation.finalizeAfterCommit?.(appliedValue as T, { goneApplicationIds: committedPlan.goneApplicationIds });
    return appliedValue as T;
  }

  private async commitAndRecover(
    token: ApplicationReentryParticipantToken,
    candidate: ApplicationBundleCatalogCandidate,
    oldInvalidApplicationIds: readonly string[],
    recoveryOptions: Readonly<{ recoverPreviouslyInactive?: boolean }> = {},
  ): Promise<ApplicationCatalogTransitionPlan> {
    const transitionPlan = buildApplicationCatalogTransitionPlan({
      oldApplicationIds: token.participants.map((participant) => participant.applicationId),
      oldInvalidApplicationIds,
      candidate,
    });
    const bundlePlan = this.dependencies.bundleService.prepareCatalogSlice(candidate);
    const toolDelta = this.dependencies.applicationAgentToolCatalog.prepareDelta({
      applications: candidate.applications,
      removeApplicationIds: transitionPlan.removedApplicationIds,
    });

    // Both commits apply already-validated in-memory assignments and must not yield.
    this.dependencies.bundleService.commitPreparedCatalogSlice(bundlePlan);
    this.dependencies.applicationAgentToolCatalog.commitPreparedDelta(toolDelta);

    // As at startup: readiness runs each application's runtime in its runtime folder.
    for (const applicationId of transitionPlan.currentApplicationIds) {
      await this.dependencies.storageLifecycleService
        .ensureWorkingDirectoriesPrepared(applicationId);
    }
    const snapshot = await this.dependencies.bundleService.getCatalogSnapshot();
    await this.dependencies.catalogReconciliation.reconcile(snapshot);
    let readinessFailure: unknown = null;
    try {
      await this.dependencies.definitionReadiness.prepare();
    } catch (error) {
      readinessFailure = error;
    }
    // Each not-ready application's reason, as readiness states it; reentry quarantines with it.
    const setupRequiredDetails = new Map<string, string>();
    for (const applicationId of transitionPlan.currentApplicationIds) {
      const detail = this.dependencies.definitionReadiness.getSetupRequiredDetail(applicationId);
      if (detail) setupRequiredDetails.set(applicationId, detail);
    }
    await this.dependencies.reentryService.recoverParticipants(
      token,
      transitionPlan.currentApplicationIds,
      setupRequiredDetails,
      recoveryOptions,
    );
    if (readinessFailure) throw readinessFailure;
    return transitionPlan;
  }

  private async requireAvailability(
    applicationId: string,
  ): Promise<ApplicationAvailabilityRecord> {
    const availability = await this.dependencies.availabilityService
      .getAvailability(applicationId);
    if (!availability) {
      throw new Error(`Application '${applicationId}' is absent from availability state.`);
    }
    return availability;
  }

  private runExclusive<TResult>(work: () => Promise<TResult>): Promise<TResult> {
    const previous = this.transitionTail;
    let release!: () => void;
    this.transitionTail = new Promise<void>((resolve) => { release = resolve; });
    return previous
      .catch(() => undefined)
      .then(work)
      .finally(release);
  }
}
