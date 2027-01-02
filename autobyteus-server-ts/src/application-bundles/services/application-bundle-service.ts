import fs from "node:fs";
import path from "node:path";
import type { ApplicationBundle, ApplicationCatalogEntry, ApplicationOwnedDefinitionSource } from "../domain/models.js";
import type {
  ApplicationCatalogDiagnostic,
  ApplicationCatalogSnapshot,
} from "../domain/application-catalog-snapshot.js";
import type { UnavailableApplication } from "../domain/unavailable-application.js";
import { appConfigProvider } from "../../config/app-config-provider.js";
import { FileApplicationBundleProvider } from "../providers/file-application-bundle-provider.js";
import type { ApplicationPackageRegistrySnapshot } from "../../application-packages/domain/application-package-registry-snapshot.js";
import { requireApplicationPackageFolder } from "../../application-packages/services/application-import-path.js";
import { ApplicationPackageRegistryService } from "../../application-packages/services/application-package-registry-service.js";
import { ApplicationPackageRootSettingsStore } from "../../application-packages/stores/application-package-root-settings-store.js";
import { ApplicationPackageRegistryStore } from "../../application-packages/stores/application-package-registry-store.js";
import { BuiltInApplicationPackageMaterializer } from "../../application-packages/services/built-in-application-package-materializer.js";

const APPLICATION_ASSET_ROUTE_PREFIX = "/application-bundles";

type ApplicationBundleProvider = {
  getCatalogSnapshot: (registrySnapshot: ApplicationPackageRegistrySnapshot) => Promise<ApplicationCatalogSnapshot>;
  buildApplicationOwnedAgentSources: (bundle: ApplicationBundle) => ApplicationOwnedDefinitionSource[];
  buildApplicationOwnedTeamSources: (bundle: ApplicationBundle) => ApplicationOwnedDefinitionSource[];
};

export type ApplicationBundleCatalogCandidate = Readonly<{
  owner: ApplicationBundleService;
  scope:
    | Readonly<{ kind: "package"; packageId: string }>
    | Readonly<{ kind: "application"; applicationId: string; packageId: string }>;
  applications: readonly ApplicationBundle[];
  diagnostics: readonly ApplicationCatalogDiagnostic[];
  refreshedAt: string;
}>;

type PreparedApplicationBundleCatalogSlice = Readonly<{
  owner: ApplicationBundleService;
  candidate: ApplicationBundleCatalogCandidate;
  nextSnapshot: ApplicationCatalogSnapshot;
  nextBundleById: Map<string, ApplicationBundle>;
  nextAgentSources: Map<string, ApplicationOwnedDefinitionSource>;
  nextTeamSources: Map<string, ApplicationOwnedDefinitionSource>;
}>;

type RegistryReader = Pick<ApplicationPackageRegistryService, "getRegistrySnapshot" | "findPackageRecord">;

export class ApplicationBundleService {
  private cachePopulated = false;
  private populatePromise: Promise<void> | null = null;
  private snapshot: ApplicationCatalogSnapshot = {
    applications: [],
    diagnostics: [],
    refreshedAt: new Date(0).toISOString(),
  };
  private bundleById = new Map<string, ApplicationBundle>();
  private applicationOwnedAgentSourceById = new Map<string, ApplicationOwnedDefinitionSource>();
  private applicationOwnedTeamSourceById = new Map<string, ApplicationOwnedDefinitionSource>();

  constructor(
    private readonly dependencies: {
      provider: ApplicationBundleProvider;
      packageRegistryService: RegistryReader;
    },
  ) {}

  private get provider(): ApplicationBundleProvider {
    return this.dependencies.provider;
  }

  private get packageRegistryService(): RegistryReader {
    return this.dependencies.packageRegistryService;
  }

  private assetPath(applicationId: string, relativePath: string): string {
    return `${APPLICATION_ASSET_ROUTE_PREFIX}/${encodeURIComponent(applicationId)}/assets/${relativePath}`;
  }

  private withAssetPaths(bundle: ApplicationBundle): ApplicationBundle {
    return {
      ...bundle,
      iconAssetPath: bundle.iconRelativePath ? this.assetPath(bundle.id, bundle.iconRelativePath) : null,
    };
  }

