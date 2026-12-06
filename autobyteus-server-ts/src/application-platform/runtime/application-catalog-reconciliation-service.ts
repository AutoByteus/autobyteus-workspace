import type { ApplicationCatalogSnapshot } from "../../application-bundles/domain/application-catalog-snapshot.js";
import type { ApplicationAvailabilityService } from "../../application-orchestration/services/application-availability-service.js";
import type { ApplicationPlatformStateStore } from "../../application-storage/stores/application-platform-state-store.js";

export class ApplicationCatalogReconciliationService {
  constructor(private readonly dependencies: {
    platformStateStore: Pick<ApplicationPlatformStateStore, "listApplicationIdsWithPlatformState">;
    availabilityService: Pick<
      ApplicationAvailabilityService,
      "reconcileCatalogSnapshotWithPlatformState"
    >;
  }) {}

  async reconcile(snapshot: ApplicationCatalogSnapshot): Promise<void> {
    const applicationIdsWithPlatformState = await this.dependencies
      .platformStateStore.listApplicationIdsWithPlatformState();
    this.dependencies.availabilityService
      .reconcileCatalogSnapshotWithPlatformState(snapshot, {
        applicationIdsWithPlatformState,
      });
  }
}
