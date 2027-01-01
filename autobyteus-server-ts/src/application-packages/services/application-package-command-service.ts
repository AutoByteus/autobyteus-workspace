import fsPromises from "node:fs/promises";
import path from "node:path";
import type { FileApplicationBundleProvider } from "../../application-bundles/providers/file-application-bundle-provider.js";
import { ApplicationPackageError, errorMessage } from "../application-package-error.js";
import type { ApplicationPackageRegistryEntry } from "../domain/application-package-registry-snapshot.js";
import type {
  ApplicationPackageArchiveInstaller,
  StagedApplicationPackage,
} from "../installers/application-package-archive-installer.js";
import type { ApplicationListingEntry } from "../listing/application-listing-entry.js";
import type {
  ApplicationPackageImportInput,
  ApplicationPackageListItem,
  ApplicationPackageRecord,
} from "../types.js";
import {
  buildFileApplicationPackageId,
  buildListingApplicationPackageId,
  buildLocalApplicationPackageId,
} from "../utils/application-package-root-summary.js";
import { requireApplicationPackageFolder, resolveApplicationImportPath } from "./application-import-path.js";
import type { ApplicationCatalogTransitionService } from "../../application-orchestration/services/application-catalog-transition-service.js";
import type { ApplicationPackageRegistryService } from "./application-package-registry-service.js";
import type { AgentDefinitionChangeSignal } from "../../agent-definition/services/agent-definition-change-signal.js";

/**
 * Every lifecycle action of an application package (folder, listing, file): the one caller of the catalog transition.
 * The listing service decides whether a listed application may be installed; this service decides how: it stages and
 * checks the files, commits through the transition, and rolls back when the transition fails. One action per package
 * at a time.
 */
export class ApplicationPackageCommandService {
  private readonly busy = new Set<string>();

  constructor(private readonly dependencies: {
    registry: ApplicationPackageRegistryService;
    provider: Pick<FileApplicationBundleProvider, "validatePackageRoot">;
    catalogTransition: Pick<ApplicationCatalogTransitionService, "runPackageTransition" | "packageProblem">;
    installer: Pick<
      ApplicationPackageArchiveInstaller,
      | "rootOfListing" | "rootOfFile" | "stageListed" | "stageFile" | "moveToPending" | "discardPending"
      | "discard" | "swapIn" | "swapBack" | "finalizeSwap"
    >;
    /** Told after a committed import, reload or removal: the package's agents may have changed. */
    definitionChanges: Pick<AgentDefinitionChangeSignal, "notifyChanged">;
  }) {}

  /**
   * Installs from one absolute path on this node: a folder is linked where it is; a package file is installed only when
   * `acceptUncheckedFile` says the owner agreed, and it is not read before that.
   */
  async importApplicationPackage(
    input: ApplicationPackageImportInput,
  ): Promise<ApplicationPackageListItem[]> {
    const source = input.source.trim();
    if (!source) {
      throw new Error("Application package import source cannot be empty.");
    }
    const found = await resolveApplicationImportPath(source);
    if (found.kind === "folder") {
      await this.installFolder(found.path, input.replace === true);
      return this.dependencies.registry.listApplicationPackages();
    }
    const fileName = path.basename(found.path);
    if (!input.acceptUncheckedFile) {
      throw new ApplicationPackageError(
        "APPLICATION_FILE_NOT_CHECKED",
        `${fileName} is not from the list, so AutoByteus has not checked it. Install it only if you trust who sent it.`,
      );
    }
    await this.installPackageFile({ bytes: await fsPromises.readFile(found.path), fileName, replace: input.replace === true });
    return this.dependencies.registry.listApplicationPackages();
  }

