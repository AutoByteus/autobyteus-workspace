import path from "node:path";
import type {
  ApplicationPackageRegistryEntry,
  ApplicationPackageRegistrySnapshot,
} from "../domain/application-package-registry-snapshot.js";
import type { BuiltInApplicationPackageMaterializer } from "./built-in-application-package-materializer.js";
import {
  mapBuiltInPackageEntry,
  mapPackageRecordEntry,
  toDebugDetails,
  toListItem,
} from "./application-package-registry-entry-utils.js";
import { ApplicationPackageRegistryStore } from "../stores/application-package-registry-store.js";
import { ApplicationPackageRootSettingsStore } from "../stores/application-package-root-settings-store.js";
import type {
  ApplicationPackageDebugDetails,
  ApplicationPackageListItem,
  ApplicationPackageRecord,
  ListingPackageRecord,
} from "../types.js";

type BuiltInMaterializerLike = Pick<
  BuiltInApplicationPackageMaterializer,
  "ensureMaterialized" | "getBundledSourceRootPath"
>;

export class ApplicationPackageRegistryService {
  private readonly rootSettingsStore: ApplicationPackageRootSettingsStore;
  private readonly registryStore: ApplicationPackageRegistryStore;
  private readonly builtInMaterializer: BuiltInMaterializerLike;

  constructor(dependencies: {
    rootSettingsStore: ApplicationPackageRootSettingsStore;
    registryStore: ApplicationPackageRegistryStore;
    builtInMaterializer: BuiltInMaterializerLike;
  }) {
    this.rootSettingsStore = dependencies.rootSettingsStore;
    this.registryStore = dependencies.registryStore;
    this.builtInMaterializer = dependencies.builtInMaterializer;
  }

  async getRegistrySnapshot(): Promise<ApplicationPackageRegistrySnapshot> {
    await this.builtInMaterializer.ensureMaterialized();
    const builtInRootPath = path.resolve(this.rootSettingsStore.getBuiltInRootPath());
    const bundledSourceRootPath = path.resolve(
      this.builtInMaterializer.getBundledSourceRootPath(),
    );
    const additionalRootPaths = this.rootSettingsStore
      .listAdditionalRootPaths().map((rootPath) => path.resolve(rootPath));
    const records = await this.registryStore.listPackageRecords();
    const recordByRootPath = new Map(
      records.map((record) => [path.resolve(record.rootPath), record]),
    );
    const additionalRootSet = new Set(additionalRootPaths);
    const packages: ApplicationPackageRegistryEntry[] = [
      mapBuiltInPackageEntry(builtInRootPath, bundledSourceRootPath),
    ];

    for (const additionalRootPath of additionalRootPaths) {
      packages.push(mapPackageRecordEntry(additionalRootPath, recordByRootPath.get(additionalRootPath)));
    }
    for (const record of records) {
      const rootPath = path.resolve(record.rootPath);
      if (additionalRootSet.has(rootPath)) {
        continue;
      }
      packages.push(mapPackageRecordEntry(rootPath, record));
    }
    return { packages: this.sortRegistryEntries(packages) };
  }

  async listApplicationPackages(): Promise<ApplicationPackageListItem[]> {
    const snapshot = await this.getRegistrySnapshot();
    return snapshot.packages
      .filter((record) => !record.isPlatformOwned || record.applicationCount > 0)
      .map(toListItem);
  }

  async getApplicationPackageDetails(
    packageId: string,
  ): Promise<ApplicationPackageDebugDetails | null> {
    const target = await this.findRegistryEntryById(packageId.trim());
    return target ? toDebugDetails(target) : null;
  }

  async findRegistryEntryById(
    packageId: string,
  ): Promise<ApplicationPackageRegistryEntry | null> {
    const snapshot = await this.getRegistrySnapshot();
    return snapshot.packages.find((entry) => entry.packageId === packageId) ?? null;
  }

  /** The installed package whose folder is `rootPath`, however it came to the node. */
  async findRegistryEntryByRootPath(
    rootPath: string,
  ): Promise<ApplicationPackageRegistryEntry | null> {
    const snapshot = await this.getRegistrySnapshot();
    return snapshot.packages.find((entry) => entry.packageRootPath === rootPath) ?? null;
  }

  getBuiltInRootPath(): string {
    return path.resolve(this.rootSettingsStore.getBuiltInRootPath());
  }

  getBundledSourceRootPath(): string {
    return path.resolve(this.builtInMaterializer.getBundledSourceRootPath());
  }

  listAdditionalRootPaths(): string[] {
    return this.rootSettingsStore.listAdditionalRootPaths().map((rootPath) => path.resolve(rootPath));
  }

  addAdditionalRootPath(rootPath: string): void {
    this.rootSettingsStore.addAdditionalRootPath(rootPath);
  }

  removeAdditionalRootPath(rootPath: string): void {
    this.rootSettingsStore.removeAdditionalRootPath(rootPath);
  }

  ensureBuiltInMaterialized(): Promise<void> {
    return this.builtInMaterializer.ensureMaterialized();
  }

  findPackageRecord(packageId: string): Promise<ApplicationPackageRecord | null> {
    return this.registryStore.findPackageById(packageId);
  }

  /** Every application installed from the application listing: its entry's identity, name and installed version. */
  async listListingPackageRecords(): Promise<ListingPackageRecord[]> {
    const records = await this.registryStore.listPackageRecords();
    return records.filter((record): record is ListingPackageRecord => record.sourceKind === "LISTING");
  }

  upsertLinkedLocalPackage(rootPath: string): Promise<void> {
    return this.registryStore.upsertLinkedLocalPackageRecord(rootPath);
  }

  upsertListingPackage(input: {
    listingId: string;
    rootPath: string;
    name: string;
    version: string;
  }): Promise<void> {
    return this.registryStore.upsertListingPackageRecord(input);
  }

  upsertFilePackage(input: {
    applicationId: string;
    rootPath: string;
    fileName: string;
  }): Promise<void> {
    return this.registryStore.upsertFilePackageRecord(input);
  }

  async removePackageRecord(packageId: string): Promise<void> {
    await this.registryStore.removePackageRecord(packageId);
  }

  async restorePackageRecord(record: ApplicationPackageRecord): Promise<void> {
    await this.registryStore.restorePackageRecord(record);
  }

  private sortRegistryEntries(
    packages: ApplicationPackageRegistryEntry[],
  ): ApplicationPackageRegistryEntry[] {
    return [...packages].sort((left, right) => {
      if (left.isPlatformOwned) return -1;
      if (right.isPlatformOwned) return 1;
      return left.displayName.localeCompare(right.displayName)
        || left.packageRootPath.localeCompare(right.packageRootPath);
    });
  }
}