  private populateFromSnapshot(snapshot: ApplicationCatalogSnapshot): void {
    const applications = snapshot.applications.map((bundle) => this.withAssetPaths(bundle));
    const nextBundleById = new Map<string, ApplicationBundle>();
    const nextApplicationOwnedAgentSourceById = new Map<string, ApplicationOwnedDefinitionSource>();
    const nextApplicationOwnedTeamSourceById = new Map<string, ApplicationOwnedDefinitionSource>();

    for (const bundle of applications) {
      nextBundleById.set(bundle.id, bundle);
      for (const source of this.provider.buildApplicationOwnedAgentSources(bundle)) {
        nextApplicationOwnedAgentSourceById.set(source.definitionId, source);
      }
      for (const source of this.provider.buildApplicationOwnedTeamSources(bundle)) {
        nextApplicationOwnedTeamSourceById.set(source.definitionId, source);
      }
    }

    this.snapshot = {
      ...snapshot,
      applications,
    };
    this.bundleById = nextBundleById;
    this.applicationOwnedAgentSourceById = nextApplicationOwnedAgentSourceById;
    this.applicationOwnedTeamSourceById = nextApplicationOwnedTeamSourceById;
  }

  private async populateCache(): Promise<void> {
    this.populateFromSnapshot(await this.provider.getCatalogSnapshot(await this.packageRegistryService.getRegistrySnapshot()));
    this.cachePopulated = true;
    this.populatePromise = null;
  }

  private async ensureCache(): Promise<void> {
    if (this.cachePopulated) {
      return;
    }
    if (!this.populatePromise) {
      this.populatePromise = this.populateCache();
    }
    await this.populatePromise;
  }

  async getCatalogSnapshot(): Promise<ApplicationCatalogSnapshot> {
    await this.ensureCache();
    return structuredClone(this.snapshot);
  }

  async listApplications(): Promise<ApplicationCatalogEntry[]> {
    await this.ensureCache();
    return Array.from(this.bundleById.values()).sort((left, right) =>
      left.name.localeCompare(right.name) || left.id.localeCompare(right.id),
    );
  }

  async listDiagnostics(): Promise<ApplicationCatalogDiagnostic[]> {
    await this.ensureCache();
    return structuredClone(this.snapshot.diagnostics).sort((left, right) =>
      left.localApplicationId.localeCompare(right.localApplicationId) || left.applicationId.localeCompare(right.applicationId),
    );
  }

  /**
   * The installed applications the node refused (autobyteus-816): each catalog diagnostic joined with the registry
   * entry of its package, which already decides the source, its listing id or file name, and removability. A listing
   * install adds its record's name and version. Sorted by name.
   */
  async listUnavailableApplications(): Promise<UnavailableApplication[]> {
    const diagnostics = await this.listDiagnostics();
    if (!diagnostics.length) return [];
    const registry = await this.packageRegistryService.getRegistrySnapshot();
    const entries = new Map(registry.packages.map((entry) => [entry.packageId, entry]));
    const applications: UnavailableApplication[] = [];
    for (const diagnostic of diagnostics) {
      const entry = entries.get(diagnostic.packageId);
      if (!entry) continue; // removed since the catalog was read
      const record = entry.sourceKind === "LISTING"
        ? await this.packageRegistryService.findPackageRecord(entry.packageId)
        : null;
      const listingRecord = record?.sourceKind === "LISTING" ? record : null;
      applications.push({
        applicationId: diagnostic.applicationId,
        localApplicationId: diagnostic.localApplicationId,
        projectFolder: diagnostic.projectFolder,
        packageId: diagnostic.packageId,
        name: listingRecord?.name || diagnostic.name || diagnostic.localApplicationId,
        translations: diagnostic.translations,
        installedVersion: listingRecord?.version ?? null,
        sourceKind: entry.sourceKind,
        removable: entry.isRemovable,
        listingId: entry.sourceKind === "LISTING" ? entry.source : null,
        fileName: entry.sourceKind === "FILE" ? entry.source : null,
        refusal: diagnostic.refusal,
        detail: diagnostic.message,
      });
    }
    return applications.sort((left, right) =>
      left.name.localeCompare(right.name) || left.applicationId.localeCompare(right.applicationId),
    );
  }

  async getApplicationById(applicationId: string): Promise<ApplicationBundle | null> {
    await this.ensureCache();
    return this.bundleById.get(applicationId) ?? null;
  }

  async getDiagnosticByApplicationId(applicationId: string): Promise<ApplicationCatalogDiagnostic | null> {
    await this.ensureCache();
    return this.snapshot.diagnostics.find((diagnostic) => diagnostic.applicationId === applicationId) ?? null;
  }

  /**
   * Refuses, naming the folder, when an installed package's folder is gone or cannot be read. Staging would read it as a
   * package without applications, and each of them would count as gone.
   */
  async requirePackageFolder(packageId: string): Promise<void> {
    const { packages } = await this.packageRegistryService.getRegistrySnapshot();
    const entry = packages.find((candidate) => candidate.packageId === packageId);
    if (entry) await requireApplicationPackageFolder(entry.packageRootPath);
  }

