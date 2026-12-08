// autobyteus-581 sandboxes as released from v1.5.15-beta.5 until autobyteus-739 renamed them to computers. Frozen for
// `20261207_sandboxes_to_computers`: what the released code stored and labelled, never read by current code.

/** The released records file, relative to the app data folder: `{ "sandboxes": [ { sandboxId, … } ] }`. */
export const RELEASED_SANDBOX_RECORDS_FILE = "sandboxes/sandboxes.json";
/** The released folder of the records file and of each sandbox's result folders (`sandboxes/<sandboxId>/`). */
export const RELEASED_SANDBOXES_FOLDER = "sandboxes";
/** The released `.env` key of the sandbox image. */
export const RELEASED_SANDBOX_IMAGE_SETTING = "AUTOBYTEUS_SANDBOX_IMAGE";
/** The released Docker labels: which sandbox a container is, and which host node created it. */
export const RELEASED_SANDBOX_LABEL = "autobyteus.sandbox";
export const RELEASED_SANDBOX_HOST_LABEL = "autobyteus.sandbox.host";
/** The released container name of a sandbox. */
export const releasedSandboxContainerName = (sandboxId: string): string => `autobyteus-${sandboxId}`;
/** The released sandbox ID shape (`sbx_` and 10 hex digits). */
export const isReleasedSandboxId = (value: unknown): value is string => typeof value === "string" && /^sbx_[0-9a-f]{10}$/.test(value);

/** A peers.json row the released code marked as a sandbox node (`sandbox: true`, in every released row layout). */
export const isReleasedSandboxPeerRow = (row: unknown): boolean =>
  !!row && typeof row === "object" && !Array.isArray(row) && (row as Record<string, unknown>).sandbox === true;

/**
 * The released records file read strictly: JSON with a `sandboxes` list, or `null` when it is not (the released
 * reader would have treated it as empty). The IDs are those of the rows that carry a released sandbox ID; a row the
 * released reader would have left out names no container (its container is still found by its labels).
 */
export const releasedSandboxIdsOf = (raw: string): readonly string[] | null => {
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return null; }
  const rows = (value as { sandboxes?: unknown } | null)?.sandboxes;
  if (!value || typeof value !== "object" || Array.isArray(value) || !Array.isArray(rows)) return null;
  return rows.map((row) => (row as { sandboxId?: unknown } | null)?.sandboxId).filter(isReleasedSandboxId);
};
