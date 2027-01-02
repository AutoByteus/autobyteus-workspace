import { describe, expect, it, vi } from "vitest";
import { ApplicationBundleService } from "../../../src/application-bundles/services/application-bundle-service.js";
import type { ApplicationCatalogDiagnostic } from "../../../src/application-bundles/domain/application-catalog-snapshot.js";
import type { ApplicationPackageRegistryEntry } from "../../../src/application-packages/domain/application-package-registry-snapshot.js";
import type { ApplicationPackageRecord } from "../../../src/application-packages/types.js";

/**
 * autobyteus-816, Data Contract B: each refused application joined with the registry entry of its package. The source,
 * its listing id or file name, and removability are the registry entry's; the listing record adds name and version.
 */
const entry = (overrides: Partial<ApplicationPackageRegistryEntry> & Pick<ApplicationPackageRegistryEntry, "packageId" | "sourceKind" | "source">): ApplicationPackageRegistryEntry => ({
  displayName: overrides.packageId,
  packageRootPath: `/node/packages/${overrides.packageId}`,
  applicationCount: 0,
  isPlatformOwned: false,
  isRemovable: true,
  managedInstallPath: null,
  bundledSourceRootPath: null,
  ...overrides,
});

const diagnostic = (packageId: string, localApplicationId: string, overrides: Partial<ApplicationCatalogDiagnostic> = {}): ApplicationCatalogDiagnostic => ({
  applicationId: `${packageId}__${localApplicationId}`,
  projectFolder: null,
  localApplicationId,
  packageId,
  packageRootPath: `/node/packages/${packageId}`,
  applicationRootPath: `/node/packages/${packageId}/applications/${localApplicationId}`,
  message: `Unsupported ui.frontendSdkContractVersion '6'. (${localApplicationId})`,
  refusal: "MADE_FOR_OLDER_AUTOBYTEUS",
  name: null,
  translations: null,
  discoveredAt: "2026-12-13T00:00:00.000Z",
  ...overrides,
});

const listingRecord: ApplicationPackageRecord = {
  packageId: "application-listing:lead-radar",
  rootPath: "/node/packages/application-listing:lead-radar",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  sourceKind: "LISTING",
  listingId: "autobyteus/lead-radar",
  name: "Lead Radar",
  version: "1.1.0",
};

const buildService = (entries: ApplicationPackageRegistryEntry[], diagnostics: ApplicationCatalogDiagnostic[]) => {
  const findPackageRecord = vi.fn(async (packageId: string) => (packageId === listingRecord.packageId ? listingRecord : null));
  const getRegistrySnapshot = vi.fn(async () => ({ packages: entries }));
  const service = new ApplicationBundleService({
    provider: {
      getCatalogSnapshot: async () => ({ applications: [], diagnostics, refreshedAt: "2026-12-13T00:00:00.000Z" }),
      buildApplicationOwnedAgentSources: () => [],
      buildApplicationOwnedTeamSources: () => [],
    },
    packageRegistryService: {
      getRegistrySnapshot,
      findPackageRecord,
    },
  });
  return { service, findPackageRecord, getRegistrySnapshot };
};

