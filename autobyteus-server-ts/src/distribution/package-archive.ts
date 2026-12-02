import fs from "node:fs/promises";
import { extract } from "tar";

const isSafeEntryPath = (entryPath: string): boolean => {
  const normalized = entryPath.replace(/\\/g, "/");
  return Boolean(normalized)
    && !normalized.startsWith("/")
    && !/^[a-zA-Z]:/.test(normalized)
    && !normalized.split("/").some((part) => part === "..");
};

const describe = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * Unpacks a `.tar.gz` into `target`, which it creates. Only files and folders inside `target` are taken: a link, a
 * device, an absolute path or a `..` path refuses the whole archive. Nothing in the archive runs.
 */
export const unpackPackageArchive = async (archiveFile: string, target: string): Promise<void> => {
  await fs.mkdir(target, { recursive: true });
  let refused: string | null = null;
  try {
    await extract({
      file: archiveFile,
      cwd: target,
      strict: true,
      filter: (entryPath, entry) => {
        const type = (entry as { type?: string }).type;
        if (!isSafeEntryPath(entryPath) || (type !== "File" && type !== "Directory")) {
          refused ??= entryPath;
          return false;
        }
        return true;
      },
    });
  } catch (error) {
    throw new Error(`The package could not be unpacked: ${describe(error)}`);
  }
  if (refused !== null) throw new Error(`The package holds an entry it may not have: ${refused}`);
};
