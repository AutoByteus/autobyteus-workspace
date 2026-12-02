import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { CheckedDownloadError, downloadChecked } from "../../distribution/checked-download.js";
import { unpackPackageArchive } from "../../distribution/package-archive.js";
import { ApplicationPackageError, errorMessage } from "../application-package-error.js";
import { applicationIdOf, type ApplicationListingEntry } from "../listing/application-listing-entry.js";

/** A package file (download or upload) larger than this is refused (design-spec C-2). */
export const APPLICATION_PACKAGE_MAX_BYTES = 100 * 1024 * 1024;

/** A package download is refused when it takes longer than this. */
export const APPLICATION_PACKAGE_DOWNLOAD_TIMEOUT_MS = 5 * 60_000;

const APPLICATION_ID = /^[a-z0-9][a-z0-9-]*$/;

/** A package file unpacked into its own staging folder and checked: one application, safe entries. */
export type StagedApplicationPackage = Readonly<{
  /** The unique folder holding everything of this staging; `discard` removes it. */
  stagingDir: string;
  /** The package root inside it (`applications/<applicationId>/…`). */
  stagedRoot: string;
  applicationId: string;
  /** The `name` of its `application.json` when readable, else the application id. */
  applicationName: string;
}>;

const refused = (message: string): ApplicationPackageError => new ApplicationPackageError("APPLICATION_PACKAGE_REFUSED", message);

/**
 * Turns the bytes of a package file into a checked staged package, and puts a staged package into the folder AutoByteus
 * owns for it (design-spec LS-1): `<data>/application-packages/listing/<publisher>/<app>` for a listed application,
 * `<data>/application-packages/file/<app>` for one installed from a file. It never commits anything: the command
 * service decides, through the catalog transition, which of these steps stay.
 */
export class ApplicationPackageArchiveInstaller {
  private readonly packagesDir: string;
  private staleStagingCleared: Promise<void> | null = null;

  constructor(private readonly dependencies: Readonly<{ dataDir: string; fetchUrl: typeof fetch }>) {
    this.packagesDir = path.join(dependencies.dataDir, "application-packages");
  }

  rootOfListing(listingId: string): string {
    return path.join(this.packagesDir, "listing", ...listingId.split("/"));
  }

  rootOfFile(applicationId: string): string {
    return path.join(this.packagesDir, "file", applicationId);
  }

  /** Downloads the entry's package, checks its SHA-256 against the signed entry, and stages it as the entry's application. */
  async stageListed(entry: ApplicationListingEntry): Promise<StagedApplicationPackage> {
    let bytes: Buffer;
    try {
      bytes = await downloadChecked(this.dependencies.fetchUrl, {
        url: entry.packageUrl, sha256: entry.sha256, timeoutMs: APPLICATION_PACKAGE_DOWNLOAD_TIMEOUT_MS,
        maxBytes: APPLICATION_PACKAGE_MAX_BYTES, label: `${entry.name} ${entry.version}`,
      });
    } catch (error) {
      throw error instanceof CheckedDownloadError
        ? refused(error.reason === "checksum"
          ? `The download of ${entry.name} ${entry.version} does not match the application listing (SHA-256). Nothing was installed.`
          : error.message)
        : error;
    }
    return this.stage(bytes, applicationIdOf(entry.id));
  }

  /** Stages the bytes of a package file someone sent. */
  stageFile(bytes: Buffer): Promise<StagedApplicationPackage> {
    return this.stage(bytes, null);
  }

  /** Moves a staged package next to its destination as `<root>.new`, replacing a leftover one. */
  async moveToPending(staged: StagedApplicationPackage, root: string): Promise<string> {
    const pending = `${root}.new`;
    await fs.rm(pending, { recursive: true, force: true });
    await fs.mkdir(path.dirname(root), { recursive: true });
    await fs.rename(staged.stagedRoot, pending);
    return pending;
  }

  /** Removes `<root>.new`. */
  async discardPending(root: string): Promise<void> {
    await fs.rm(`${root}.new`, { recursive: true, force: true });
  }