describe("ApplicationBundleService.listUnavailableApplications", () => {
  it("does not reread the registry when the cached catalog has no refused apps", async () => {
    const { service, getRegistrySnapshot } = buildService([], []);
    await service.listApplications();
    getRegistrySnapshot.mockClear();
    await expect(service.listUnavailableApplications()).resolves.toEqual([]);
    expect(getRegistrySnapshot).not.toHaveBeenCalled();
  });

  it("joins each refused application with its package's registry entry, sorted by name", async () => {
    const { service, findPackageRecord } = buildService(
      [
        entry({ packageId: "built-in:applications", sourceKind: "BUILT_IN", source: "/app/bundled", isPlatformOwned: true, isRemovable: false }),
        entry({ packageId: listingRecord.packageId, sourceKind: "LISTING", source: "autobyteus/lead-radar", displayName: "Lead Radar" }),
        entry({ packageId: "application-file:proofline", sourceKind: "FILE", source: "proofline-0.2.2.tar.gz" }),
        // A root from AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: no record, LOCAL_PATH in the registry, removable (L-3).
        entry({ packageId: "application-local:%2Fhome%2Fapps", sourceKind: "LOCAL_PATH", source: "/home/apps" }),
      ],
      [
        diagnostic("built-in:applications", "brief-studio", { name: "Brief Studio", refusal: "INVALID", message: "damaged" }),
        diagnostic(listingRecord.packageId, "lead-radar", { name: "Lead Radar (manifest)" }),
        diagnostic("application-file:proofline", "proofline", { name: "Proofline", translations: { "zh-CN": { name: "校样" } } }),
        diagnostic("application-local:%2Fhome%2Fapps", "drafts", { refusal: "NEEDS_NEWER_AUTOBYTEUS" }),
      ],
    );

    await expect(service.listUnavailableApplications()).resolves.toEqual([
      {
        applicationId: "built-in:applications__brief-studio", localApplicationId: "brief-studio", projectFolder: null, packageId: "built-in:applications", name: "Brief Studio",
        installedVersion: null, sourceKind: "BUILT_IN", removable: false, listingId: null, fileName: null, translations: null,
        refusal: "INVALID", detail: "damaged",
      },
      {
        applicationId: "application-local:%2Fhome%2Fapps__drafts", localApplicationId: "drafts", projectFolder: null, packageId: "application-local:%2Fhome%2Fapps", name: "drafts",
        installedVersion: null, sourceKind: "LOCAL_PATH", removable: true, listingId: null, fileName: null, translations: null,
        refusal: "NEEDS_NEWER_AUTOBYTEUS", detail: "Unsupported ui.frontendSdkContractVersion '6'. (drafts)",
      },
      {
        applicationId: `${listingRecord.packageId}__lead-radar`, localApplicationId: "lead-radar", projectFolder: null, packageId: listingRecord.packageId, name: "Lead Radar",
        installedVersion: "1.1.0", sourceKind: "LISTING", removable: true, listingId: "autobyteus/lead-radar", fileName: null, translations: null,
        refusal: "MADE_FOR_OLDER_AUTOBYTEUS", detail: "Unsupported ui.frontendSdkContractVersion '6'. (lead-radar)",
      },
      {
        applicationId: "application-file:proofline__proofline", localApplicationId: "proofline", projectFolder: null, packageId: "application-file:proofline", name: "Proofline",
        installedVersion: null, sourceKind: "FILE", removable: true, listingId: null, fileName: "proofline-0.2.2.tar.gz",
        translations: { "zh-CN": { name: "校样" } }, refusal: "MADE_FOR_OLDER_AUTOBYTEUS", detail: "Unsupported ui.frontendSdkContractVersion '6'. (proofline)",
      },
    ]);
    // Only a listing install reads its record (name and version); the registry entry classifies every other source.
    expect(findPackageRecord.mock.calls).toEqual([[listingRecord.packageId]]);
  });

  it("names an application by its listing record, else its manifest, else its local id", async () => {
    const { service } = buildService(
      [
        entry({ packageId: listingRecord.packageId, sourceKind: "LISTING", source: "autobyteus/lead-radar" }),
        entry({ packageId: "application-file:other", sourceKind: "FILE", source: "other.tar.gz" }),
      ],
      [
        diagnostic(listingRecord.packageId, "lead-radar", { name: "From Manifest" }),
        diagnostic("application-file:other", "with-manifest-name", { name: "Manifest Name" }),
        diagnostic("application-file:other", "no-name", { name: null }),
      ],
    );

    const names = (await service.listUnavailableApplications()).map((application) => application.name);

    expect(names).toEqual(["Lead Radar", "Manifest Name", "no-name"]);
  });

  it("leaves out a refused application whose package left the registry since the catalog was read", async () => {
    const { service } = buildService([], [diagnostic("application-file:gone", "gone")]);

    await expect(service.listUnavailableApplications()).resolves.toEqual([]);
  });
});
