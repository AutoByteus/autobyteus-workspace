import fs from "node:fs/promises";
import path from "node:path";
import { ApplicationPackageError, errorMessage } from "../application-package-error.js";
import { APPLICATION_PACKAGE_MAX_BYTES } from "../installers/application-package-archive-installer.js";
import { validateApplicationPackageRoot } from "../utils/application-package-root-summary.js";

/** What lies at the path someone wants to install from: an application folder, or a package file. */
type ApplicationImportPath = Readonly<{ kind: "folder" | "file"; path: string }>;

const PACKAGE_FILE_NAME = /\.(tar\.gz|tgz)$/;

const refused = (message: string): ApplicationPackageError => new ApplicationPackageError("APPLICATION_PACKAGE_REFUSED", message);

/** Why a path could not be looked at or opened, in words for the person who typed it. */
const cannotRead = (resolved: string, error: unknown): ApplicationPackageError => {
  const { code } = error as NodeJS.ErrnoException;
  if (code === "EACCES" || code === "EPERM") return refused(`AutoByteus is not allowed to read ${resolved}.`);
  return refused(`AutoByteus cannot read ${resolved}: ${errorMessage(error)}`);
};

const statOf = async (resolved: string) => {
  try {
    return await fs.stat(resolved);
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    if (code === "ENOENT" || code === "ENOTDIR") throw refused(`There is no file or folder at ${resolved} on this node.`);
    throw cannotRead(resolved, error);
  }
};

/**
 * Says whether the text is a path AutoByteus can install from, and what lies there: a folder, or a `.tar.gz` / `.tgz`
 * file of at most 100 MiB. It opens what it found and closes it again without reading the content, since `stat` alone
 * does not show that a path is unreadable. Opening comes after the kind, name and size checks: opening a pipe would
 * wait. Links are followed. It does not ask for consent and does not say what a package must contain.
 */
export const resolveApplicationImportPath = async (source: string): Promise<ApplicationImportPath> => {
  if (!path.isAbsolute(source)) {
    throw refused("Enter an absolute path on this node, for example /home/me/app.tar.gz.");
  }
  const resolved = path.resolve(source);
  const stats = await statOf(resolved);
  const isFolder = stats.isDirectory();
  if (!isFolder) {
    const name = path.basename(resolved);
    if (!stats.isFile() || !PACKAGE_FILE_NAME.test(name)) {
      throw refused(`${name} is not a .tar.gz file. Enter the path of a .tar.gz application file or of an application folder.`);
    }
    if (stats.size > APPLICATION_PACKAGE_MAX_BYTES) {
      throw refused(`${name} is larger than ${APPLICATION_PACKAGE_MAX_BYTES / (1024 * 1024)} MiB.`);
    }
  }
  try {
    const opened = isFolder ? await fs.opendir(resolved) : await fs.open(resolved, "r");
    await opened.close();
  } catch (error) {
    throw cannotRead(resolved, error);
  }
  return { kind: isFolder ? "folder" : "file", path: resolved };
};

/**
 * Refuses a folder AutoByteus cannot read an application package from: it is gone, may not be read, or has no readable
 * `applications/`. The catalog scan reads such a folder as a package without applications, so whoever takes a package
 * from its folder again asks this first.
 */
export const requireApplicationPackageFolder = async (packageRoot: string): Promise<void> => {
  await resolveApplicationImportPath(packageRoot);
  validateApplicationPackageRoot(packageRoot);
  await resolveApplicationImportPath(path.join(packageRoot, "applications"));
};
