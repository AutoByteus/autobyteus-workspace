/*
 * Frozen copy (autobyteus-978): which application an Agent or Team definition ID belongs to, as released:
 * `application-bundles/utils/application-of-definition.ts` with the ID formats of `application-bundle-identity.ts` and
 * `agent-team-definition/utils/team-local-definition-id.ts`. A later change of those formats does not change what this
 * migration reads in data written before it.
 */

const APPLICATION_ID_PREFIX = "bundle-app__";
const AGENT_ID_PREFIX = "bundle-agent__";
const TEAM_ID_PREFIX = "bundle-team__";
const TEAM_LOCAL_AGENT_ID_PREFIX = "team-local-agent:";
const PART_DELIMITER = "__";

const toHex = (value: string): string => Buffer.from(value.trim(), "utf-8").toString("hex");

type Owner = Readonly<{ packageId: string; localApplicationId: string }>;

/** The package and application of a bundled Agent's or Team's ID, or null. */
const bundledOwner = (value: string, prefix: string): Owner | null => {
  const normalized = value.trim();
  if (!normalized.startsWith(prefix)) return null;
  const parts = normalized.slice(prefix.length).split(PART_DELIMITER);
  if (parts.length !== 3 || parts.some((part) => !part)) return null;
  const [packageId, localApplicationId] = parts.map((part) => Buffer.from(part, "hex").toString("utf-8"));
  return packageId!.trim() && localApplicationId!.trim() ? { packageId: packageId!, localApplicationId: localApplicationId! } : null;
};

const decodedSegment = (value: string): string | null => {
  try {
    const decoded = decodeURIComponent(value).trim();
    return decoded && decoded !== "." && decoded !== ".." && !decoded.includes("/") && !decoded.includes("\\") ? decoded : null;
  } catch {
    return null;
  }
};

/** The Team an Agent is local to: `team-local-agent:<team>:<agent>`, or null. */
const owningTeamId = (value: string): string | null => {
  const normalized = value.trim();
  if (!normalized.startsWith(TEAM_LOCAL_AGENT_ID_PREFIX)) return null;
  const parts = normalized.slice(TEAM_LOCAL_AGENT_ID_PREFIX.length).split(":");
  if (parts.length !== 2) return null;
  const [teamId, agentId] = parts.map(decodedSegment);
  return teamId && agentId ? teamId : null;
};

/** The application an Agent or Team definition belongs to (its canonical ID), or null. */
export const releasedApplicationIdOfDefinition = (definitionId: string): string | null => {
  const teamId = owningTeamId(definitionId);
  const owner = bundledOwner(definitionId, AGENT_ID_PREFIX)
    ?? bundledOwner(definitionId, TEAM_ID_PREFIX)
    ?? (teamId ? bundledOwner(teamId, TEAM_ID_PREFIX) : null);
  return owner ? `${APPLICATION_ID_PREFIX}${toHex(owner.packageId)}${PART_DELIMITER}${toHex(owner.localApplicationId)}` : null;
};

/** How the folder name of an application's definition begins, also when it is shortened. */
export const APPLICATION_DEFINITION_FOLDER_PREFIXES: readonly string[] = Object.freeze(
  [AGENT_ID_PREFIX, TEAM_ID_PREFIX, `${TEAM_LOCAL_AGENT_ID_PREFIX}${TEAM_ID_PREFIX}`].map((prefix) => encodeURIComponent(prefix)),
);
