import { AgentStatus } from '~/types/agent/AgentStatus';
import type { RunNavigationEffect } from '~/services/agentStreaming/agentStreamMutationEffects';
import type { RunHistoryTeamExecutionRow, TeamTreeNode, WorkspaceHistoryWorkspaceNode } from './runHistoryTypes';
import {
  runHistoryExecutionRowIndexKey,
  runHistoryMemberIndexKey,
  type RunHistoryNavigationProjectionState,
} from './runHistoryNavigationProjection';

export type RunNavigationTarget =
  | { kind: 'standalone'; runId: string; currentStatus: AgentStatus; summary?: string }
  | {
      kind: 'team_member';
      teamRunId: string;
      agentRunId: string;
      currentStatus: AgentStatus;
      summary?: string;
    }
  | { kind: 'team_run'; teamRunId: string; isActive: boolean };

export type TaskExecutionRowPresentationChange =
  | { field: 'DISPLAY_NAME'; value: string }
  | { field: 'CURRENT_STATUS'; value: AgentStatus | string | null };

const statusIsActive = (status: AgentStatus | string | null): boolean =>
  status !== AgentStatus.Offline && status !== AgentStatus.Error;

/**
 * Whether a run's node told a later activity than its row shows, in a later minute (autobyteus-688 C-8: the node tells
 * it at most once a minute; the row's time never moves back).
 */
export const isLaterRunActivity = (shown: string, told: string): boolean => {
  const shownTime = Date.parse(shown);
  const toldTime = Date.parse(told);
  if (!Number.isFinite(toldTime)) return false;
  return !Number.isFinite(shownTime) || Math.floor(toldTime / 60_000) > Math.floor(shownTime / 60_000);
};

const replaceTeam = (
  state: RunHistoryNavigationProjectionState,
  team: TeamTreeNode,
): RunHistoryNavigationProjectionState => {
  const index = state.teamIndexById[team.teamRunId];
  if (!index) return state;
  const teamNodes = [...state.teamNodes];
  teamNodes[index.index] = team;
  const workspaceRows = [...(state.teamNodesByWorkspaceRoot[index.workspaceRootPath] ?? [])];
  workspaceRows[index.workspaceIndex] = team;
  return {
    ...state,
    teamNodes,
    teamNodesByWorkspaceRoot: {
      ...state.teamNodesByWorkspaceRoot,
      [index.workspaceRootPath]: workspaceRows,
    },
  };
};

const patchStandalone = (
  state: RunHistoryNavigationProjectionState,
  target: Extract<RunNavigationTarget, { kind: 'standalone' }>,
): RunHistoryNavigationProjectionState => {
  const run = standaloneRowOf(state, target.runId);
  if (!run) return state;
  // A history row's stored title wins over the live first user message (SR-004).
  const hasStoredTitle = run.source === 'history' && run.summary.trim().length > 0;
  return replaceStandalone(state, target.runId, {
    ...run,
    currentStatus: target.currentStatus,
    isActive: statusIsActive(target.currentStatus),
    ...(target.summary === undefined || hasStoredTitle ? {} : { summary: target.summary }),
  });
};

const standaloneRowOf = (state: RunHistoryNavigationProjectionState, runId: string) => {
  const index = state.runIndexById[runId];
  return index ? state.workspaceNodes[index.workspaceIndex]?.agents[index.agentIndex]?.runs[index.runIndex] ?? null : null;
};

const replaceStandalone = (
  state: RunHistoryNavigationProjectionState,
  runId: string,
  candidate: NonNullable<ReturnType<typeof standaloneRowOf>>,
): RunHistoryNavigationProjectionState => {
  const index = state.runIndexById[runId]!;
  const workspace = state.workspaceNodes[index.workspaceIndex]!;
  const agent = workspace.agents[index.agentIndex]!;
  if (JSON.stringify(candidate) === JSON.stringify(agent.runs[index.runIndex])) return state;
  const runs = [...agent.runs];
  runs[index.runIndex] = candidate;
  const agents = [...workspace.agents];
  agents[index.agentIndex] = { ...agent, runs };
  const workspaceNodes: WorkspaceHistoryWorkspaceNode[] = [...state.workspaceNodes];
  workspaceNodes[index.workspaceIndex] = { ...workspace, agents };
  return { ...state, workspaceNodes };
};

const patchExecutionRowStatus = (
  row: RunHistoryTeamExecutionRow,
  currentStatus: AgentStatus | string | null,
): RunHistoryTeamExecutionRow => row.kind === 'delegated_run'
  ? { ...row, currentStatus }
  : {
      ...row,
      row: {
        ...row.row,
        currentStatus: currentStatus as AgentStatus | null,
        isActive: statusIsActive(currentStatus),
      },
    };

