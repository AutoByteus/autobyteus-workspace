import { AgentStatus } from '~/types/agent/AgentStatus';
import type { RunHistoryTeamExecutionRow, TeamTreeNode } from '~/stores/runHistoryTypes';
import { displayedTeamStatus, resolveTeamStatus, type TeamStatus } from '~/utils/workspaceTeamAggregateStatus';
import { useRunStatusStore } from '~/stores/runStatusStore';
import { useAgentContextsStore } from '~/stores/agentContextsStore';

/**
 * What the row of a run shows of its state: a Team's or Org's status over its own agents, and the running background
 * tasks. Read by the Workspaces tree, the Runs view, the phone's list and the Agent Builder's rows. It lives with the
 * stores it reads, so a store can ask it without importing from the components (autobyteus-927).
 */

/** The Agent rows among `rows` (a Team row counts through its own Agent rows). */
const agentRowsOf = (rows: readonly RunHistoryTeamExecutionRow[]) => rows.flatMap((row) => {
  if (row.memberKind !== 'agent') return [];
  return [row.kind === 'stable_member' ? row.row : row];
});

/**
 * The status of one delegated Team row in a Team run's rows (Teams are flat, so a Team run's
 * configured rows are Agents): every Agent row beneath it by depth, collapsed or not. Closed
 * task rows are not in `executionRows`.
 */
export const teamBranchStatus = (
  rows: readonly RunHistoryTeamExecutionRow[],
  teamRow: RunHistoryTeamExecutionRow,
  runAlive: boolean,
): TeamStatus => {
  if (teamRow.memberKind !== 'agent_team') return AgentStatus.Offline;
  const teamIndex = rows.findIndex(
    (row) => row === teamRow || row.rowKey === teamRow.rowKey,
  );
  if (teamIndex < 0) return AgentStatus.Offline;

  let end = teamIndex + 1;
  while (end < rows.length && rows[end]!.depth > teamRow.depth) end += 1;
  const agents = agentRowsOf(rows.slice(teamIndex + 1, end));
  // A member that is offline with its latest failure open makes the Team read Error (the Team rule over the members' shown
  // statuses, autobyteus-83); the Team's liveness (`runAlive`) reads the raw statuses.
  return displayedTeamStatus(resolveTeamStatus(agents.map((agent) => agent.currentStatus), runAlive), agents.some((agent) => agent.lastTurnFailed));
};

/** A Team or Org run's shown status: its root's own state with the Team rule over its members' shown statuses. */
const displayedRootRunStatus = (ref: { kind: 'agent_team' | 'agent_org'; runId: string }): TeamStatus => {
  const state = useRunStatusStore().runStateOf(ref);
  const status = state?.status ?? AgentStatus.Offline;
  // Error when a member (a unit) is offline with its failure open (autobyteus-83); `initializing` reads as working.
  return displayedTeamStatus((status === 'initializing' ? AgentStatus.Running : status) as TeamStatus, state?.lastTurnFailed ?? false);
};

/**
 * The status of a Team run's row: the team run's own status, computed by its root from its own agents (autobyteus-461
 * SR-086 G-A4), never folded here; offline until its node answered. The run is held by the list that shows it.
 */
export const teamRunStatus = (team: Pick<TeamTreeNode, 'teamRunId'>): TeamStatus => displayedRootRunStatus({ kind: 'agent_team', runId: team.teamRunId });

/**
 * What an Org run's row shows over its units (autobyteus-83 DEC-021): the same Team rule over the Org run's own state, which its
 * root answers from its units. The row reads Error when a unit is offline with its failure open and none is working, live or
 * stopped; a working unit keeps it Running. Otherwise the row shows its liveness (Running or Stopped) as before.
 */
export const agentOrgRunShowsError = (orgRunId: string): boolean =>
  displayedRootRunStatus({ kind: 'agent_org', runId: orgRunId }) === AgentStatus.Error;

/** The status of a Team group row: the highest status among its runs. */
export const teamDefinitionGroupStatus = (runs: readonly TeamTreeNode[]): TeamStatus =>
  resolveTeamStatus(runs.map(teamRunStatus), true);

/** A Team run's running background tasks: its own agents' sum, as its root's node answers it (autobyteus-448). */
export const teamRunBackgroundTasks = (team: Pick<TeamTreeNode, 'teamRunId'>): number =>
  useRunStatusStore().runStateOf({ kind: 'agent_team', runId: team.teamRunId })?.backgroundTasksRunning ?? 0;

/** A Team group row's running background tasks: the sum over its runs. */
export const teamDefinitionGroupBackgroundTasks = (runs: readonly TeamTreeNode[]): number =>
  runs.reduce((sum, team) => sum + teamRunBackgroundTasks(team), 0);

/**
 * A listed agent run's running background tasks (autobyteus-448), from where its row's status comes: its live context in
 * this window (the agent's stream); a run without one shows its stored status and has none to show.
 */
export const agentRunBackgroundTasks = (agentRunId: string): number =>
  useAgentContextsStore().getRun(agentRunId)?.state.backgroundTasksRunning ?? 0;
