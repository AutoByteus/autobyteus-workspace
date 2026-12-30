import type { TeamTreeNode, WorkspaceHistoryWorkspaceNode } from '~/stores/runHistoryTypes';

/** The top-level runs under a workspace or Project row, folded or not. */
export const sectionRunIds = (node: WorkspaceHistoryWorkspaceNode, teams: readonly TeamTreeNode[]): string[] => [
  ...node.agents.flatMap((agent) => agent.runs.map((run) => run.runId)),
  ...teams.map((team) => team.teamRunId),
  ...(node.agentOrgDefinitions ?? []).flatMap((group) => group.runs.map((run) => run.rootRunId)),
];
