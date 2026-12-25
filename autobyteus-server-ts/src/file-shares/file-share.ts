import path from "node:path";

/**
 * What the server core knows about file shares (autobyteus-834): their names and paths, as the `shared-file-system`
 * extension tells them, and the path rules that follow. This folder imports only `node:` modules.
 */

/** A share's identity: the node that stores the folder, and the share's name. */
export type SharedFolderRef = Readonly<{ nodeId: string; name: string }>;

/** This computer's own share. */
const OWN_SHARE_STATES = ["starting", "ok", "diskAway", "notAllowed", "folderGone"] as const;
/** A share connected from another computer. */
const CONNECTED_SHARE_STATES = [
  "connecting", "connected", "unreachable", "off", "diskAway", "notAllowedThere", "notAllowedHere", "ended",
] as const;
export type FileShareState = typeof OWN_SHARE_STATES[number] | typeof CONNECTED_SHARE_STATES[number];

/**
 * A share of this computer: `from` is the storage computer, or null for its own share, whose real folder is `folder`.
 * `path` is where it is used on every computer.
 */
export type KnownShare = Readonly<{
  from: Readonly<{ nodeId: string; name: string }> | null;
  name: string;
  path: string;
  folder: string | null;
}>;

export type FileShare = KnownShare & Readonly<{ state: FileShareState }>;

/** `skillLinksDir` is a folder of this computer in the shared location, for the skill links of workspaces in shares. */
export type KnownShareList = Readonly<{ skillLinksDir: string | null; shares: readonly KnownShare[] }>;
export type SharesAnswer = Readonly<{ skillLinksDir: string; shares: readonly FileShare[] }>;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const absolute = (value: unknown): value is string => text(value) && path.isAbsolute(value);

const knownShareOf = (value: unknown): KnownShare | null => {
  if (!isRecord(value)) return null;
  const { from, name, folder } = value;
  if (!text(name) || name.includes("/") || !absolute(value.path) || !(folder === null || absolute(folder))) return null;
  if (from !== null && !(isRecord(from) && text(from.nodeId) && text(from.name))) return null;
  return Object.freeze({
    from: from === null ? null : Object.freeze({ nodeId: (from as { nodeId: string }).nodeId, name: (from as { name: string }).name }),
    name, path: path.normalize(value.path), folder: folder === null ? null : path.normalize(folder),
  });
};

const fileShareOf = (value: unknown): FileShare | null => {
  const known = knownShareOf(value);
  if (!known) return null;
  const { state } = value as { state?: unknown };
  const states: readonly string[] = known.from ? CONNECTED_SHARE_STATES : OWN_SHARE_STATES;
  return typeof state === "string" && states.includes(state) ? Object.freeze({ ...known, state: state as FileShareState }) : null;
};

const listOf = <T>(value: unknown, read: (entry: unknown) => T | null): T[] | null => {
  if (!Array.isArray(value)) return null;
  const entries = value.map(read);
  return entries.some((entry) => entry === null) ? null : entries as T[];
};

/** The extension's `shares` answer, read strictly: null when any part of it is not as the contract says. */
export const readSharesAnswer = (value: unknown): SharesAnswer | null => {
  if (!isRecord(value) || !absolute(value.skillLinksDir)) return null;
  const shares = listOf(value.shares, fileShareOf);
  return shares && Object.freeze({ skillLinksDir: path.normalize(value.skillLinksDir), shares: Object.freeze(shares) });
};

/** The stored list; null when it is not one. */
export const readKnownShareList = (value: unknown): KnownShareList | null => {
  if (!isRecord(value) || !(value.skillLinksDir === null || absolute(value.skillLinksDir))) return null;
  const shares = listOf(value.shares, knownShareOf);
  return shares && Object.freeze({ skillLinksDir: value.skillLinksDir, shares: Object.freeze(shares) });
};

/** Where `candidate` lies in `root`, with `/`: empty for the root itself, null outside it. No link is resolved. */
export const pathInside = (root: string, candidate: string): string | null => {
  const relative = path.relative(root, candidate);
  if (relative === "..") return null;
  if (relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return null;
  return relative.split(path.sep).join("/");
};

/** A file's path inside a share, as another node names it: never one that could lead out of the share. */
export const isShareRelativePath = (value: string): boolean =>
  value.length > 0 && !value.startsWith("/") && !value.includes("\\") && !value.includes("\0")
  && value.split("/").every((part) => part !== "..");
