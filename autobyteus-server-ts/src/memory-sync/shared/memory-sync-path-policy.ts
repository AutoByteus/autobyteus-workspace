import path from "node:path";
import { WORKING_CONTEXT_MEDIA_FOLDER_NAME } from "autobyteus-ts/memory/store/memory-file-names.js";

export const MEMORY_SYNC_FILE_KINDS = ["agents", "agent_teams"] as const;
export type MemorySyncFileKind = (typeof MEMORY_SYNC_FILE_KINDS)[number];

const kindSet = new Set<string>(MEMORY_SYNC_FILE_KINDS);
const DISALLOWED_LEAF_SUFFIXES = [".tmp", ".partial", ".lock", ".swp", ".swx"];

export class MemorySyncPathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MemorySyncPathError";
  }
}

export const normalizeMemorySyncFileKind = (kind: string): MemorySyncFileKind => {
  const normalized = String(kind ?? "").trim();
  if (!kindSet.has(normalized)) {
    throw new MemorySyncPathError(`Unsupported memory sync file kind: ${kind}`);
  }
  return normalized as MemorySyncFileKind;
};

export const normalizeMemorySyncRelativePath = (relativePath: string): string => {
  const raw = String(relativePath ?? "").trim();
  if (!raw) {
    throw new MemorySyncPathError("relativePath is required.");
  }
  if (raw.includes("\0")) {
    throw new MemorySyncPathError("relativePath must not contain null bytes.");
  }
  if (path.isAbsolute(raw) || /^[A-Za-z]:[\\/]/.test(raw)) {
    throw new MemorySyncPathError("relativePath must not be absolute.");
  }

  const slashPath = raw.replace(/\\+/g, "/");
  const segments = slashPath.split("/").filter((segment) => segment.length > 0);
  if (segments.length === 0) {
    throw new MemorySyncPathError("relativePath is required.");
  }
  for (const segment of segments) {
    if (segment === "." || segment === "..") {
      throw new MemorySyncPathError("relativePath must not contain '.' or '..' segments.");
    }
  }
  return segments.join("/");
};

export const toMemorySyncFileKey = (kind: MemorySyncFileKind, relativePath: string): string =>
  `${normalizeMemorySyncFileKind(kind)}/${normalizeMemorySyncRelativePath(relativePath)}`;

export const resolveUnderRoot = (rootDir: string, ...segments: string[]): string => {
  const root = path.resolve(rootDir);
  const candidate = path.resolve(root, ...segments);
  if (candidate !== root && !candidate.startsWith(`${root}${path.sep}`)) {
    throw new MemorySyncPathError("Resolved path escapes the memory sync root.");
  }
  return candidate;
};

export const resolveKindRelativePathUnderRoot = (
  rootDir: string,
  kind: MemorySyncFileKind,
  relativePath: string,
): string => {
  const normalizedKind = normalizeMemorySyncFileKind(kind);
  const normalizedRelativePath = normalizeMemorySyncRelativePath(relativePath);
  return resolveUnderRoot(rootDir, normalizedKind, ...normalizedRelativePath.split("/"));
};

/**
 * autobyteus-587 (DEC-007): an agent's files received from another node live in its folder's `received_files/`. They are
 * copies of another node's files, not the run's memory, so Memory Sync never exports them (the message lines that name
 * them still sync). The scanner checks every entry, folders too, so the whole folder is skipped.
 */
const RECEIVED_FILES_FOLDER = "received_files";

/**
 * anthropic-thinking-prefix-binding (REQ-006, DEC-004): the media a native run keeps for its history
 * (`working_context_media/`: copies of the screenshots and pictures its messages show) stays on this node, as the
 * files themselves always did: Memory Sync exports the message lines that name them, never the files. Excluded by name,
 * like `received_files`, so the whole folder is skipped.
 */
const EXCLUDED_FOLDERS: ReadonlySet<string> = new Set([RECEIVED_FILES_FOLDER, WORKING_CONTEXT_MEDIA_FOLDER_NAME]);

/** Whether the scanner leaves out this entry (a file, or a folder with everything in it). */
export const shouldExcludeMemorySyncLeaf = (leafName: string): boolean => {
  const normalized = String(leafName ?? "").trim();
  if (!normalized) {
    return true;
  }
  if (normalized === ".DS_Store" || EXCLUDED_FOLDERS.has(normalized)) {
    return true;
  }
  return DISALLOWED_LEAF_SUFFIXES.some((suffix) => normalized.endsWith(suffix));
};
