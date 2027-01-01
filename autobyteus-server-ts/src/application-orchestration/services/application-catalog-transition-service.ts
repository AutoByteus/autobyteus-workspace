import type {
  ApplicationBundleCatalogCandidate,
  ApplicationBundleService,
} from "../../application-bundles/services/application-bundle-service.js";
import type {
  ApplicationCatalogDiagnostic,
  ApplicationCatalogSnapshot,
} from "../../application-bundles/domain/application-catalog-snapshot.js";
import { parseCanonicalApplicationId } from "../../application-bundles/utils/application-bundle-identity.js";
import type { ApplicationAgentToolCatalog } from "../../application-agent-tools/services/application-agent-tool-catalog.js";
import type { ApplicationConfigurationService } from "../../application-platform/configuration/application-configuration-service.js";
import type { ApplicationCatalogReconciliationService } from "../../application-platform/runtime/application-catalog-reconciliation-service.js";
import type { ApplicationDefinitionRuntimeReadiness } from "../../application-platform/runtime/application-definition-runtime-readiness.js";
import type { ApplicationStorageLifecycleService } from "../../application-storage/services/application-storage-lifecycle-service.js";
import type { ApplicationComputerRemoval } from "../domain/application-computer-removal.js";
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
import type { ApplicationLinkTrustService } from "./application-link-trust-service.js";
import type { ApplicationRunControlService } from "./application-run-control-service.js";

const logger = {
  warn: (...args: unknown[]) => console.warn(...args),
};

