import type { AgentTeamAddress } from "../../agent-collaboration/domain/agent-team-address.js";
import type { ConfiguredAgentExecutionNode } from "../../agent-team-execution/domain/team-run-execution-tree.js";
import type { TeamRunPhysicalScope } from "../../agent-team-execution/domain/team-run-physical-scope.js";

/** Physical TeamRun directory lineage. It is deliberately not a logical topology path. */
export type AgentMemoryScope = TeamRunPhysicalScope;

export type StandaloneAgentMemoryLocation = {
  kind: "standalone";
  agentRunId: string;
  memoryDir: string;
};

export type TeamMemberAgentMemoryLocation = AgentMemoryScope & {
  kind: "team_member";
  memberAddress: AgentTeamAddress;
  agentRunId: string;
  configuredPlacement: ConfiguredAgentExecutionNode | null;
  memoryDir: string;
};

export type AgentOrgMemberAgentMemoryLocation = {
  kind: "agent_org_member";
  orgRunId: string;
  ancestorTeamRunIds: readonly string[];
  memberAddress: AgentTeamAddress;
  agentRunId: string;
  configuredPlacement: ConfiguredAgentExecutionNode | null;
  memoryDir: string;
};

export type AgentMemoryLocation =
  | StandaloneAgentMemoryLocation
  | TeamMemberAgentMemoryLocation
  | AgentOrgMemberAgentMemoryLocation;

/** An agent's memory places for one of its runs; null where nothing is there. */
export type AgentMemoryPaths = Readonly<{
  /** The list of all the agent's runs in the run's memory home. */
  episodicCatalog: string | null;
  /** The agent's semantic memory folder in the run's memory home. */
  semanticMemoryFolder: string | null;
  /** This run's Work Journal folder. */
  workJournalFolder: string | null;
}>;
