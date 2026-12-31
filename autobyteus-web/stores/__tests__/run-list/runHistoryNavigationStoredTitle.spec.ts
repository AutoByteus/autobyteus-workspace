import { describe, expect, it } from 'vitest';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { applyRunNavigationEffectToProjection } from '../../runHistoryNavigationPatches';
import { buildRunHistoryNavigationProjection } from '../../runHistoryNavigationProjection';
import { FIXTURE_ROOT, historyGroup, historyTeamRun } from '~/test-support/agentBuilderHistoryFixtures';

const projectionWithHistoryRun = (summary: string) => buildRunHistoryNavigationProjection({
  workspaceGroups: [{
    workspaceRootPath: '/workspace-a',
    workspaceName: 'Workspace A',
    teamDefinitions: [],
    agentDefinitions: [{
      agentDefinitionId: 'agent-a',
      agentName: 'Agent A',
      runs: [{
        runId: 'run-a',
        summary,
        createdAt: '2026-07-01T10:00:00.000Z', lastActivityAt: '2026-07-01T10:00:00.000Z',
        status: AgentStatus.Idle, lastTurnFailed: false,
        isActive: true,
      }],
    }],
  }],
  agentAvatarByDefinitionId: {},
  allWorkspaces: [{ workspaceId: 'workspace-a', workspaceRootPath: '/workspace-a', name: 'Workspace A' }],
  workspacesById: {},
  agentContexts: new Map(),
  teamContexts: [],
  agentOrgHistory: [],
});

const submitLocally = (summary: string) => {
  const result = applyRunNavigationEffectToProjection(projectionWithHistoryRun(summary), {
    kind: 'standalone',
    runId: 'run-a',
    currentStatus: AgentStatus.Running,
    summary: 'You have a new task from Planner on node alpha. Task: Write the report',
  }, { kind: 'PRESENTATION' });
  return result.state.workspaceNodes[0]?.agents[0]?.runs[0];
};

describe('a local submission on a history row with a stored title', () => {
  it('keeps the stored title and still applies the status (its time is the node\'s, autobyteus-688 C-8)', () => {
    expect(submitLocally('Write the report')).toMatchObject({
      summary: 'Write the report',
      currentStatus: AgentStatus.Running,
    });
  });

  it('fills a history row that has no stored title yet', () => {
    expect(submitLocally('')).toMatchObject({
      summary: 'You have a new task from Planner on node alpha. Task: Write the report',
    });
  });
});

// autobyteus-927: a Team run started with a subject is titled with it; a member's message must not replace that.
describe('a member\'s message in a Team run row with a stored title', () => {
  const afterMemberMessage = (storedTitle: string) => {
    const projection = buildRunHistoryNavigationProjection({
      workspaceGroups: [historyGroup([], [historyTeamRun('team-a', { summary: storedTitle })])],
      agentAvatarByDefinitionId: {},
      allWorkspaces: [{ workspaceId: 'fixture-ws', workspaceRootPath: FIXTURE_ROOT, name: 'Fixture' }],
      workspacesById: {},
      agentContexts: new Map(),
      teamContexts: [],
      agentOrgHistory: [],
    });
    return applyRunNavigationEffectToProjection(projection, {
      kind: 'team_member',
      teamRunId: 'team-a',
      agentRunId: 'team-a-lead',
      currentStatus: AgentStatus.Running,
      summary: 'Please check the new version',
    }, { kind: 'PRESENTATION' }).state.teamNodes[0]!.summary;
  };

  it('keeps the stored title', () => {
    expect(afterMemberMessage('Documentation Writer')).toBe('Documentation Writer');
  });

  it('takes the message while the row has no stored title', () => {
    expect(afterMemberMessage('')).toBe('Please check the new version');
  });
});