  /** Removes the staging folder with the archive and whatever is left in it. */
  async discard(staged: StagedApplicationPackage): Promise<void> {
    await fs.rm(staged.stagingDir, { recursive: true, force: true });
  }

  /**
   * Makes `<root>.new` the package: whatever stands at `root` is renamed aside to `<root>.old` first, so the node never
   * has two half packages. `hadPrevious` says whether something was there.
   */
  async swapIn(root: string): Promise<Readonly<{ hadPrevious: boolean }>> {
    const previous = `${root}.old`;
    await fs.rm(previous, { recursive: true, force: true });
    const hadPrevious = await fs.rename(root, previous).then(() => true, (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return false;
      throw error;
    });
    try {
      await fs.rename(`${root}.new`, root);
    } catch (error) {
      if (hadPrevious) await fs.rename(previous, root).catch(() => undefined);
      throw error;
    }
    return { hadPrevious };
  }

  /** After a failure: the previous files stand at `root` again (nothing when there were none), and no `<root>.new` is left. */
  async swapBack(root: string, swapped: Readonly<{ hadPrevious: boolean }> | null): Promise<void> {
    await fs.rm(`${root}.new`, { recursive: true, force: true });
    if (!swapped) return;
    await fs.rm(root, { recursive: true, force: true });
    if (swapped.hadPrevious) await fs.rename(`${root}.old`, root);
  }

  /** After a committed swap: the previous files are not needed any more. */
  async finalizeSwap(root: string): Promise<void> {
    await fs.rm(`${root}.old`, { recursive: true, force: true });
  }

  private async stage(bytes: Buffer, expectedApplicationId: string | null): Promise<StagedApplicationPackage> {
    if (bytes.length > APPLICATION_PACKAGE_MAX_BYTES) {
      throw refused(`The package file is larger than ${APPLICATION_PACKAGE_MAX_BYTES / (1024 * 1024)} MiB.`);
    }
    const stagingRoot = path.join(this.packagesDir, ".staging");
    // Staging folders an interrupted run left are removed once, before the first new one: nothing can be installing then.
    this.staleStagingCleared ??= fs.rm(stagingRoot, { recursive: true, force: true });
    await this.staleStagingCleared;
    const stagingDir = path.join(stagingRoot, randomUUID());
    await fs.mkdir(stagingDir, { recursive: true });
    try {
      const archive = path.join(stagingDir, "package.tar.gz");
      const stagedRoot = path.join(stagingDir, "root");
      await fs.writeFile(archive, bytes);
      try {
        await unpackPackageArchive(archive, stagedRoot);
      } catch (error) {
        throw refused(errorMessage(error));
      }
      await fs.rm(archive, { force: true });
      const applicationId = await this.theOneApplication(stagedRoot);
      if (expectedApplicationId !== null && applicationId !== expectedApplicationId) {
        throw refused(`The package holds the application '${applicationId}', not '${expectedApplicationId}' as the listing says.`);
      }
      return { stagingDir, stagedRoot, applicationId, applicationName: await this.nameOf(stagedRoot, applicationId) };
    } catch (error) {
      await fs.rm(stagingDir, { recursive: true, force: true });
      throw error;
    }
  }

  /** The id of the only application under `applications/`; the package is refused when it holds none, two, or anything else there. */
  private async theOneApplication(stagedRoot: string): Promise<string> {
    const entries = await fs.readdir(path.join(stagedRoot, "applications"), { withFileTypes: true }).catch(() => []);
    const [only, ...others] = entries;
    if (!only || others.length > 0 || !only.isDirectory()) {
      throw refused("The package must hold exactly one application folder under applications/.");
    }
    if (!APPLICATION_ID.test(only.name)) {
      throw refused(`'${only.name}' is not a valid application id (lowercase letters, digits and dashes).`);
    }
    return only.name;
  }

  private async nameOf(stagedRoot: string, applicationId: string): Promise<string> {
    try {
      const manifest = JSON.parse(await fs.readFile(path.join(stagedRoot, "applications", applicationId, "application.json"), "utf8")) as { name?: unknown };
      return typeof manifest.name === "string" && manifest.name.trim() ? manifest.name : applicationId;
    } catch {
      return applicationId;
    }
  }
}