  async stagePackageCatalog(packageId: string): Promise<ApplicationBundleCatalogCandidate> {
    await this.ensureCache();
    const normalizedPackageId = packageId.trim();
    if (!normalizedPackageId) throw new Error("packageId is required.");
    const staged = await this.provider.getCatalogSnapshot(
      await this.packageRegistryService.getRegistrySnapshot(),
    );
    return Object.freeze({
      owner: this,
      scope: Object.freeze({ kind: "package" as const, packageId: normalizedPackageId }),
      applications: Object.freeze(staged.applications
        .filter((application) => application.packageId === normalizedPackageId)
        .map((application) => this.withAssetPaths(application))),
      diagnostics: Object.freeze(staged.diagnostics
        .filter((diagnostic) => diagnostic.packageId === normalizedPackageId)),
      refreshedAt: staged.refreshedAt,
    });
  }

  async stageApplicationCatalog(
    applicationId: string,
  ): Promise<ApplicationBundleCatalogCandidate> {
    await this.ensureCache();
    const normalizedApplicationId = applicationId.trim();
    const current = this.bundleById.get(normalizedApplicationId);
    const currentDiagnostic = this.snapshot.diagnostics.find(
      (diagnostic) => diagnostic.applicationId === normalizedApplicationId,
    );
    const packageId = current?.packageId ?? currentDiagnostic?.packageId;
    if (!packageId) {
      throw new Error(`Application '${normalizedApplicationId}' is absent from the live catalog.`);
    }
    const packageCandidate = await this.stagePackageCatalog(packageId);
    return Object.freeze({
      owner: this,
      scope: Object.freeze({
        kind: "application" as const,
        applicationId: normalizedApplicationId,
        packageId,
      }),
      applications: Object.freeze(packageCandidate.applications.filter(
        (application) => application.id === normalizedApplicationId,
      )),
      diagnostics: Object.freeze(packageCandidate.diagnostics.filter(
        (diagnostic) => diagnostic.applicationId === normalizedApplicationId,
      )),
      refreshedAt: packageCandidate.refreshedAt,
    });
  }

  prepareCatalogSlice(
    candidate: ApplicationBundleCatalogCandidate,
  ): PreparedApplicationBundleCatalogSlice {
    this.assertOwnedCandidate(candidate);
    const oldApplicationIds = candidate.scope.kind === "package"
      ? this.snapshot.applications
          .filter((application) => application.packageId === candidate.scope.packageId)
          .map((application) => application.id)
      : [candidate.scope.applicationId];
    const nextApplicationIds = new Set(candidate.applications.map((application) => application.id));
    const removedApplicationIds = new Set(oldApplicationIds.filter(
      (applicationId) => !nextApplicationIds.has(applicationId),
    ));
    const isTargetApplication = (application: ApplicationBundle): boolean =>
      candidate.scope.kind === "package"
        ? application.packageId === candidate.scope.packageId
        : application.id === candidate.scope.applicationId;
    const isTargetDiagnostic = (diagnostic: ApplicationCatalogDiagnostic): boolean =>
      candidate.scope.kind === "package"
        ? diagnostic.packageId === candidate.scope.packageId
        : diagnostic.applicationId === candidate.scope.applicationId;
    const nextSnapshot: ApplicationCatalogSnapshot = {
      applications: [
        ...this.snapshot.applications.filter((application) => !isTargetApplication(application)),
        ...candidate.applications,
      ],
      diagnostics: [
        ...this.snapshot.diagnostics.filter((diagnostic) => !isTargetDiagnostic(diagnostic)),
        ...candidate.diagnostics,
      ],
      refreshedAt: candidate.refreshedAt,
    };
    const nextBundleById = new Map(this.bundleById);
    const nextAgentSources = new Map(this.applicationOwnedAgentSourceById);
    const nextTeamSources = new Map(this.applicationOwnedTeamSourceById);
    const targetIds = new Set([
      ...removedApplicationIds,
      ...candidate.applications.map((application) => application.id),
    ]);
    for (const applicationId of targetIds) nextBundleById.delete(applicationId);
    for (const [definitionId, source] of nextAgentSources) {
      if (targetIds.has(source.applicationId)) nextAgentSources.delete(definitionId);
    }
    for (const [definitionId, source] of nextTeamSources) {
      if (targetIds.has(source.applicationId)) nextTeamSources.delete(definitionId);
    }
    for (const application of candidate.applications) {
      nextBundleById.set(application.id, application);
      for (const source of this.provider.buildApplicationOwnedAgentSources(application)) {
        nextAgentSources.set(source.definitionId, source);
      }
      for (const source of this.provider.buildApplicationOwnedTeamSources(application)) {
        nextTeamSources.set(source.definitionId, source);
      }
    }
    return Object.freeze({
      owner: this,
      candidate,
      nextSnapshot,
      nextBundleById,
      nextAgentSources,
      nextTeamSources,
    });
  }

