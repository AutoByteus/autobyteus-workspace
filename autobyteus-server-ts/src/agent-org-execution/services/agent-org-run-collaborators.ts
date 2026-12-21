import { buildInRunPlacements, type CollaboratorRootPort } from "../../agent-collaboration/collaborators/collaborator-root-port.js";
import type { AgentTeamAddress } from "../../agent-collaboration/domain/agent-team-address.js";
import type { CatalogDefinitionRef } from "../../agent-collaboration/collaborators/catalog-address-map.js";
import type { AgentOrgRunExecutionTreeSnapshot } from "../domain/agent-org-run-execution-tree.js";

/** Catalog facts of one Org tree: the Org, its direct Agents, mounted Teams and their Agents are in the run. */
export const agentOrgCollaboratorPortFor = (tree: AgentOrgRunExecutionTreeSnapshot): CollaboratorRootPort => {
  const configured: { ref: CatalogDefinitionRef; address: AgentTeamAddress }[] = [];
  const addresses = new Set<string>();
  for (const member of tree.rootOrg.members) {
    addresses.add(member.address);
    if ("agentRunId" in member) {
      configured.push({ ref: { kind: "agent", definitionId: member.agentDefinitionId }, address: member.address });
      continue;
    }
    configured.push({ ref: { kind: "agent_team", definitionId: member.teamDefinitionId }, address: member.address });
    member.members.forEach((agent) =>
      configured.push({ ref: { kind: "agent", definitionId: agent.agentDefinitionId }, address: agent.address }));
  }
  return Object.freeze({
    isApplicationBound: tree.applicationBinding !== null,
    launchBase: () => Object.freeze({ kind: "inherited" as const, launch: tree.rootOrg.defaultLaunchConfiguration }),
    // An Org is never a catalog candidate, so it has no own definition to exclude.
    ownDefinition: () => null,
    // An Org run is never delegated: it works on no Task, so step 2 reaches nothing.
    inRunPlacementsByDefinition: async () => buildInRunPlacements({ configured, configuredStep: 3, reached: [] }),
    addressesInUse: async () => addresses,
  });
};
