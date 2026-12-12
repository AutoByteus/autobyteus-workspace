import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useRunStatusStore } from '~/stores/runStatusStore';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type {
  RunHistoryStableExecutionRow,
  RunHistoryTeamExecutionRow,
  RunHistoryDelegatedRunRow,
  TeamMemberTreeRow,
  TeamTreeNode,
} from '~/stores/runHistoryTypes';
import {
  teamBranchStatus,
  teamDefinitionGroupStatus,
  teamRunStatus,
} from '../workspaceHistoryTeamBranchStatus';

const memberTreeRow = (
  kind: TeamMemberTreeRow['kind'],
  key: string,
  status: AgentStatus | null,
): TeamMemberTreeRow => ({
  teamRunId: 'root-team-run',
  kind,
  memberAddress: `/${key}`,
  displayName: key,
  agentRunId: kind === 'agent' ? `${key}-run` : null,
  teamRunIdForNode: kind === 'agent_team' ? `${key}-team-run` : null,
  workspaceRootPath: '/workspace',
  summary: 'Summary',
  lastActivityAt: '2026-08-29T00:00:00.000Z',
  currentStatus: status, lastTurnFailed: false,
  isActive: status !== AgentStatus.Offline,
  deleteLifecycle: 'READY',
  children: [],
});

const stableAgentRow = (
  key: string,
  depth: number,
  status: AgentStatus | null,
): RunHistoryStableExecutionRow => ({
  kind: 'stable_member',
  rowKey: `agent:${key}`,
  teamRunId: 'root-team-run',
  memberAddress: `/${key}`,
  agentRunId: `${key}-run`,
  teamRunIdForNode: null,
  memberKind: 'agent',
  displayName: key,
  depth,
  hasChildren: false,
  row: memberTreeRow('agent', key, status),
});

const taskAgentRow = (
  key: string,
  depth: number,
  status: AgentStatus | string | null,
  delegatedRunKind: RunHistoryDelegatedRunRow['delegatedRunKind'] = 'task_agent',
): RunHistoryDelegatedRunRow => ({
  kind: 'delegated_run',
  delegatedRunKind,
  rowKey: `task-agent:${key}`,
  teamRunId: 'root-team-run',
  memberAddress: `/${key}`,
  agentRunId: `${key}-run`,
  teamRunIdForNode: null,
  memberKind: 'agent',
  displayName: key,
  currentStatus: status, lastTurnFailed: false,
  delegatedBy: null,
  depth,
  hasChildren: false,
});

const taskTeamRow = (
  key: string,
  depth: number,
  status: AgentStatus | string | null,
): RunHistoryDelegatedRunRow => ({
  kind: 'delegated_run',
  delegatedRunKind: 'task_team',
  rowKey: `task-team:${key}`,
  teamRunId: 'root-team-run',
  memberAddress: `/${key}`,
  agentRunId: null,
  teamRunIdForNode: `${key}-team-run`,
  memberKind: 'agent_team',
  displayName: key,
  currentStatus: status, lastTurnFailed: false,
  delegatedBy: null,
  depth,
  hasChildren: true,
});



