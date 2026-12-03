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
 * Unpacks the bytes of a `.tar.gz` into `targetDir`, which it creates. It owns the temporary archive file for both
 * installers: written next to `targetDir` as `<targetDir>.tar.gz` and deleted whatever the outcome. Only files and
 * folders inside `targetDir` are taken: a link, a device, an absolute path or a `..` path refuses the whole archive.
 * Nothing in the archive runs.
 */
export const unpackPackageArchive = async (bytes: Buffer, targetDir: string): Promise<void> => {
  const archiveFile = `${targetDir}.tar.gz`;
  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(archiveFile, bytes);
  let refused: string | null = null;
  try {
    try {
      await extract({
        file: archiveFile,
        cwd: targetDir,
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
  } finally {
    await fs.rm(archiveFile, { force: true });
  }
};
