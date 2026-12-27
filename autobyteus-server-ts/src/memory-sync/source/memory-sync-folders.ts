import type { MemorySyncFileKind } from "../shared/memory-sync-path-policy.js";

/**
 * The run folders Memory Sync copies, read at each scan: one entry per folder, with the kind its files are sent as.
 * A file's path below the folder is its path on the hub, so folders of the same kind join there. Memory Sync does not
 * know where the folders come from; the host gives them.
 */
export type MemorySyncFolders = () => readonly Readonly<{ kind: MemorySyncFileKind; rootDir: string }>[];

let processFolders: MemorySyncFolders | null = null;

/** A host that runs Memory Sync gives its process the folders before it serves. */
export const bindMemorySyncFolders = (folders: MemorySyncFolders | null): void => {
  processFolders = folders;
};

/** There is no default: a scan of a guessed folder would leave memory out without saying so. */
export const memorySyncFolders = (): MemorySyncFolders => {
  if (!processFolders) throw new Error("The Memory Sync folders are not bound.");
  return processFolders;
};
