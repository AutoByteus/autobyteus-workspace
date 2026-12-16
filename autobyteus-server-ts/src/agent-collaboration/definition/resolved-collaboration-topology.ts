import type { CollaborationHandoff } from "../domain/collaboration-handoff.js";
import type {
  ResolvedTeamDefinitionAgent,
  ResolvedFlatTeamDefinition,
} from "../../agent-team-definition/services/flat-team-definition-resolver.js";

type ResolvedAgentOrgDefinitionAgent = Readonly<{
  kind: "agent";
  memberName: string;
  agentDefinitionId: string;
  absolutePath: readonly string[];
}>;

type ResolvedAgentOrgDefinitionTeam = Readonly<{
  kind: "agent_team";
  memberName: string;
  teamDefinitionId: string;
  absolutePath: readonly string[];
  team: ResolvedFlatTeamDefinition;
}>;

export type ResolvedAgentOrgDefinitionMember =
  | ResolvedAgentOrgDefinitionAgent
  | ResolvedAgentOrgDefinitionTeam;

export type ResolvedAgentOrgDefinition = Readonly<{
  /** What collaboration reads of the Org definition: its name and its handoffs (the Org definition resolver supplies the definition). */
  definition: Readonly<{ name: string; handoffs: readonly CollaborationHandoff[] }>;
  definitionId: string;
  members: readonly ResolvedAgentOrgDefinitionMember[];
}>;

export type ResolvedCollaborationAgent =
  | ResolvedTeamDefinitionAgent
  | ResolvedAgentOrgDefinitionAgent;
