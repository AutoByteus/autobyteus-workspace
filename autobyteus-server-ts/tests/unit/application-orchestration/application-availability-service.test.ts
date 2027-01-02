import { describe, expect, it, vi } from "vitest";
import type { ApplicationCatalogSnapshot } from "../../../src/application-bundles/domain/application-catalog-snapshot.js";
import { ApplicationAvailabilityService } from "../../../src/application-orchestration/services/application-availability-service.js";
import { ApplicationAvailabilityStateRegistry } from "../../../src/application-platform/runtime/application-availability-state-registry.js";

const refreshedAt = new Date("2026-04-20T10:00:00.000Z").toISOString();
const applicationId = "bundle-app__app-1";

const buildSnapshot = (): ApplicationCatalogSnapshot => ({
  refreshedAt,
  applications: [
    {
      id: applicationId,
      projectFolder: null, localApplicationId: "app-1",
      packageId: "built-in:applications",
      name: "App 1",
      description: null,
      iconAssetPath: null,
      bundleResources: [],
      executionResourceSlots: [],
      writable: true,
      applicationRootPath: "/tmp/app-1",
      packageRootPath: "/tmp",
      localAgentIds: [],
      localTeamIds: [],
    agentTools: [],
      entryHtmlRelativePath: "ui/index.html",
      iconRelativePath: null,
      backend: {
        manifestPath: "/tmp/app-1/backend/bundle.json",
        manifestRelativePath: "backend/bundle.json",
        entryModulePath: "/tmp/app-1/backend/dist/entry.mjs",
        entryModuleRelativePath: "backend/dist/entry.mjs",
        moduleFormat: "esm",
        distribution: "self-contained",
        targetRuntime: { engine: "node", semver: ">=22 <23" },
        sdkCompatibility: {
          backendDefinitionContractVersion: "7",
          frontendSdkContractVersion: "4",
        },
        supportedExposures: {
          queries: true,
          commands: true,
          routes: true,
          graphql: true,
          notifications: true,
          eventHandlers: true,
          webSockets: false,
        },
        migrationsDirPath: null,
        migrationsDirRelativePath: null,
        assetsDirPath: null,
        assetsDirRelativePath: null,
      },
    },
  ],
  diagnostics: [
    {
      applicationId: "bundle-app__broken-app",
      projectFolder: null, localApplicationId: "broken-app",
      packageId: "built-in:applications",
      packageRootPath: "/tmp",
      applicationRootPath: "/tmp/broken-app",
      message: "manifest invalid",
      refusal: "INVALID",
      name: null,
      translations: null,
      discoveredAt: refreshedAt,
    },
  ],
});

const createAvailabilityService = (
  applicationBundleService: {
    getApplicationById?: (applicationId: string) => Promise<unknown>;
    getDiagnosticByApplicationId?: (applicationId: string) => Promise<unknown>;
  } = {},
) => new ApplicationAvailabilityService({
  applicationBundleService: applicationBundleService as never,
  stateRegistry: new ApplicationAvailabilityStateRegistry(),
});

describe("ApplicationAvailabilityService", () => {
  it("tracks active and quarantined applications from the catalog snapshot", async () => {
    const service = createAvailabilityService({
      getApplicationById: vi.fn(async () => null),
      getDiagnosticByApplicationId: vi.fn(async () => null),
    });

    service.synchronizeWithCatalogSnapshot(buildSnapshot());

    await expect(service.getAvailability(applicationId)).resolves.toMatchObject({
      state: "ACTIVE",
      detail: null,
    });
    await expect(service.getAvailability("bundle-app__broken-app")).resolves.toMatchObject({
      state: "QUARANTINED",
      detail: "manifest invalid",
    });
  });

  it("keeps a catalog-active app active when startup recovery reports NO_PERSISTED_STATE", async () => {
    const service = createAvailabilityService();
    service.synchronizeWithCatalogSnapshot(buildSnapshot());

    const availability = service.applyStartupRecoveryOutcome(applicationId, "CATALOG_ACTIVE", {
      applicationId,
      status: "NO_PERSISTED_STATE",
      detail: null,
    });

    expect(availability).toMatchObject({
      state: "ACTIVE",
      detail: null,
    });
  });

  it("reconciles persisted-known applications back into quarantined ownership during live catalog refresh", async () => {
    const service = createAvailabilityService();

    service.reconcileCatalogSnapshotWithPlatformState({
      refreshedAt,
      applications: [],
      diagnostics: [],
    }, {
      applicationIdsWithPlatformState: ["bundle-app__persisted-only"],
    });

    await expect(service.getAvailability("bundle-app__persisted-only")).resolves.toMatchObject({
      state: "QUARANTINED",
    });
  });

  it("keeps persisted-only apps quarantined after a recovered startup reconciliation", async () => {
    const service = createAvailabilityService();

    const availability = service.applyStartupRecoveryOutcome("bundle-app__persisted-only", "PERSISTED_ONLY", {
      applicationId: "bundle-app__persisted-only",
      status: "RECOVERED",
      detail: null,
    });

    expect(availability).toMatchObject({
      state: "QUARANTINED",
    });
    expect(availability.detail).toContain("Persisted platform state still exists");
  });

});
