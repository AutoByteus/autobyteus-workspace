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

/** A publish (C-J, SR-025): `leftover` is why the earlier package's folder could not be deleted after it, else null. */
export type PackageSwap = Readonly<{ leftover: string | null }>;

/** A published package's log line, with its leftover as a warning: the swap succeeded; the next one deletes it first. */
export const withLeftover = (line: string, swap: PackageSwap): string =>
  swap.leftover === null ? line : `${line}; the earlier package's folder could not be deleted: ${swap.leftover}`;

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
    await unpackPackageArchive(bytes, stagedDir);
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
   * so the node never has two half packages. A refused publish puts the earlier package back, then throws (naming both
   * errors when that fails too); an earlier package's folder that cannot be deleted after it is only the `leftover`.
   */
  async swapIn(stagedDir: string, packageDir: string): Promise<PackageSwap> {
    const previous = `${packageDir}.old`;
    await fs.rm(previous, { recursive: true, force: true });
    const hadPackage = await fs.rename(packageDir, previous).then(() => true, (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return false;
      throw error;
    });
    try {
      await fs.rename(stagedDir, packageDir);
    } catch (error) {
      if (hadPackage) {
        await fs.rename(previous, packageDir).catch((restore: unknown) => {
          throw new Error(`${errorMessage(error)}; the earlier package could not be put back either: ${errorMessage(restore)}`);
        });
      }
      throw error;
    }
    if (!hadPackage) return { leftover: null };
    return fs.rm(previous, { recursive: true, force: true }).then(() => ({ leftover: null }), (error: unknown) => ({ leftover: errorMessage(error) }));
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
