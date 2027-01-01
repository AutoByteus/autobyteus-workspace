import { AgentStatus } from '~/types/agent/AgentStatus';
import type { RunHistoryItem, RunHistoryWorkspaceGroup, TeamRunHistoryItem } from '~/stores/runHistoryTypes';

/** History rows for the Agent Builder's lists (autobyteus-927): runs started on its page and ordinary ones. */
export const FIXTURE_ROOT = '/fixture-ws';
const EARLIER = '2026-12-01T00:00:00.000Z';

export const historyAgentRun = (runId: string, overrides: Partial<RunHistoryItem> = {}): RunHistoryItem => ({
  runId, summary: runId, createdAt: EARLIER, lastActivityAt: EARLIER, status: AgentStatus.Offline, lastTurnFailed: false,
  isActive: false, shouldConnectStream: false, ...overrides,
});

export const historyTeamRun = (teamRunId: string, overrides: Partial<TeamRunHistoryItem> = {}): TeamRunHistoryItem => ({
  teamRunId, teamDefinitionId: 'creator', teamDefinitionName: 'Creator', coordinatorAddress: '/lead',
  workspaceRootPath: FIXTURE_ROOT, summary: teamRunId, createdAt: EARLIER, lastActivityAt: EARLIER, isActive: false,
  members: [{
    memberAddress: '/lead', displayName: 'Lead', agentRunId: `${teamRunId}-lead`, status: AgentStatus.Offline,
    lastTurnFailed: false, workspaceRootPath: FIXTURE_ROOT,
  }],
  rootTeam: {
    team_definition_id: 'creator', team_definition_name: 'Creator', team_run_id: teamRunId, coordinator_address: '/lead',
    members: [{
      kind: 'configured_agent', address: '/lead', agent_definition_id: 'lead', role: null, description: null,
      agent_run_id: `${teamRunId}-lead`, platform_agent_run_id: null,
      launch_configuration: {
        runtime_kind: 'AUTOBYTEUS', llm_model_identifier: 'model-x', llm_config: null, auto_execute_tools: false,
        workspace_root_path: FIXTURE_ROOT,
      },
    }],
  } as unknown as TeamRunHistoryItem['rootTeam'],
  ...overrides,
});

export const historyGroup = (agentRuns: RunHistoryItem[], teamRuns: TeamRunHistoryItem[]): RunHistoryWorkspaceGroup => ({
  workspaceRootPath: FIXTURE_ROOT,
  workspaceName: 'Fixture',
  agentDefinitions: agentRuns.length ? [{ agentDefinitionId: 'writer', agentName: 'Writer', runs: agentRuns }] : [],
  teamDefinitions: teamRuns.length ? [{ teamDefinitionId: 'creator', teamDefinitionName: 'Creator', runs: teamRuns }] : [],
});