const patchTeamMember = (
  state: RunHistoryNavigationProjectionState,
  target: Extract<RunNavigationTarget, { kind: 'team_member' }>,
): RunHistoryNavigationProjectionState => {
  const teamIndex = state.teamIndexById[target.teamRunId];
  if (!teamIndex) return state;
  const team = state.teamNodes[teamIndex.index];
  if (!team) return state;
  const rowIndex = state.memberIndexByIdentity[
    runHistoryMemberIndexKey(target.teamRunId, target.agentRunId)
  ];
  const row = rowIndex === undefined ? null : team.executionRows[rowIndex] ?? null;
  const nextRow = row ? patchExecutionRowStatus(row, target.currentStatus) : null;
  const rowChanged = Boolean(row && nextRow && JSON.stringify(nextRow) !== JSON.stringify(row));
  // A history row's stored title wins over a member's live first message, as for an Agent run (SR-004).
  const summaryChanged = !team.titleStored && target.summary !== undefined && target.summary !== team.summary;
  if (!rowChanged && !summaryChanged) return state;
  const executionRows = rowChanged ? [...team.executionRows] : team.executionRows;
  if (rowChanged && rowIndex !== undefined && nextRow) executionRows[rowIndex] = nextRow;
  return replaceTeam(state, {
    ...team,
    executionRows,
    ...(summaryChanged ? { summary: target.summary! } : {}),
  });
};

const patchTeamRun = (
  state: RunHistoryNavigationProjectionState,
  target: Extract<RunNavigationTarget, { kind: 'team_run' }>,
): RunHistoryNavigationProjectionState => {
  const teamIndex = state.teamIndexById[target.teamRunId];
  const team = teamIndex ? state.teamNodes[teamIndex.index] : null;
  if (!team || team.isActive === target.isActive) return state;
  return replaceTeam(state, { ...team, isActive: target.isActive });
};

/**
 * Patches one run's row in place. A status change of a standalone run the projection does not list (its folder left
 * the Workspaces view, as a draft-only folder does: workspace-tree-vs-chooser DS-004) asks for a full rebuild instead,
 * so the rule can list the folder with its first sent message (VIS-017).
 */
export const applyRunNavigationEffectToProjection = (
  state: RunHistoryNavigationProjectionState,
  target: RunNavigationTarget,
  effect: RunNavigationEffect,
): { state: RunHistoryNavigationProjectionState; changed: boolean; rebuild?: true } => {
  if (effect.kind === 'NONE') return { state, changed: false };
  if (target.kind === 'standalone' && !state.runIndexById[target.runId]) {
    return { state, changed: false, rebuild: true };
  }
  const next = target.kind === 'standalone'
    ? patchStandalone(state, target)
    : target.kind === 'team_member'
      ? patchTeamMember(state, target)
      : patchTeamRun(state, target);
  return { state: next, changed: next !== state };
};

/**
 * A listed run's last activity, as its node told it (`lastActivityAt` on `/ws/run-status`, autobyteus-688 C-8): its row
 * keeps the later of its own time and the told one, by minute. An Agent run's row or a Team's; an Org's row is its
 * history item (the store's).
 */
export const applyRunActivityToProjection = (
  state: RunHistoryNavigationProjectionState,
  run: Readonly<{ kind: 'agent' | 'agent_team'; runId: string }>,
  lastActivityAt: string,
): { state: RunHistoryNavigationProjectionState; changed: boolean } => {
  if (run.kind === 'agent') {
    const row = standaloneRowOf(state, run.runId);
    if (!row || !isLaterRunActivity(row.lastActivityAt, lastActivityAt)) return { state, changed: false };
    const next = replaceStandalone(state, run.runId, { ...row, lastActivityAt });
    return { state: next, changed: next !== state };
  }
  const teamIndex = state.teamIndexById[run.runId];
  const team = teamIndex ? state.teamNodes[teamIndex.index] : null;
  if (!team || !isLaterRunActivity(team.lastActivityAt, lastActivityAt)) return { state, changed: false };
  return { state: replaceTeam(state, { ...team, lastActivityAt }), changed: true };
};

export const applyTaskExecutionRowPresentationToProjection = (
  state: RunHistoryNavigationProjectionState,
  teamRunId: string,
  rowKey: string,
  changes: readonly TaskExecutionRowPresentationChange[],
): { state: RunHistoryNavigationProjectionState; changed: boolean } => {
  const teamIndex = state.teamIndexById[teamRunId];
  const team = teamIndex ? state.teamNodes[teamIndex.index] : null;
  const rowIndex = state.memberIndexByIdentity[runHistoryExecutionRowIndexKey(teamRunId, rowKey)];
  const current = team && rowIndex !== undefined ? team.executionRows[rowIndex] : null;
  if (!team || rowIndex === undefined || !current) return { state, changed: false };
  let row = current;
  for (const change of changes) {
    row = change.field === 'DISPLAY_NAME'
      ? { ...row, displayName: change.value }
      : patchExecutionRowStatus(row, change.value);
  }
  if (JSON.stringify(row) === JSON.stringify(current)) return { state, changed: false };
  const executionRows = [...team.executionRows];
  executionRows[rowIndex] = row;
  const next = replaceTeam(state, { ...team, executionRows });
  return { state: next, changed: next !== state };
};