  /**
   * What the application tool's local install asks for: a folder that is installed already is reloaded, without a
   * question, and any other is installed. `problem` says why AutoByteus cannot use what the folder holds now.
   */
  async installOrReloadFolder(folder: string): Promise<{ done: "installed" | "reloaded"; problem: string | null }> {
    const found = await resolveApplicationImportPath(folder);
    if (found.kind !== "folder") throw new Error("Give a built application folder, not a package file.");
    const entry = await this.dependencies.registry.findRegistryEntryByRootPath(found.path);
    // AutoByteus's own package folder is not one to reload from here: installFolder refuses it.
    const installed = entry?.isPlatformOwned ? null : entry;
    const packageId = installed?.packageId ?? buildLocalApplicationPackageId(found.path);
    if (installed) await this.reloadApplicationPackage(packageId);
    else await this.installFolder(found.path, false);
    const problem = await this.dependencies.catalogTransition.packageProblem(packageId);
    return { done: installed ? "reloaded" : "installed", problem };
  }

  async reloadApplicationPackage(
    packageId: string,
  ): Promise<ApplicationPackageListItem[]> {
    const target = await this.requirePackage(packageId);
    await this.withBusy(target.packageId, () => this.reload(target));
    return this.dependencies.registry.listApplicationPackages();
  }

  /** Takes the package from its folder again; the caller holds the package's busy. */
  private async reload(target: ApplicationPackageRegistryEntry): Promise<void> {
    await this.dependencies.catalogTransition.runPackageTransition({
      kind: "reload",
      recoverPreviouslyInactive: true,
      packageId: target.packageId,
      applyBeforeStage: async () => {
        if (target.isPlatformOwned) {
          await this.dependencies.registry.ensureBuiltInMaterialized();
        }
      },
      rollbackSource: async (_value, cause) => {
        throw new Error(
          `Package '${target.packageId}' source cannot be restored automatically after reload failure: ${cause instanceof Error ? cause.message : String(cause)}`,
        );
      },
    });
    this.announceDefinitionChanges();
  }

  async removeApplicationPackage(
    packageId: string,
  ): Promise<ApplicationPackageListItem[]> {
    const normalizedPackageId = packageId.trim();
    const target = await this.requirePackage(normalizedPackageId);
    if (!target.isRemovable) {
      throw new Error("Cannot remove the built-in application package.");
    }
    const existingRecord = await this.dependencies.registry
      .findPackageRecord(normalizedPackageId);
    const rootPresent = this.dependencies.registry.listAdditionalRootPaths()
      .includes(target.packageRootPath);

    await this.withBusy(normalizedPackageId, () => this.dependencies.catalogTransition.runPackageTransition({
      kind: "remove",
      packageId: normalizedPackageId,
      applyBeforeStage: async () => {
        if (rootPresent) this.dependencies.registry.removeAdditionalRootPath(target.packageRootPath);
        if (existingRecord) await this.dependencies.registry.removePackageRecord(normalizedPackageId);
      },
      finalizeAfterCommit: async () => {
        // AutoByteus owns the folder of a listing or file package; a linked folder stays where it is.
        if (target.managedInstallPath && !target.isPlatformOwned) {
          await fsPromises.rm(target.managedInstallPath, { recursive: true, force: true });
        }
      },
      rollbackSource: async () => {
        if (rootPresent) this.safeAddRoot(target.packageRootPath);
        if (existingRecord) await this.dependencies.registry.restorePackageRecord(existingRecord);
      },
    }));
    this.announceDefinitionChanges();
    return this.dependencies.registry.listApplicationPackages();
  }

  /** Whether an action on this package is running now (the listing view shows its card busy). */
  isBusy(packageId: string): boolean {
    return this.busy.has(packageId);
  }

  /**
   * Installs a listed application: its package is downloaded and checked against the entry, staged, and committed as the
   * package `application-listing:<listing ID>`. The caller (the listing service) has settled the listing questions
   * (verified, listed, runs here); install state is decided here, under busy: a package already installed is refused.
   * Takes busy before the download: the package ID is known from the entry.
   */
  async installListedPackage(entry: ApplicationListingEntry): Promise<void> {
    const packageId = buildListingApplicationPackageId(entry.id);
    await this.withBusy(packageId, async () => {
      if (await this.dependencies.registry.findPackageRecord(packageId)) {
        throw new ApplicationPackageError("APPLICATION_ALREADY_INSTALLED", `${entry.name} is already installed.`);
      }
      await this.installListed("import", entry, packageId, null);
    });
  }