type ApplicationPackageCatalogMutation<T> = Readonly<{
  kind: "import" | "update" | "reload" | "remove";
  packageId: string;
  recoverPreviouslyInactive?: boolean;
  applyBeforeStage: () => Promise<T>;
  finalizeAfterCommit?: (value: T) => Promise<void>;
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
    /** Stops a running application and its agents before it is replaced (autobyteus-87). */
    runControl: Pick<ApplicationRunControlService, "stopBeforeReplacement">;
    catalogReconciliation: ApplicationCatalogReconciliationService;
    definitionReadiness: ApplicationDefinitionRuntimeReadiness;
    availabilityService: ApplicationAvailabilityService;
    storageLifecycleService: Pick<
      ApplicationStorageLifecycleService,
      "ensureWorkingDirectoriesPrepared" | "listApplicationIds"
    >;
    /** Gone applications lose their configuration secrets after a committed transition (autobyteus-37, autobyteus-39). */
    configuration: Pick<ApplicationConfigurationService, "removeSecretsOfGoneApplications">;
    /** Gone applications lose their link trust (autobyteus-749, REQ-007), next to their secrets. */
    linkTrust: Pick<ApplicationLinkTrustService, "forgetApplications">;
    /** Gone applications' computers are removed, with no event (autobyteus-752, DS-007). */
    computers: Pick<ApplicationComputerRemoval, "removeAll">;
  }>) {}

  /** Invalid applications are missing from the list. Recovery may have replaced their availability detail. */
  packageProblem(packageId: string): Promise<string | null> {
    return this.runExclusive(async () => {
      const snapshot = await this.dependencies.bundleService.getCatalogSnapshot();
      const invalid = snapshot.diagnostics.find((entry) => entry.packageId === packageId);
      if (invalid) return invalid.message;
      for (const application of snapshot.applications) {
        if (application.packageId !== packageId) continue;
        const record = await this.requireAvailability(application.id);
        if (record.state !== "ACTIVE") return record.detail ?? `Application '${application.id}' is ${record.state}.`;
      }
      return null;
    });
  }

  runPackageTransition<T>(mutation: ApplicationPackageCatalogMutation<T>): Promise<T> {
    return this.runExclusive(() => this.runPackageTransitionExclusive(mutation));
  }

  reloadAndReenter(applicationId: string): Promise<ApplicationAvailabilityRecord> {
    return this.runExclusive(async () => {
      const normalizedApplicationId = applicationId.trim();
      if (!normalizedApplicationId) throw new Error("applicationId is required.");
      const liveSnapshot = await this.dependencies.bundleService.getCatalogSnapshot();
      const packageId = liveSnapshot.applications.find((application) => application.id === normalizedApplicationId)?.packageId
        ?? liveSnapshot.diagnostics.find((diagnostic) => diagnostic.applicationId === normalizedApplicationId)?.packageId;
      if (packageId) await this.dependencies.bundleService.requirePackageFolder(packageId);
      const oldUnlistedApplicationIds = invalidApplicationIdsOf(
        liveSnapshot,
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
        const plan = await this.commitAndRecover(token, candidate, oldUnlistedApplicationIds, {
          recoverPreviouslyInactive: true,
        });
        // Only after a committed reload: an application deleted from its package loses its secrets and its link trust
        // (neither throws).
        await this.forgetGoneApplications(plan.goneApplicationIds);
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
    // Before anything is stopped: a reload whose folder is gone changes nothing.
    if (mutation.kind === "reload") await this.dependencies.bundleService.requirePackageFolder(packageId);
    const liveSnapshot = await this.dependencies.bundleService.getCatalogSnapshot();
    const oldApplicationIds = liveSnapshot.applications
      .filter((application) => application.packageId === packageId)
      .map((application) => application.id);
    const oldUnlistedApplicationIds = [
      ...invalidApplicationIdsOf(liveSnapshot, (diagnostic) => diagnostic.packageId === packageId),
      // The catalog lists no application of a package whose folder was gone when the node started.
      ...(mutation.kind === "remove" ? this.storedApplicationIdsOf(packageId) : []),
    ];
    // A replacement first stops each running application of the package. Before the preparation, which quarantines
    // on failure: a stop that fails refuses the change with nothing replaced, and the application is as Stop left it.
    if (mutation.kind === "update" || mutation.kind === "reload") {
      for (const applicationId of oldApplicationIds) await this.dependencies.runControl.stopBeforeReplacement(applicationId);
    }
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
      committedPlan = await this.commitAndRecover(token, candidate, oldUnlistedApplicationIds,
        mutation.recoverPreviouslyInactive ? { recoverPreviouslyInactive: true } : {});
    } catch (cause) {
      try {
        await mutation.rollbackSource(appliedValue, cause);
        const restored = await this.dependencies.bundleService.stagePackageCatalog(packageId);
        // The restoring commit's plan is never used for the clean-up: a rolled-back transition removes nothing.
        await this.commitAndRecover(token, restored, oldUnlistedApplicationIds);
      } catch (rollbackError) {
        await this.dependencies.reentryService.quarantineParticipants(token, rollbackError);
        throw new AggregateError(
          [cause, rollbackError],
          `Application package '${packageId}' transition and rollback failed.`,
        );
      }
      throw cause;
    }
    // Every kind: after the commit and its readiness have succeeded, gone applications lose their secrets and their link
    // trust (an invalid application is not gone). A failure above rolls back and removes nothing. It never throws, so it
    // runs before the finalizer, which may.
    await this.forgetGoneApplications(committedPlan.goneApplicationIds);
    await mutation.finalizeAfterCommit?.(appliedValue as T);
    return appliedValue as T;
  }

  private storedApplicationIdsOf(packageId: string): readonly string[] {
    return this.dependencies.storageLifecycleService.listApplicationIds()
      .filter((applicationId) => parseCanonicalApplicationId(applicationId)?.packageId === packageId);
  }

  /**
   * What a committed catalog no longer lists loses its secrets, its link trust and its computers. Never throws after the
   * commit.
   */
  private async forgetGoneApplications(goneApplicationIds: readonly string[]): Promise<void> {
    await this.dependencies.configuration.removeSecretsOfGoneApplications(goneApplicationIds);
    try {
      this.dependencies.linkTrust.forgetApplications(goneApplicationIds);
    } catch (error) {
      const reason = error instanceof Error ? error.name : "error";
      logger.warn(`Could not forget the link trust of gone applications (${reason}).`);
    }
    for (const applicationId of goneApplicationIds) {
      for (const failure of await this.dependencies.computers.removeAll(applicationId, "application_removed")) {
        logger.warn(`A computer of removed application ${applicationId} was not removed (${failure.computerId ?? "list"}): ${String(failure.error)}`);
      }
    }
  }

  private async commitAndRecover(
    token: ApplicationReentryParticipantToken,
    candidate: ApplicationBundleCatalogCandidate,
    oldUnlistedApplicationIds: readonly string[],
    recoveryOptions: Readonly<{ recoverPreviouslyInactive?: boolean }> = {},
  ): Promise<ApplicationCatalogTransitionPlan> {
    const transitionPlan = buildApplicationCatalogTransitionPlan({
      oldApplicationIds: token.participants.map((participant) => participant.applicationId),
      oldUnlistedApplicationIds,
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
