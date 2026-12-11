// Computers as released from autobyteus-739/752 until autobyteus-770 moved them into the Computer Engine. Frozen for
// `20261211_remove_docker_desktop_computers`: what the released code stored and labelled in Docker Desktop, never read
// by current code.

/** The released records file, relative to the app data folder: `{ "computers": [ { computerId, … } ] }`. */
export const RELEASED_COMPUTER_RECORDS_FILE = "computers/computers.json";
/** The node identity file the released computers were labelled from (`{ nodeId, createdAt }`). */
export const RELEASED_NODE_IDENTITY_FILE = "remote-access/node-identity.json";
/** The released Docker labels: which computer a container is, and which host node created it. */
export const RELEASED_COMPUTER_LABEL = "autobyteus.computer";
export const RELEASED_COMPUTER_HOST_LABEL = "autobyteus.computer.host";
/** The released container name of a computer. */
export const releasedComputerContainerName = (computerId: string): string => `autobyteus-${computerId}`;
/** The released computer ID shape (`cmp_` and 10 hex digits). */
export const isReleasedComputerId = (value: unknown): value is string => typeof value === "string" && /^cmp_[0-9a-f]{10}$/.test(value);

/**
 * The released records file read strictly: JSON with a `computers` list, or `null` when it is not. The IDs are those of
 * the rows that carry a released computer ID (a row without one names no container; its container is found by labels).
 */
export const releasedComputerIdsOf = (raw: string): readonly string[] | null => {
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return null; }
  const rows = (value as { computers?: unknown } | null)?.computers;
  if (!value || typeof value !== "object" || Array.isArray(value) || !Array.isArray(rows)) return null;
  return rows.map((row) => (row as { computerId?: unknown } | null)?.computerId).filter(isReleasedComputerId);
};
