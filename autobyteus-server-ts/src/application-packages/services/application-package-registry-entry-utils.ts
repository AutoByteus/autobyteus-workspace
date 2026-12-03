import path from "node:path";
import { BUILT_IN_APPLICATION_PACKAGE_ID } from "../../application-bundles/providers/file-application-bundle-provider.js";
import type {
  ApplicationPackageRegistryDiagnostic,
  ApplicationPackageRegistryEntry,
} from "../domain/application-package-registry-snapshot.js";
import type {
  ApplicationPackageDebugDetails,
  ApplicationPackageListItem,
  ApplicationPackageRecord,
  FilePackageRecord,
  ListingPackageRecord,
} from "../types.js";
import { buildApplicationPackageSummary, buildLocalApplicationPackageId } from "../utils/application-package-root-summary.js";

export const LOCAL_PATH_SOURCE_KIND = "LOCAL_PATH";
export const LISTING_SOURCE_KIND = "LISTING";
export const FILE_SOURCE_KIND = "FILE";
const PLATFORM_SOURCE_SUMMARY = "Managed by AutoByteus";

const getLocalPackageDisplayName = (rootPath: string): string => {
  const baseName = path.basename(rootPath);
  return baseName || rootPath;
};

export const mapBuiltInPackageEntry = (
  packageRootPath: string,
  bundledSourceRootPath: string,
): ApplicationPackageRegistryEntry => ({
  packageId: BUILT_IN_APPLICATION_PACKAGE_ID,
  displayName: "Platform Applications",
  packageRootPath,
  sourceKind: "BUILT_IN",
  source: bundledSourceRootPath,
  ...buildApplicationPackageSummary(packageRootPath),
  isPlatformOwned: true,
  isRemovable: false,
  managedInstallPath: packageRootPath,
  bundledSourceRootPath,
});

/** A folder on the node used in place; with no record (a configured root nobody registered) its package ID comes from its path. */
export const mapLocalPackageEntry = (
  packageRootPath: string,
  record?: ApplicationPackageRecord | null,
): ApplicationPackageRegistryEntry => ({
  packageId: record?.packageId ?? buildLocalApplicationPackageId(packageRootPath),
  displayName: getLocalPackageDisplayName(packageRootPath),
  packageRootPath,
  sourceKind: LOCAL_PATH_SOURCE_KIND,
  source: packageRootPath,
  ...buildApplicationPackageSummary(packageRootPath),
  isPlatformOwned: false,
  isRemovable: true,
  managedInstallPath: null,
  bundledSourceRootPath: null,
});

/** AutoByteus owns the root of a listing or file package and deletes it when the package is removed. */
export const mapListingPackageEntry = (
  record: ListingPackageRecord,
): ApplicationPackageRegistryEntry => ({
  packageId: record.packageId,
  displayName: record.name,
  packageRootPath: record.rootPath,
  sourceKind: LISTING_SOURCE_KIND,
  source: record.listingId,
  ...buildApplicationPackageSummary(record.rootPath),
  isPlatformOwned: false,
  isRemovable: true,
  managedInstallPath: record.rootPath,
  bundledSourceRootPath: null,
});

export const mapFilePackageEntry = (
  record: FilePackageRecord,
): ApplicationPackageRegistryEntry => ({
  packageId: record.packageId,
  displayName: path.basename(record.rootPath),
  packageRootPath: record.rootPath,
  sourceKind: FILE_SOURCE_KIND,
  source: record.fileName,
  ...buildApplicationPackageSummary(record.rootPath),
  isPlatformOwned: false,
  isRemovable: true,
  managedInstallPath: record.rootPath,
  bundledSourceRootPath: null,
});

/** The entry of a record, whatever its kind; a root with no record is a folder install. */
export const mapPackageRecordEntry = (
  packageRootPath: string,
  record: ApplicationPackageRecord | undefined,
): ApplicationPackageRegistryEntry => {
  switch (record?.sourceKind) {
    case LISTING_SOURCE_KIND:
      return mapListingPackageEntry(record);
    case FILE_SOURCE_KIND:
      return mapFilePackageEntry(record);
    default:
      return mapLocalPackageEntry(packageRootPath, record);
  }
};

const buildSourceSummary = (
  record: ApplicationPackageRegistryEntry,
): string | null => {
  switch (record.sourceKind) {
    case "BUILT_IN":
      return PLATFORM_SOURCE_SUMMARY;
    case "LOCAL_PATH":
      return record.packageRootPath;
    default:
      return null;
  }
};

export const toListItem = (
  record: ApplicationPackageRegistryEntry,
): ApplicationPackageListItem => ({
  packageId: record.packageId,
  displayName: record.displayName,
  sourceKind: record.sourceKind,
  sourceSummary: buildSourceSummary(record),
  fileName: record.sourceKind === FILE_SOURCE_KIND ? record.source : null,
  applicationCount: record.applicationCount,
  isPlatformOwned: record.isPlatformOwned,
  isRemovable: record.isRemovable,
});

export const toDebugDetails = (
  record: ApplicationPackageRegistryEntry,
): ApplicationPackageDebugDetails => ({
  packageId: record.packageId,
  displayName: record.displayName,
  rootPath: record.packageRootPath,
  sourceKind: record.sourceKind,
  source: record.source,
  sourceSummary: buildSourceSummary(record),
  applicationCount: record.applicationCount,
  isPlatformOwned: record.isPlatformOwned,
  isRemovable: record.isRemovable,
  managedInstallPath: record.managedInstallPath,
  bundledSourceRootPath: record.bundledSourceRootPath,
});

export const createDiagnostic = (
  record: ApplicationPackageRegistryEntry,
  message: string,
  discoveredAt = new Date().toISOString(),
): ApplicationPackageRegistryDiagnostic => ({
  packageId: record.packageId,
  displayName: record.displayName,
  packageRootPath: record.packageRootPath,
  sourceKind: record.sourceKind,
  message,
  discoveredAt,
});
