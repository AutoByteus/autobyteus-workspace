import type { ApplicationCatalogSnapshot } from "../../application-bundles/domain/application-catalog-snapshot.js";
import {
  ApplicationStorageNotMigratedError,
  isApplicationStorageReady,
} from "../../application-storage/application-storage-capability.js";
import type {
  ApplicationPlatformLifecycleDependencies,
  ApplicationPlatformLifecycleState,
} from "./application-platform-lifecycle-contracts.js";
export type { ApplicationPlatformLifecycleState } from "./application-platform-lifecycle-contracts.js";

export class ApplicationPlatformLifecycle {
  private state: ApplicationPlatformLifecycleState = "constructed";
  private failure: Error | null = null;
  private preparePromise: Promise<void> | null = null;
  private recoveryPromise: Promise<void> | null = null;
  private stopPromise: Promise<void> | null = null;
  private catalogSnapshot: ApplicationCatalogSnapshot | null = null;
  private readyApplicationIds = new Set<string>();

  constructor(private readonly dependencies: ApplicationPlatformLifecycleDependencies) {}

  getState(): ApplicationPlatformLifecycleState {
    return this.state;
  }

  readiness(): { state: "ready" } | { state: "starting" } | { state: "unavailable"; reason: string } {
    switch (this.state) {
      case "ready": return { state: "ready" };
      case "held":
      case "failed":
        return { state: "unavailable", reason: this.failure?.message ?? "The application platform failed to start." };
      case "stopping":
      case "stopped":
        return { state: "unavailable", reason: "AutoByteus is stopping. Start it again." };
      default: return { state: "starting" };
    }
  }

  getFailure(): Error | null {
    return this.failure;
  }

  prepareBeforeListen(): Promise<void> {
    if (this.preparePromise) {
      return this.preparePromise;
    }
    if (this.state !== "constructed") {
      return Promise.reject(new Error(`Cannot prepare application lifecycle from '${this.state}'.`));
    }
    this.preparePromise = this.runPreparation();
    return this.preparePromise;
  }

  private async runPreparation(): Promise<void> {
    this.state = "preparing_runtime";
    try {
      await this.dependencies.preparation.prepareWorkspaceRuntime();
      await this.dependencies.preparation.prepareAgentCustomizations();
      await this.dependencies.preparation.toolReadiness.registerRequiredGroups();
      this.dependencies.executionReadiness.assertReady();
      if (!isApplicationStorageReady()) {
        // Applications are held until the folder migration is terminal; everything outside Applications still starts.
        await this.dependencies.preparation.bootstrapBuiltInAgents();
        this.failure = new ApplicationStorageNotMigratedError();
        this.state = "held";
        return;
      }
      const snapshot = await this.dependencies.bundleService.getCatalogSnapshot();
      this.assertSelectedCatalogIsValid(snapshot);
      this.dependencies.applicationAgentToolCatalog
        .initializeFromBundleSnapshot(snapshot);
      this.catalogSnapshot = snapshot;
      this.state = "catalog_ready";
      for (const application of snapshot.applications) {
        if (this.isSelected(application.id)) {
          await this.dependencies.storageLifecycleService
            .ensureWorkingDirectoriesPrepared(application.id);
        }
      }
      await this.dependencies.preparation.bootstrapBuiltInAgents();
      await this.dependencies.preparation.definitionRuntimeReadiness.prepare();
      this.readyApplicationIds = new Set(
        snapshot.applications
          .map((application) => application.id)
          .filter((applicationId) =>
            this.isSelected(applicationId)
            && this.dependencies.preparation.definitionRuntimeReadiness
              .isApplicationReady(applicationId)),
      );
      this.state = "waiting_for_listener";
    } catch (error) {
      this.fail(error);
      throw this.failure;
    }
  }

  recoverAfterListen(): Promise<void> {
    if (this.recoveryPromise) {
      return this.recoveryPromise;
    }
    if (this.state === "held") {
      return Promise.resolve();
    }
    if (this.state !== "waiting_for_listener" || !this.catalogSnapshot) {
      return Promise.reject(new Error(`Cannot recover application lifecycle from '${this.state}'.`));
    }
    this.recoveryPromise = this.runRecovery(this.catalogSnapshot);
    return this.recoveryPromise;
  }

