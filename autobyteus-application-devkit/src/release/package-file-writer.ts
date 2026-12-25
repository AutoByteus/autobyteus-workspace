import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { create, list } from 'tar';

/** The package file's limit in the listing contract (C-2): what AutoByteus downloads, or reads at a path on the node. */
const MAX_PACKAGE_FILE_BYTES = 100 * 1024 * 1024;
const RELEASE_VERSION = /^\d+\.\d+\.\d+$/;

/** The version `release` names the package file with: `package.json` `version`, which must be `x.y.z`. */
export const readReleaseVersion = async (projectRoot: string): Promise<string> => {
  const packageJsonPath = path.join(path.resolve(projectRoot), 'package.json');
  let version: unknown;
  try {
    version = (JSON.parse(await fs.readFile(packageJsonPath, 'utf8')) as { version?: unknown }).version;
  } catch (error) {
    throw new Error(`Cannot read ${packageJsonPath}: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (typeof version !== 'string' || !RELEASE_VERSION.test(version)) {
    throw new Error(`release needs package.json "version" as x.y.z; found ${JSON.stringify(version ?? null)}.`);
  }
  return version;
};

/** `<app-id>-<version>.tar.gz`. */
export const packageFileName = (applicationId: string, version: string): string => `${applicationId}-${version}.tar.gz`;

const isSafeEntryPath = (entryPath: string): boolean => {
  const normalized = entryPath.replace(/\\/g, '/');
  return Boolean(normalized) && !normalized.startsWith('/') && !normalized.split('/').some((part) => part === '..');
};

/** The first entry the listing contract does not allow (C-2: files and folders only, no absolute or `..` path). */
const findRefusedEntry = async (file: string): Promise<string | null> => {
  let refused: string | null = null;
  await list({
    file,
    onReadEntry: (entry) => {
      if (refused === null && (!isSafeEntryPath(entry.path) || (entry.type !== 'File' && entry.type !== 'Directory'))) {
        refused = `${entry.path} (${entry.type})`;
      }
    },
  });
  return refused;
};

/**
 * Writes the package file: a gzip tar of the pack output root in the listing contract's layout (C-2), written to
 * `.<name>.partial` beside `filePath`, checked (at most 100 MiB; files and folders only), then renamed. A refused file
 * is removed, so a failed release leaves no package file.
 */
export const writePackageFile = async (input: {
  packageRoot: string;
  filePath: string;
}): Promise<{ filePath: string; bytes: number; sha256: string }> => {
  const filePath = path.resolve(input.filePath);
  const partialPath = path.join(path.dirname(filePath), `.${path.basename(filePath)}.partial`);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  try {
    const entries = (await fs.readdir(input.packageRoot)).sort();
    await create({ gzip: true, file: partialPath, cwd: input.packageRoot, portable: true }, entries);
    const bytes = await fs.readFile(partialPath);
    if (bytes.length > MAX_PACKAGE_FILE_BYTES) {
      throw new Error(`The package file is ${bytes.length} bytes; a listed package may be at most 100 MiB.`);
    }
    const refused = await findRefusedEntry(partialPath);
    if (refused !== null) {
      throw new Error(`The package holds an entry a package file may not have: ${refused}. Only files and folders are allowed.`);
    }
    await fs.rename(partialPath, filePath);
    return { filePath, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
  } finally {
    await fs.rm(partialPath, { force: true });
  }
};