/** delegated-team-aggregate-status REQ-001/002/003/005, AC-002..004/007/009. */
describe('teamBranchStatus', () => {
  it.each([
    [[AgentStatus.Running, AgentStatus.Idle], AgentStatus.Running],
    [[AgentStatus.Initializing, AgentStatus.Error, AgentStatus.Idle], AgentStatus.Running],
    [[AgentStatus.Error, AgentStatus.Idle, AgentStatus.Offline], AgentStatus.Error],
    [[AgentStatus.Idle, AgentStatus.Offline], AgentStatus.Idle],
    [[AgentStatus.Offline, null, 'unexpected'], AgentStatus.Offline],
  ] as const)('applies the universal rule to descendant Agent statuses %j', (statuses, expected) => {
    const team = taskTeamRow('team-a', 0, null);
    const rows: RunHistoryTeamExecutionRow[] = [
      team,
      ...statuses.map((status, index) => taskAgentRow(`agent-${index}`, 1, status)),
    ];

    expect(teamBranchStatus(rows, team, true)).toBe(expected);
  });

  it.each(
    [
      [AgentStatus.Offline, AgentStatus.Offline],
      [AgentStatus.Idle, AgentStatus.Idle],
      [AgentStatus.Error, AgentStatus.Error],
      [AgentStatus.Initializing, AgentStatus.Running],
      [AgentStatus.Running, AgentStatus.Running],
    ].flatMap(([left, leftTeam], leftRank, statuses) => statuses.map(([right, rightTeam], rightRank) => ({
      left,
      right,
      expected: leftRank >= rightRank ? leftTeam : rightTeam,
    }))),
  )('selects $expected over the pair $left + $right', ({ left, right, expected }) => {
    const team = taskTeamRow('pair-team', 0, null);
    const rows: RunHistoryTeamExecutionRow[] = [
      team,
      taskAgentRow('left-agent', 1, left, 'task_team_child'),
      taskAgentRow('right-agent', 1, right),
    ];

    expect(teamBranchStatus(rows, team, true)).toBe(expected);
  });

  it('is offline for empty descendants, non-Team targets and a stopped run', () => {
    const team = taskTeamRow('empty-team', 0, null);
    const agent = taskAgentRow('member', 1, AgentStatus.Running, 'task_team_child');
    const absentTeam = taskTeamRow('absent-team', 0, null);

    expect(teamBranchStatus([team], team, true)).toBe(AgentStatus.Offline);
    expect(teamBranchStatus([agent], agent, true)).toBe(AgentStatus.Offline);
    expect(teamBranchStatus([team], absentTeam, true)).toBe(AgentStatus.Offline);
    expect(teamBranchStatus([team, agent], team, false)).toBe(AgentStatus.Offline);
  });

  it('gives delegated (transient) Team rows the same status from their own subtree', () => {
    const delegated = taskTeamRow('delegated-team', 0, null);
    const innerDelegated = taskTeamRow('inner-delegated-team', 1, null);
    const rows: RunHistoryTeamExecutionRow[] = [
      delegated,
      taskAgentRow('coordinator', 1, AgentStatus.Idle, 'task_team_child'),
      innerDelegated,
      taskAgentRow('inner-member', 2, AgentStatus.Running, 'task_team_child'),
      taskAgentRow('outside', 0, AgentStatus.Error),
    ];

    expect(teamBranchStatus(rows, delegated, true)).toBe(AgentStatus.Running);
    expect(teamBranchStatus(rows, innerDelegated, true)).toBe(AgentStatus.Running);
    expect(teamBranchStatus(rows, delegated, false)).toBe(AgentStatus.Offline);
  });

  it('includes recursive task-scoped Agent kinds (a task Team delegated inside a task Team) while isolating ancestors, containers, and sibling Teams', () => {
    const outsideAncestor = stableAgentRow('outside-ancestor', 0, AgentStatus.Running);
    const teamA = taskTeamRow('team-a', 0, null);
    const innerTeam = taskTeamRow('inner-delegated-team', 1, null);
    const teamB = taskTeamRow('team-b', 0, null);
    const rows: RunHistoryTeamExecutionRow[] = [
      outsideAncestor,
      teamA,
      taskAgentRow('team-a-member', 1, AgentStatus.Idle, 'task_team_child'),
      innerTeam,
      taskAgentRow('inner-offline-member', 2, AgentStatus.Offline, 'task_team_child'),
      taskTeamRow('innermost-delegated-team', 2, AgentStatus.Running),
      taskAgentRow('innermost-member', 3, AgentStatus.Error, 'task_team_child'),
      teamB,
      taskAgentRow('sibling-running-agent', 1, AgentStatus.Running),
    ];

    expect(teamBranchStatus(rows, innerTeam, true)).toBe(AgentStatus.Error);
    expect(teamBranchStatus(rows, teamA, true)).toBe(AgentStatus.Error);
    expect(teamBranchStatus(rows, teamB, true)).toBe(AgentStatus.Running);
  });
});

/** delegated-team-aggregate-status REQ-001..004, AC-002/007/008 (TEAMS run and group rows). */
describe('teamRunStatus and teamDefinitionGroupStatus (SR-086 G-A4)', () => {
  beforeEach(() => setActivePinia(createPinia()));
  const answer = (runs: Record<string, string>) => useRunStatusStore().apply({ type: 'RUN_STATUS_SNAPSHOT', payload: {
    runs: Object.entries(runs).map(([runId, status]) => ({ kind: 'agent_team' as const, runId, answer: 'ok' as const, lastActivityAt: null, node: null, status: status as never, backgroundTasksRunning: 0, lastTurnFailed: false, agents: [] })) } });

  it('reads a run\'s own status as its root computed it, never its rows; offline until its node answered', () => {
    expect(teamRunStatus({ teamRunId: 'idle-run' })).toBe(AgentStatus.Offline);
    answer({ 'idle-run': 'idle', 'busy-run': 'initializing', 'stopped-run': 'offline' });
    expect(teamRunStatus({ teamRunId: 'idle-run' })).toBe(AgentStatus.Idle);
    expect(teamRunStatus({ teamRunId: 'busy-run' })).toBe(AgentStatus.Running);
    expect(teamRunStatus({ teamRunId: 'stopped-run' })).toBe(AgentStatus.Offline);
  });

  it('reads a group as the highest status among its runs', () => {
    answer({ 'idle-run': 'idle', 'busy-run': 'running', 'stopped-run': 'offline' });
    const runs = (...ids: string[]) => ids.map((teamRunId) => ({ teamRunId }) as TeamTreeNode);
    expect(teamDefinitionGroupStatus(runs('stopped-run', 'idle-run', 'busy-run'))).toBe(AgentStatus.Running);
    expect(teamDefinitionGroupStatus(runs('stopped-run', 'idle-run'))).toBe(AgentStatus.Idle);
    expect(teamDefinitionGroupStatus(runs('stopped-run'))).toBe(AgentStatus.Offline);
    expect(teamDefinitionGroupStatus([])).toBe(AgentStatus.Offline);
  });
});

