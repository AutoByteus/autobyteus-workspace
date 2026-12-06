import { createHash } from "node:crypto";
import path from "node:path";

/*
 * Frozen copy (autobyteus-732): the released ID of a filesystem workspace in `workspaces.json`, from
 * `workspaces/workspace-registry-store.ts` (`buildFilesystemWorkspaceId`) and `workspaces/workspace-path-utils.ts`
 * (`canonicalizeWorkspaceRootPath`).
 */

const trimTrailingSeparators = (value: string): string => {
  const parsedRoot = path.parse(value).root;
  if (value === parsedRoot) return value;
  return value.replace(/[\\/]+$/, "");
};

export const canonicalizeReleasedWorkspaceRootPath = (input: string): string => {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("workspaceRootPath cannot be empty.");
  return trimTrailingSeparators(path.normalize(path.resolve(trimmed)));
};

export const releasedFilesystemWorkspaceId = (rootPath: string): string =>
  `agent_ws_${createHash("sha256").update(canonicalizeReleasedWorkspaceRootPath(rootPath)).digest("hex")}`;
