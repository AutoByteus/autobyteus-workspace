import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildCanonicalApplicationId } from "../../../src/application-bundles/utils/application-bundle-identity.js";
import { ApplicationAvailabilityService } from "../../../src/application-orchestration/services/application-availability-service.js";
import { ApplicationAvailabilityStateRegistry } from "../../../src/application-platform/runtime/application-availability-state-registry.js";
import { ApplicationCatalogReconciliationService } from "../../../src/application-platform/runtime/application-catalog-reconciliation-service.js";
import { createTestApplicationStorage, type TestApplicationStorage } from "../../helpers/application-storage-composition.js";

const NEVER_OPENED = buildCanonicalApplicationId("local:/packages/never-opened", "never-opened");
const OPENED = buildCanonicalApplicationId("local:/packages/opened", "opened");

/**
 * SR-011 (API/E2E AF-002): live catalog reconciliation right after a package is removed. Install gives every app a
 * folder record (record A) before it has any platform state, and removal keeps that record. Only an app with persisted
 * platform state (`db/platform.sqlite`) stays known, quarantined, after its removal; a never-opened app leaves nothing.
 */
describe("live reconciliation after removing a never-opened application (autobyteus-732, SR-011)", () => {
  let tempRoot: string;
  let storage: TestApplicationStorage;
  let installed: Set<string>;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "application-removed-never-opened-"));
    installed = new Set([NEVER_OPENED, OPENED]);
    storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: {
        getApplicationById: async (applicationId: string) => (installed.has(applicationId)
          ? { id: applicationId, localApplicationId: applicationId === OPENED ? "opened" : "never-opened" }
          : null),
      } as never,
    });
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it("shows no quarantined app for a removed app that was never opened, and keeps an opened one quarantined", async () => {
    // Install: both apps get their folder record and working folders. Only OPENED was opened (platform state).
    await storage.storageLifecycleService.ensureWorkingDirectoriesPrepared(NEVER_OPENED);
    await storage.storageLifecycleService.ensureWorkingDirectoriesPrepared(OPENED);
    await storage.platformStateStore.withDatabase(OPENED, () => undefined);
    expect(storage.storageLifecycleService.listApplicationIds().sort()).toEqual([NEVER_OPENED, OPENED].sort());

    // Remove both packages; the folder records stay.
    installed = new Set();
    const availability = new ApplicationAvailabilityService({
      applicationBundleService: {
        getApplicationById: async () => null,
        getDiagnosticByApplicationId: async () => null,
      } as never,
      stateRegistry: new ApplicationAvailabilityStateRegistry(),
    });
    const reconciliation = new ApplicationCatalogReconciliationService({
      platformStateStore: storage.platformStateStore,
      availabilityService: availability,
    });

    await reconciliation.reconcile({ refreshedAt: new Date().toISOString(), applications: [], diagnostics: [] });

    await expect(availability.getAvailability(NEVER_OPENED)).resolves.toBeNull();
    await expect(availability.requireApplicationActive(NEVER_OPENED)).resolves.toBeUndefined();
    await expect(availability.getAvailability(OPENED)).resolves.toMatchObject({ state: "QUARANTINED" });
    expect(storage.folderStore.find(NEVER_OPENED)).toBe("never-opened");
  });
});