  /**
   * Replaces an installed listed application with the entry's package, keeping its package ID: data, setup, configuration
   * and secrets stay. Takes busy, then refuses (`APPLICATION_NOT_INSTALLED`) when no listing install exists.
   */
  async updateListedPackage(entry: ApplicationListingEntry): Promise<void> {
    const packageId = buildListingApplicationPackageId(entry.id);
    await this.withBusy(packageId, async () => {
      const existing = await this.dependencies.registry.findPackageRecord(packageId);
      if (existing?.sourceKind !== "LISTING") {
        throw new ApplicationPackageError("APPLICATION_NOT_INSTALLED", `${entry.name} is not installed.`);
      }
      await this.installListed("update", entry, packageId, existing);
    });
  }

  /**
   * Installs the application a package file holds as the package `application-file:<application id>`. A second file of
   * an application already installed from a file replaces it, only when `replace` says so (the owner was asked).
   * The order is the design's "Install from a file": stage → application id → busy → record check → pending → validate
   * → transition → release; any refusal leaves no staging folder and no `<root>.new`.
   */
  private async installPackageFile(input: Readonly<{ bytes: Buffer; fileName: string; replace: boolean }>): Promise<void> {
    const { installer, registry } = this.dependencies;
    const staged = await installer.stageFile(input.bytes);
    try {
      const packageId = buildFileApplicationPackageId(staged.applicationId);
      const root = installer.rootOfFile(staged.applicationId);
      await this.withBusy(packageId, async () => {
        const existing = await registry.findPackageRecord(packageId);
        if (existing && !input.replace) {
          throw new ApplicationPackageError(
            "APPLICATION_ALREADY_INSTALLED",
            `${staged.applicationName} is already installed from a file.`,
            { packageId, name: staged.applicationName },
          );
        }
        await this.installStaged({
          kind: existing ? "update" : "import", packageId, root, existing, staged,
          writeRecord: () => registry.upsertFilePackage({ applicationId: staged.applicationId, rootPath: root, fileName: input.fileName }),
        });
      });
    } finally {
      await installer.discard(staged);
    }
  }

  private async installListed(
    kind: "import" | "update",
    entry: ApplicationListingEntry,
    packageId: string,
    existing: ApplicationPackageRecord | null,
  ): Promise<void> {
    const { installer, registry } = this.dependencies;
    const root = installer.rootOfListing(entry.id);
    const staged = await installer.stageListed(entry);
    try {
      await this.installStaged({
        kind, packageId, root, existing, staged,
        writeRecord: () => registry.upsertListingPackage({ listingId: entry.id, rootPath: root, name: entry.name, version: entry.version }),
      });
    } finally {
      await installer.discard(staged);
    }
  }

  /**
   * Moves a staged package to `<root>.new`, validates it as the package, and commits it through the catalog transition:
   * the swap, the root setting and the record happen inside the transition's source mutation, so a failure puts the
   * previous files, setting and record back and the transition restages them. The caller holds the package's busy.
   */
  private async installStaged(input: Readonly<{
    kind: "import" | "update";
    packageId: string;
    root: string;
    existing: ApplicationPackageRecord | null;
    staged: StagedApplicationPackage;
    writeRecord: () => Promise<void>;
  }>): Promise<void> {
    const { installer, registry, provider, catalogTransition } = this.dependencies;
    const { packageId, root } = input;
    await installer.moveToPending(input.staged, root);
    try {
      await provider.validatePackageRoot(`${root}.new`, packageId);
    } catch (error) {
      await installer.discardPending(root);
      throw new ApplicationPackageError("APPLICATION_PACKAGE_REFUSED", errorMessage(error));
    }
    let swapped: Awaited<ReturnType<typeof installer.swapIn>> | null = null;
    let rootAdded = false;
    try {
      await catalogTransition.runPackageTransition({
        kind: input.kind,
        packageId,
        applyBeforeStage: async () => {
          swapped = await installer.swapIn(root);
          if (input.kind === "import") {
            registry.addAdditionalRootPath(root);
            rootAdded = true;
          }
          await input.writeRecord();
        },
        finalizeAfterCommit: () => installer.finalizeSwap(root),
        rollbackSource: async () => {
          await installer.swapBack(root, swapped);
          if (rootAdded) this.safeRemoveRoot(root);
          if (input.existing) await registry.restorePackageRecord(input.existing);
          else await registry.removePackageRecord(packageId).catch(() => undefined);
        },
      });
    } catch (error) {
      // A change refused before it was applied (a running application that could not be stopped) leaves no `<root>.new`.
      await installer.discardPending(root);
      throw error instanceof ApplicationPackageError ? error : new ApplicationPackageError("APPLICATION_PACKAGE_REFUSED", errorMessage(error));
    }
    this.announceDefinitionChanges();
  }

