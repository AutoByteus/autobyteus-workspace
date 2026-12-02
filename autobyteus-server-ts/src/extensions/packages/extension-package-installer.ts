import fs from "node:fs/promises";
import path from "node:path";
import { CheckedDownloadError, downloadChecked } from "../../distribution/checked-download.js";
import { unpackPackageArchive } from "../../distribution/package-archive.js";
import {
  describesSameExtension,
  readExtensionDescription,
  type ExtensionCatalogEntry,
} from "../domain/extension-description.js";
import { errorMessage } from "../domain/extension-error.js";

/** A package download is refused when it takes longer than this. */
export const EXTENSION_PACKAGE_DOWNLOAD_TIMEOUT_MS = 5 * 60_000;

/** The fixed package layout (extension-contract.md §2). */
const REQUIRED_FILES = ["extension.json", path.join("server", "index.mjs"), path.join("ui", "index.html")];

/**
 * The Package Installer: downloads a catalog entry's package, checks its SHA-256 against the signed catalog, unpacks
 * it into the extension's `package.new/` (entries outside it, links and devices refused), checks the layout and that
 * its `extension.json` equals the entry, and later swaps it into `package/` (contract §2, §3, §7).
 */
export class ExtensionPackageInstaller {
  constructor(private readonly fetchUrl: typeof fetch) {}

  /** Leaves a checked, unpacked package in `stagedDir`; throws with the reason the card shows otherwise. */
  async stage(entry: ExtensionCatalogEntry, stagedDir: string): Promise<void> {
    await fs.rm(stagedDir, { recursive: true, force: true });
    const bytes = await this.download(entry);
    await fs.mkdir(stagedDir, { recursive: true });
    const archive = `${stagedDir}.tar.gz`;
    await fs.writeFile(archive, bytes);
    try {
      await unpackPackageArchive(archive, stagedDir);
    } finally {
      await fs.rm(archive, { force: true });
    }
    for (const file of REQUIRED_FILES) {
      await fs.access(path.join(stagedDir, file)).catch(() => {
        throw new Error(`The package of ${entry.name} ${entry.version} has no ${file.replace(/\\/g, "/")}.`);
      });
    }
    let packaged;
    try {
      packaged = readExtensionDescription(JSON.parse(await fs.readFile(path.join(stagedDir, "extension.json"), "utf8")));
    } catch (error) {
      throw new Error(`The package of ${entry.name} ${entry.version} has an unreadable extension.json: ${errorMessage(error)}`);
    }
    if (!describesSameExtension(packaged, entry)) {
      throw new Error(`The package of ${entry.name} ${entry.version} does not describe the same extension as the signed list of extensions.`);
    }
  }

  /**
   * Makes the staged package the installed one. An earlier package is renamed aside first and deleted after the swap,
   * so the node never has two half packages.
   */
  async swapIn(stagedDir: string, packageDir: string): Promise<void> {
    const previous = `${packageDir}.old`;
    await fs.rm(previous, { recursive: true, force: true });
    const hadPackage = await fs.rename(packageDir, previous).then(() => true, (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return false;
      throw error;
    });
    await fs.rename(stagedDir, packageDir);
    if (hadPackage) await fs.rm(previous, { recursive: true, force: true });
  }

  async discard(stagedDir: string): Promise<void> {
    await fs.rm(stagedDir, { recursive: true, force: true });
  }

  private async download(entry: ExtensionCatalogEntry): Promise<Buffer> {
    try {
      return await downloadChecked(this.fetchUrl, {
        url: entry.packageUrl, sha256: entry.sha256, timeoutMs: EXTENSION_PACKAGE_DOWNLOAD_TIMEOUT_MS,
        label: `${entry.name} ${entry.version}`,
      });
    } catch (error) {
      if (error instanceof CheckedDownloadError && error.reason === "checksum") {
        throw new Error(`The download of ${entry.name} ${entry.version} does not match the signed list of extensions (SHA-256). Nothing was installed.`);
      }
      throw error;
    }
  }
}
