/** What `importApplicationPackage` takes: a path on the node. */
export const APPLICATION_PACKAGE_IMPORT_SOURCE_KINDS = [
  "LOCAL_PATH",
] as const;

export type ApplicationPackageImportSourceKind =
  (typeof APPLICATION_PACKAGE_IMPORT_SOURCE_KINDS)[number];

/** How a package came to the node: `LISTING` from the application listing, `FILE` from a package file someone sent. */
export const APPLICATION_PACKAGE_SOURCE_KINDS = [
  "BUILT_IN",
  "LOCAL_PATH",
  "LISTING",
  "FILE",
] as const;

export type ApplicationPackageSourceKind =
  (typeof APPLICATION_PACKAGE_SOURCE_KINDS)[number];

export type ApplicationPackageImportInput = {
  sourceKind: ApplicationPackageImportSourceKind;
  /** One absolute path on the node: an application folder, or a `.tar.gz` / `.tgz` package file. */
  source: string;
  /** The owner agreed to install a file AutoByteus has not checked. A folder ignores it. */
  acceptUncheckedFile?: boolean;
  /** The owner agreed to replace the application already installed from a file. A folder ignores it. */
  replace?: boolean;
};

export type ApplicationPackageSummary = {
  applicationCount: number;
};

export type ApplicationPackageListItem = ApplicationPackageSummary & {
  packageId: string;
  displayName: string;
  sourceKind: ApplicationPackageSourceKind;
  sourceSummary: string | null;
  /** The package file installed last; `null` unless the package came from a file. */
  fileName: string | null;
  isPlatformOwned: boolean;
  isRemovable: boolean;
};

export type ApplicationPackageSourceRecord = ApplicationPackageSummary & {
  packageId: string;
  displayName: string;
  rootPath: string;
  sourceKind: ApplicationPackageSourceKind;
  source: string;
  isPlatformOwned: boolean;
  isRemovable: boolean;
  /** The folder AutoByteus owns and deletes on Remove (built-in, listing and file packages); `null` for a linked folder. */
  managedInstallPath: string | null;
  bundledSourceRootPath: string | null;
};

export type ApplicationPackageDebugDetails = ApplicationPackageSourceRecord & {
  sourceSummary: string | null;
};

type ApplicationPackageRecordBase = {
  packageId: string;
  rootPath: string;
  createdAt: string;
  updatedAt: string;
};

/** A built folder on the node, used in place. */
export type LocalPathPackageRecord = ApplicationPackageRecordBase & {
  sourceKind: "LOCAL_PATH";
};

/** One application installed from the application listing; `version` is the one installed. */
export type ListingPackageRecord = ApplicationPackageRecordBase & {
  sourceKind: "LISTING";
  listingId: string;
  name: string;
  version: string;
};

/** One application installed from a package file; `fileName` is the file installed last. */
export type FilePackageRecord = ApplicationPackageRecordBase & {
  sourceKind: "FILE";
  fileName: string;
};

/** A row of `<data>/application-packages/registry.json` (design-spec C-3). */
export type ApplicationPackageRecord =
  | LocalPathPackageRecord
  | ListingPackageRecord
  | FilePackageRecord;
