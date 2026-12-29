import { parseTeamLocalDefinitionId } from "../../agent-team-definition/utils/team-local-definition-id.js";
import {
  buildCanonicalApplicationId,
  parseCanonicalApplicationOwnedAgentId,
  parseCanonicalApplicationOwnedTeamId,
} from "./application-bundle-identity.js";

/** The bundled Team an Agent is local to, or null. */
const owningBundledTeam = (definitionId: string) => {
  const teamLocal = parseTeamLocalDefinitionId(definitionId);
  return teamLocal ? parseCanonicalApplicationOwnedTeamId(teamLocal.ownerTeamId) : null;
};

/**
 * The application an Agent or Team definition belongs to, or null: a bundled Agent, a bundled Team, or an Agent local
 * to a bundled Team. The definition ID says it, so no definition is read.
 */
export const applicationIdOfDefinition = (definitionId: string): string | null => {
  const owned = parseCanonicalApplicationOwnedAgentId(definitionId)
    ?? parseCanonicalApplicationOwnedTeamId(definitionId)
    ?? owningBundledTeam(definitionId);
  return owned ? buildCanonicalApplicationId(owned.packageId, owned.localApplicationId) : null;
};