  /** One action per package at a time (REQ-014): a second one is refused, not queued. */
  private async withBusy(packageId: string, work: () => Promise<unknown>): Promise<void> {
    if (this.busy.has(packageId)) {
      throw new ApplicationPackageError("APPLICATION_BUSY", "Another action on this application is running. Wait for it to finish.");
    }
    this.busy.add(packageId);
    try {
      await work();
    } finally {
      this.busy.delete(packageId);
    }
  }

  /** After a committed package change: its agents may have new tools. Never fails the command. */
  private announceDefinitionChanges(): void {
    this.dependencies.definitionChanges.notifyChanged();
  }

  /**
   * Installs the application package folder at `rootPath`, linked where it is. A folder that is already an installed
   * package's holds what to install, so installing it again is taking that package from its folder again; as for a
   * package file, only when `replace` says so (the owner was asked).
   */
  private async installFolder(rootPath: string, replace: boolean): Promise<void> {
    const { registry, provider, catalogTransition } = this.dependencies;
    await requireApplicationPackageFolder(rootPath);
    if (rootPath === registry.getBuiltInRootPath()) {
      throw new Error("Path is already the built-in application package root.");
    }
    if (rootPath === registry.getBundledSourceRootPath()) {
      throw new Error("Path is already the bundled platform application source root.");
    }
    const installed = await registry.findRegistryEntryByRootPath(rootPath);
    const packageId = installed?.packageId ?? buildLocalApplicationPackageId(rootPath);
    await provider.validatePackageRoot(rootPath, packageId);
    await this.withBusy(packageId, async () => {
      if (installed) {
        if (!replace) {
          throw new ApplicationPackageError(
            "APPLICATION_ALREADY_INSTALLED",
            `${installed.displayName} is already installed.`,
            { packageId, name: installed.displayName },
          );
        }
        await this.reload(installed);
        return;
      }
      let rootAdded = false;
      await catalogTransition.runPackageTransition({
        kind: "import",
        packageId,
        applyBeforeStage: async () => {
          registry.addAdditionalRootPath(rootPath);
          rootAdded = true;
          await registry.upsertLinkedLocalPackage(rootPath);
        },
        rollbackSource: async () => {
          if (!rootAdded) return;
          this.safeRemoveRoot(rootPath);
          await registry.removePackageRecord(packageId).catch(() => undefined);
        },
      });
      this.announceDefinitionChanges();
    });
  }

  private async requirePackage(packageId: string) {
    const normalized = packageId.trim();
    if (!normalized) {
      throw new Error("Application package id cannot be empty.");
    }
    const target = await this.dependencies.registry.findRegistryEntryById(normalized);
    if (!target) {
      throw new Error(`Application package not found: ${normalized}`);
    }
    return target;
  }

  private safeRemoveRoot(rootPath: string): void {
    try { this.dependencies.registry.removeAdditionalRootPath(rootPath); } catch { /* rollback */ }
  }

  private safeAddRoot(rootPath: string): void {
    try { this.dependencies.registry.addAdditionalRootPath(rootPath); } catch { /* rollback */ }
  }
}