  private revision = 0;
  private readonly catalogListeners = new Set<() => void>();

  catalogRevision(): number { return this.revision; }

  onCatalogChanged(listener: () => void): () => void {
    this.catalogListeners.add(listener);
    return () => { this.catalogListeners.delete(listener); };
  }

  commitPreparedCatalogSlice(plan: PreparedApplicationBundleCatalogSlice): void {
    if (plan.owner !== this) {
      throw new Error("Application bundle catalog plan belongs to another service.");
    }
    this.assertOwnedCandidate(plan.candidate);
    this.snapshot = plan.nextSnapshot;
    this.bundleById = plan.nextBundleById;
    this.applicationOwnedAgentSourceById = plan.nextAgentSources;
    this.applicationOwnedTeamSourceById = plan.nextTeamSources;
    this.cachePopulated = true;
    this.populatePromise = null;
    this.revision += 1;
    for (const listener of this.catalogListeners) {
      try { listener(); } catch { /* A disconnected listener cannot undo the catalog commit. */ }
    }
  }

  private assertOwnedCandidate(candidate: ApplicationBundleCatalogCandidate): void {
    if (candidate.owner !== this) {
      throw new Error("Application bundle catalog candidate belongs to another service.");
    }
  }

  async resolveUiAsset(
    applicationId: string,
    relativeAssetPath: string,
  ): Promise<{ absolutePath: string }> {
    const bundle = await this.getApplicationById(applicationId);
    if (!bundle) {
      throw new Error(`Application bundle not found: ${applicationId}`);
    }

    const normalizedRelativePath = relativeAssetPath.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!normalizedRelativePath.startsWith("ui/")) {
      throw new Error("Application asset paths must stay under ui/.");
    }

    const absolutePath = path.resolve(bundle.applicationRootPath, normalizedRelativePath);
    const normalizedBundleRoot = path.resolve(bundle.applicationRootPath);
    if (
      absolutePath !== normalizedBundleRoot &&
      !absolutePath.startsWith(`${normalizedBundleRoot}${path.sep}`)
    ) {
      throw new Error("Application asset path must stay inside the owning bundle.");
    }

    if (!fs.existsSync(absolutePath) || !fs.statSync(absolutePath).isFile()) {
      throw new Error(`Application asset not found: ${normalizedRelativePath}`);
    }

    return { absolutePath };
  }

  async getApplicationOwnedAgentSourceById(
    definitionId: string,
  ): Promise<ApplicationOwnedDefinitionSource | null> {
    await this.ensureCache();
    return this.applicationOwnedAgentSourceById.get(definitionId) ?? null;
  }

  async getApplicationOwnedTeamSourceById(
    definitionId: string,
  ): Promise<ApplicationOwnedDefinitionSource | null> {
    await this.ensureCache();
    return this.applicationOwnedTeamSourceById.get(definitionId) ?? null;
  }

  async listApplicationOwnedAgentSources(): Promise<ApplicationOwnedDefinitionSource[]> {
    await this.ensureCache();
    return Array.from(this.applicationOwnedAgentSourceById.values());
  }

  async listApplicationOwnedTeamSources(): Promise<ApplicationOwnedDefinitionSource[]> {
    await this.ensureCache();
    return Array.from(this.applicationOwnedTeamSourceById.values());
  }

}

let generalProcessApplicationBundleService: ApplicationBundleService | null = null;

export const getGeneralProcessApplicationBundleService =
(): ApplicationBundleService => {
  if (!generalProcessApplicationBundleService) {
    const appConfig = appConfigProvider.config;
    generalProcessApplicationBundleService = new ApplicationBundleService({
      provider: new FileApplicationBundleProvider(),
      packageRegistryService: new ApplicationPackageRegistryService({
        rootSettingsStore: new ApplicationPackageRootSettingsStore(appConfig),
        registryStore: new ApplicationPackageRegistryStore(appConfig),
        builtInMaterializer: new BuiltInApplicationPackageMaterializer(appConfig),
      }),
    });
  }
  return generalProcessApplicationBundleService;
};