  private async runRecovery(snapshot: ApplicationCatalogSnapshot): Promise<void> {
    this.state = "recovering";
    try {
      await this.dependencies.startupGate.runStartupRecovery(async () => {
        const applicationIdsWithPlatformState = (
          await this.dependencies.platformStateStore.listApplicationIdsWithPlatformState()
        ).filter((applicationId) => this.isSelected(applicationId));
        const recoveryOutcomes = await this.dependencies.recoveryService.resumeBindings(
          {
            ...snapshot,
            applications: snapshot.applications.filter((application) =>
              this.isSelected(application.id)
              && this.dependencies.preparation.definitionRuntimeReadiness
                .isApplicationReady(application.id)),
            diagnostics: snapshot.diagnostics.filter((diagnostic) =>
              this.isSelected(diagnostic.applicationId)),
          },
          applicationIdsWithPlatformState,
        );
        this.dependencies.availabilityService.reconcileCatalogSnapshotWithPlatformState(
          snapshot,
          {
            applicationIdsWithPlatformState,
            recoveryOutcomesByApplicationId: new Map(
              recoveryOutcomes.map((outcome) => [outcome.applicationId, outcome]),
            ),
          },
        );
        for (const application of snapshot.applications) {
          if (!this.isSelected(application.id)) continue;
          const setupRequired = this.dependencies.preparation.definitionRuntimeReadiness
            .getSetupRequiredDetail(application.id);
          if (setupRequired) {
            this.dependencies.availabilityService.quarantineApplication(application.id, setupRequired);
          }
        }
        for (const applicationId of this.readyApplicationIds) {
          await this.dependencies.eventDispatchService
            .resumePendingEventsForApplication(applicationId);
          await this.dependencies.runControl.returnToolLaneToService(applicationId);
        }
      });
      this.state = "ready";
    } catch (error) {
      this.fail(error);
      throw this.failure;
    }
  }

  async awaitReady(): Promise<void> {
    if (this.state === "ready") {
      return;
    }
    if (this.state === "failed") {
      throw this.failure ?? new Error("Application platform lifecycle failed.");
    }
    if (this.state === "held") {
      throw new ApplicationStorageNotMigratedError();
    }
    if (this.recoveryPromise) {
      await this.recoveryPromise;
      return;
    }
    throw new Error(`Application platform lifecycle is not recovering (state '${this.state}').`);
  }

  stop(): Promise<void> {
    this.stopPromise ??= this.runStop();
    return this.stopPromise;
  }

  private async runStop(): Promise<void> {
    if (this.state === "stopped") {
      return;
    }
    this.state = "stopping";
    const errors: unknown[] = [];
    const runStep = async (step: () => void | Promise<void>): Promise<void> => {
      try {
        await step();
      } catch (error) {
        errors.push(error);
      }
    };

    await runStep(() => this.dependencies.executionLifecycle.quiesce());
    await runStep(() => this.dependencies.applicationAgentToolCallLifecycle.quiesceAndDrainAll());
    await runStep(() => this.dependencies.eventDispatchService.stop());
    await runStep(() => this.dependencies.agentCommunicationService.closeAll());
    await runStep(() => this.dependencies.backendGateway.dispose());
    await runStep(() => this.dependencies.backendWebSocketSessionService.dispose());
    await runStep(() => this.dependencies.notificationHub.closeAll());
    await runStep(() => this.dependencies.artifactDeliveryService.stopAccepting());
    await runStep(() => this.dependencies.artifactDeliveryService.awaitDrained());
    await runStep(() => this.dependencies.runObserverService.dispose());
    await runStep(() => this.dependencies.engineLauncher.stopAll());
    await runStep(() => this.dependencies.executionLifecycle.close());
    await runStep(() => this.dependencies.applicationAgentToolCallLifecycle.closeAll());
    await runStep(() => this.dependencies.applicationAgentToolCapability.close());
    await runStep(() => this.dependencies.streamingService.stopAll());
    this.state = "stopped";
    if (errors.length > 0) {
      throw new AggregateError(errors, "Application platform lifecycle cleanup failed.");
    }
  }

  private isSelected(applicationId: string): boolean {
    return !this.dependencies.selectedApplicationIds
      || this.dependencies.selectedApplicationIds.has(applicationId);
  }

  private assertSelectedCatalogIsValid(snapshot: ApplicationCatalogSnapshot): void {
    if (!this.dependencies.selectedApplicationIds) {
      return;
    }
    for (const applicationId of this.dependencies.selectedApplicationIds) {
      const diagnostic = snapshot.diagnostics.find((entry) => entry.applicationId === applicationId);
      if (diagnostic) {
        throw new Error(diagnostic.message);
      }
      if (!snapshot.applications.some((application) => application.id === applicationId)) {
        throw new Error(`Selected application '${applicationId}' is absent from the catalog.`);
      }
    }
  }

  private fail(error: unknown): void {
    this.failure = error instanceof Error ? error : new Error(String(error));
    this.state = "failed";
  }
}