/** autobyteus-83 SR-008: a Team row follows the Team rule over its members' shown statuses (Error ranks above idle and offline, below running). */
describe('a Team with a member whose latest turn failed (autobyteus-83 SR-008)', () => {
  beforeEach(() => setActivePinia(createPinia()));
  const failedAgent = (key: string, depth: number, status: AgentStatus) => ({ ...taskAgentRow(key, depth, status, 'task_team_child'), lastTurnFailed: true });

  it('teamBranchStatus reads Error for an offline failed member, in a stopped and a live branch alike', () => {
    const team = taskTeamRow('team-a', 0, null);
    const stopped: RunHistoryTeamExecutionRow[] = [team, failedAgent('lead', 1, AgentStatus.Offline), taskAgentRow('dev', 1, AgentStatus.Offline, 'task_team_child')];
    expect(teamBranchStatus(stopped, team, true)).toBe(AgentStatus.Error);
    const live: RunHistoryTeamExecutionRow[] = [team, failedAgent('lead', 1, AgentStatus.Offline), taskAgentRow('dev', 1, AgentStatus.Idle, 'task_team_child')];
    expect(teamBranchStatus(live, team, true)).toBe(AgentStatus.Error);
  });

  it('busy ranks first, and a Team with no failed member keeps its own word', () => {
    const team = taskTeamRow('team-a', 0, null);
    const busy: RunHistoryTeamExecutionRow[] = [team, failedAgent('lead', 1, AgentStatus.Offline), taskAgentRow('dev', 1, AgentStatus.Running, 'task_team_child')];
    expect(teamBranchStatus(busy, team, true)).toBe(AgentStatus.Running);
    const quiet: RunHistoryTeamExecutionRow[] = [team, taskAgentRow('lead', 1, AgentStatus.Offline, 'task_team_child')];
    expect(teamBranchStatus(quiet, team, true)).toBe(AgentStatus.Offline);
  });

  it('a stable member row\'s flag counts the same way', () => {
    const team = taskTeamRow('team-a', 0, null);
    const stable = stableAgentRow('lead', 1, AgentStatus.Offline);
    const rows: RunHistoryTeamExecutionRow[] = [team, { ...stable, row: { ...stable.row, lastTurnFailed: true } }];
    expect(teamBranchStatus(rows, team, true)).toBe(AgentStatus.Error);
  });

  it('teamRunStatus reads the Team\'s own flag from the feed: Error when stopped or idle with a failed member, and the group row follows', () => {
    const tell = (runId: string, status: string, lastTurnFailed: boolean) => useRunStatusStore().apply({ type: 'RUN_STATE_CHANGED', payload: {
      kind: 'agent_team', runId, answer: 'ok', lastActivityAt: null, node: null, status: status as never, backgroundTasksRunning: 0, lastTurnFailed } });
    tell('stopped-failed', 'offline', true);
    tell('idle-failed', 'idle', true);
    tell('busy-failed', 'running', true);
    tell('stopped-clean', 'offline', false);
    expect(teamRunStatus({ teamRunId: 'stopped-failed' })).toBe(AgentStatus.Error);
    expect(teamRunStatus({ teamRunId: 'idle-failed' })).toBe(AgentStatus.Error);
    expect(teamRunStatus({ teamRunId: 'busy-failed' })).toBe(AgentStatus.Running);
    expect(teamRunStatus({ teamRunId: 'stopped-clean' })).toBe(AgentStatus.Offline);
    const runs = (...ids: string[]) => ids.map((teamRunId) => ({ teamRunId }) as TeamTreeNode);
    expect(teamDefinitionGroupStatus(runs('stopped-clean', 'stopped-failed'))).toBe(AgentStatus.Error);
  });
});
