import { describe, expect, it } from 'vitest';
import { nextTick, reactive, ref } from 'vue';
import { useWorkspaceHistoryTreeState } from '../../useWorkspaceHistoryTreeState';
import { AgentStatus } from '~/types/agent/AgentStatus';

const flushReactiveUpdates = async () => {
  await nextTick();
  await Promise.resolve();
  await nextTick();
};

const workspaceIdForRoot = (workspaceRootPath: string): string =>
  workspaceRootPath === '/ws/a' ? 'workspace-a' : 'workspace-b';

const buildAgentWorkspace = (workspaceRootPath = '/ws/a', runId = 'run-1') => ({
  stableKey: `workspace:${workspaceRootPath}`,
  workspaceId: workspaceIdForRoot(workspaceRootPath),
  workspaceRootPath,
  workspaceName: workspaceRootPath === '/ws/a' ? 'Workspace A' : 'Workspace B',
  agents: [
    {
      agentDefinitionId: workspaceRootPath === '/ws/a' ? 'agent-def-1' : 'agent-def-2',
      agentName: workspaceRootPath === '/ws/a' ? 'Agent One' : 'Agent Two',
      agentAvatarUrl: null,
      runs: [
        {
          runId,
          summary: 'Run summary',
          lastActivityAt: '2026-01-01T00:00:00.000Z',
          currentStatus: AgentStatus.Idle,
          lastKnownStatus: 'IDLE',
          isActive: false,
          source: 'history',
          isDraft: false,
        },
      ],
    },
  ],
  agentOrgDefinitions: [],
});

const buildTeamNode = (teamRunId = 'team-1') => ({
  teamRunId,
  teamDefinitionId: 'team-def-1',
  teamDefinitionName: 'Team Alpha',
  workspaceRootPath: '/ws/a',
  summary: 'Team summary',
  lastActivityAt: '2026-01-01T01:00:00.000Z',
  lastKnownStatus: 'IDLE',
  isActive: false,
  deleteLifecycle: 'READY',
  focusedAgentRunId: 'solution-designer-run',
  rootTeam: {
    teamRunId,
    kind: 'agent_team',
    memberAddress: '/',
    displayName: 'Team Alpha',
    teamDefinitionId: 'team-def-1',
    teamRunIdForNode: teamRunId,
    coordinatorAddress: '/solution_designer',
    workspaceRootPath: null,
    summary: 'Team summary',
    lastActivityAt: '2026-01-01T01:00:00.000Z',
    currentStatus: null,
    isActive: false,
    deleteLifecycle: 'READY',
    children: [],
  },
  members: [],
  executionRows: [],
});

const buildTeamHistoryWorkspace = (teamRunId = 'team-1') => ({
  workspaceRootPath: '/ws/a',
  workspaceName: 'Workspace A',
  agentDefinitions: [],
  teamDefinitions: [
    {
      teamDefinitionId: 'team-def-1',
      teamDefinitionName: 'Team Alpha',
      runs: [
        {
          teamRunId,
          teamDefinitionId: 'team-def-1',
          teamDefinitionName: 'Team Alpha',
        },
      ],
    },
  ],
});

const buildReactiveHarness = () => {
  const state = reactive({
    selectedRunId: null as string | null,
    selectedTeamRunId: null as string | null,
    workspaceGroups: [] as any[],
    nodes: [] as any[],
    teams: [] as any[],
    navigationTopologyRevision: 0,
  });
  const selectionStore = reactive({
    selectedType: null as string | null,
    selectedRunId: null as string | null,
  });
  const selectedAgentOrg = ref<Readonly<{
    rootRunId: string;
    focusAddress: string | null;
  }> | null>(null);
  const runHistoryStore = {
    get selectedRunId() {
      return state.selectedRunId;
    },
    get selectedTeamRunId() {
      return state.selectedTeamRunId;
    },
    get workspaceGroups() {
      return state.workspaceGroups;
    },
    get navigationTopologyRevision() {
      return state.navigationTopologyRevision;
    },
    getTreeNodes: () => state.nodes,
    getTeamNodes: (workspaceRootPath?: string) => {
      if (!workspaceRootPath) {
        return state.teams;
      }
      return state.teams.filter((team) => team.workspaceRootPath === workspaceRootPath);
    },
    getAgentNavigationAncestry: (runId: string) => {
      for (const workspace of state.nodes) {
        const agent = workspace.agents.find((candidate: any) =>
          candidate.runs.some((run: any) => run.runId === runId));
        if (agent) {
          return {
            workspaceId: workspace.stableKey,
            agentDefinitionId: agent.agentDefinitionId,
          };
        }
      }
      return null;
    },
    getTeamNavigationAncestry: (teamRunId: string) => {
      const team = state.teams.find((candidate) => candidate.teamRunId === teamRunId);
      if (!team) return null;
      const workspace = state.nodes.find((candidate) =>
        candidate.workspaceRootPath === team.workspaceRootPath);
      return workspace ? {
        workspaceId: workspace.stableKey,
        teamDefinitionGroupKey: team.teamDefinitionId,
      } : null;
    },
    getTeamMemberNavigationAncestorRowKeys: (teamRunId: string, agentRunId: string) => {
      const team = state.teams.find((candidate) => candidate.teamRunId === teamRunId);
      const targetIndex = team?.executionRows.findIndex(
        (row: any) => row.agentRunId === agentRunId,
      ) ?? -1;
      if (!team || targetIndex < 0) return [];
      const ancestorRowKeys: string[] = [];
      let expectedDepth = team.executionRows[targetIndex].depth - 1;
      for (let index = targetIndex - 1; index >= 0 && expectedDepth >= 0; index -= 1) {
        const row = team.executionRows[index];
        if (row.depth !== expectedDepth || !row.hasChildren) continue;
        ancestorRowKeys.unshift(row.rowKey);
        expectedDepth -= 1;
      }
      return ancestorRowKeys;
    },
    getAgentOrgNavigationAncestry: (rootRunId: string) => {
      for (const workspace of state.nodes) {
        for (const definition of workspace.agentOrgDefinitions ?? []) {
          if (definition.runs.some((run: any) => run.rootRunId === rootRunId)) {
            return {
              workspaceId: workspace.stableKey,
              definitionId: definition.definitionId,
              teamAddresses: ['/software'],
            };
          }
        }
      }
      return null;
    },
  };

  return {
    state,
    selectionStore,
    selectedAgentOrg,
    treeState: useWorkspaceHistoryTreeState({
      runHistoryStore,
      selectionStore,
      selectedAgentOrg,
    }),
  };
};

describe('useWorkspaceHistoryTreeState', () => {
  it('defaults workspaces, agent groups, team-definition groups, and team runs to collapsed', () => {
    const { state, treeState } = buildReactiveHarness();
    state.nodes = [buildAgentWorkspace()];
    state.teams = [buildTeamNode()];
    state.workspaceGroups = [buildTeamHistoryWorkspace()];

    expect(treeState.isWorkspaceExpanded('workspace:/ws/a')).toBe(false);
    expect(treeState.isAgentExpanded('workspace:/ws/a', 'agent-def-1')).toBe(false);
    expect(treeState.isTeamDefinitionExpanded('workspace:/ws/a', 'team-def-1')).toBe(false);
    expect(treeState.isTeamExpanded('team-1')).toBe(false);

    treeState.toggleWorkspace('workspace:/ws/a');

    expect(treeState.isWorkspaceExpanded('workspace:/ws/a')).toBe(true);
    expect(treeState.isAgentExpanded('workspace:/ws/a', 'agent-def-1')).toBe(false);
    expect(treeState.isTeamDefinitionExpanded('workspace:/ws/a', 'team-def-1')).toBe(false);
  });

  it('prunes the expansion of a folder that leaves the list, so it comes back collapsed (workspace-tree-vs-chooser DS-004)', async () => {
    const { state, treeState } = buildReactiveHarness();
    state.nodes = [buildAgentWorkspace()];
    state.teams = [buildTeamNode()];
    state.workspaceGroups = [buildTeamHistoryWorkspace()];
    await flushReactiveUpdates();

    treeState.toggleWorkspace('workspace:/ws/a');
    treeState.toggleAgent('workspace:/ws/a', 'agent-def-1');
    treeState.toggleTeamDefinition('workspace:/ws/a', 'team-def-1');

    expect(treeState.isWorkspaceExpanded('workspace:/ws/a')).toBe(true);
    expect(treeState.isAgentExpanded('workspace:/ws/a', 'agent-def-1')).toBe(true);
    expect(treeState.isTeamDefinitionExpanded('workspace:/ws/a', 'team-def-1')).toBe(true);

    // Removed in the chooser, or its last run archived: the folder leaves the node list.
    state.nodes = [];
    await flushReactiveUpdates();
    state.nodes = [buildAgentWorkspace()];
    await flushReactiveUpdates();

    expect(treeState.isWorkspaceExpanded('workspace:/ws/a')).toBe(false);
    expect(treeState.isAgentExpanded('workspace:/ws/a', 'agent-def-1')).toBe(false);
    expect(treeState.isTeamDefinitionExpanded('workspace:/ws/a', 'team-def-1')).toBe(false);
  });

  it('reveals only the selected agent run ancestry', async () => {
    const { state, selectionStore, treeState } = buildReactiveHarness();
    state.nodes = [
      buildAgentWorkspace('/ws/a', 'run-1'),
      buildAgentWorkspace('/ws/b', 'run-2'),
    ];
    selectionStore.selectedType = 'agent';
    selectionStore.selectedRunId = 'run-1';

    await flushReactiveUpdates();

    expect(treeState.isWorkspaceExpanded('workspace:/ws/a')).toBe(true);
    expect(treeState.isAgentExpanded('workspace:/ws/a', 'agent-def-1')).toBe(true);
    expect(treeState.isWorkspaceExpanded('workspace:/ws/b')).toBe(false);
    expect(treeState.isAgentExpanded('workspace:/ws/b', 'agent-def-2')).toBe(false);
  });

  it('reveals selected team ancestry from the run-history store selected team source', async () => {
    const { state, treeState } = buildReactiveHarness();
    state.nodes = [
      {
        stableKey: 'workspace:/ws/a',
        workspaceId: 'workspace-a',
        workspaceRootPath: '/ws/a',
        workspaceName: 'Workspace A',
        agents: [],
        agentOrgDefinitions: [],
      },
    ];
    state.teams = [buildTeamNode('team-1')];
    state.workspaceGroups = [buildTeamHistoryWorkspace('team-1')];
    state.selectedTeamRunId = 'team-1';

    await flushReactiveUpdates();

    expect(treeState.isWorkspaceExpanded('workspace:/ws/a')).toBe(true);
    expect(treeState.isTeamDefinitionExpanded('workspace:/ws/a', 'team-def-1')).toBe(true);
    expect(treeState.isTeamExpanded('team-1')).toBe(true);
  });

  it('keeps selected reveal pending until matching data becomes available', async () => {
    const { state, selectionStore, treeState } = buildReactiveHarness();
    selectionStore.selectedType = 'agent';
    selectionStore.selectedRunId = 'run-1';

    await flushReactiveUpdates();

    expect(treeState.isWorkspaceExpanded('workspace:/ws/a')).toBe(false);
    expect(treeState.isAgentExpanded('workspace:/ws/a', 'agent-def-1')).toBe(false);

    state.nodes = [buildAgentWorkspace('/ws/a', 'run-1')];
    state.navigationTopologyRevision += 1;
    await flushReactiveUpdates();

    expect(treeState.isWorkspaceExpanded('workspace:/ws/a')).toBe(true);
    expect(treeState.isAgentExpanded('workspace:/ws/a', 'agent-def-1')).toBe(true);
  });

  it('does not re-open an already revealed selected path after manual collapse and quiet refresh', async () => {
    const { state, selectionStore, treeState } = buildReactiveHarness();
    state.nodes = [buildAgentWorkspace('/ws/a', 'run-1')];
    selectionStore.selectedType = 'agent';
    selectionStore.selectedRunId = 'run-1';

    await flushReactiveUpdates();
    expect(treeState.isAgentExpanded('workspace:/ws/a', 'agent-def-1')).toBe(true);

    treeState.toggleAgent('workspace:/ws/a', 'agent-def-1');
    expect(treeState.isAgentExpanded('workspace:/ws/a', 'agent-def-1')).toBe(false);

    state.nodes = [buildAgentWorkspace('/ws/a', 'run-1')];
    await flushReactiveUpdates();

    expect(treeState.isAgentExpanded('workspace:/ws/a', 'agent-def-1')).toBe(false);
  });

  it('expands exact member ancestors from the cached navigation index', () => {
    const { state, treeState } = buildReactiveHarness();
    state.teams = [{
      ...buildTeamNode('team-1'),
      executionRows: [
        { rowKey: 'team:build-squad', memberAddress: '/BuildSquad', agentRunId: null, depth: 0, hasChildren: true },
        { rowKey: 'agent:reviewer-run', memberAddress: '/BuildSquad/reviewer', agentRunId: 'reviewer-run', depth: 1, hasChildren: true },
        { rowKey: 'task-agent:task-agent-run-1', memberAddress: '/BuildSquad/reviewer', agentRunId: 'task-agent-run-1', depth: 2, hasChildren: false },
      ],
    }];

    expect(treeState.expandTeamMemberAncestors(
      'workspace:/ws/a',
      'team-1',
      'task-agent-run-1',
    )).toBe(true);
    expect(treeState.isTeamMemberExpanded('workspace:/ws/a', 'team-1', 'team:build-squad')).toBe(true);
    expect(treeState.isTeamMemberExpanded('workspace:/ws/a', 'team-1', 'agent:reviewer-run')).toBe(true);
  });

  // collapsed-left-panel-expand-keeps-run (REQ-003, D-5): a Team's focused member inside a delegated
  // task Team is shown when the panel appears, however the member was opened.
  describe('focused member ancestry in the Team reveal', () => {
    const workspaceNode = {
      stableKey: 'workspace:/ws/a',
      workspaceId: 'workspace-a',
      workspaceRootPath: '/ws/a',
      workspaceName: 'Workspace A',
      agents: [],
      agentOrgDefinitions: [],
    };
    const delegatedRows = [
      { rowKey: 'agent:lead-run', memberAddress: '/lead', agentRunId: 'lead-run', depth: 0, hasChildren: false },
      { rowKey: 'team:post', memberAddress: '/post', agentRunId: null, depth: 0, hasChildren: true },
      { rowKey: 'agent:colorist-run', memberAddress: '/post/colorist', agentRunId: 'colorist-run', depth: 1, hasChildren: false },
    ];
    const teamFocusedOn = (focusedAgentRunId: string, executionRows: unknown[] = delegatedRows) => ({
      ...buildTeamNode('team-1'),
      focusedAgentRunId,
      executionRows,
    });
    const harnessWithTeam = (team: unknown) => {
      const harness = buildReactiveHarness();
      harness.state.nodes = [workspaceNode];
      harness.state.workspaceGroups = [buildTeamHistoryWorkspace('team-1')];
      harness.state.teams = [team];
      harness.selectionStore.selectedType = 'team';
      harness.selectionStore.selectedRunId = 'team-1';
      return harness;
    };
    const taskTeamOpen = (treeState: ReturnType<typeof buildReactiveHarness>['treeState']) =>
      treeState.isTeamMemberExpanded('workspace:/ws/a', 'team-1', 'team:post');

    it('opens the delegated task-Team rows down to the focused member', async () => {
      const { treeState } = harnessWithTeam(teamFocusedOn('colorist-run'));
      await flushReactiveUpdates();

      expect(treeState.isWorkspaceExpanded('workspace:/ws/a')).toBe(true);
      expect(treeState.isTeamDefinitionExpanded('workspace:/ws/a', 'team-def-1')).toBe(true);
      expect(treeState.isTeamExpanded('team-1')).toBe(true);
      expect(taskTeamOpen(treeState)).toBe(true);
    });

    it('opens no task Team when the focused member is a direct member', async () => {
      const { treeState } = harnessWithTeam(teamFocusedOn('lead-run'));
      await flushReactiveUpdates();

      expect(treeState.isTeamExpanded('team-1')).toBe(true);
      expect(taskTeamOpen(treeState)).toBe(false);
    });

    it('stays pending until the focused member row exists, then opens its task Team', async () => {
      const { state, treeState } = harnessWithTeam(teamFocusedOn('colorist-run', []));
      await flushReactiveUpdates();
      expect(treeState.isTeamExpanded('team-1')).toBe(true);
      expect(taskTeamOpen(treeState)).toBe(false);

      state.teams = [teamFocusedOn('colorist-run')];
      state.navigationTopologyRevision += 1;
      await flushReactiveUpdates();

      expect(taskTeamOpen(treeState)).toBe(true);
    });

    it('does not re-open a task Team the user collapsed after the reveal applied', async () => {
      const { state, treeState } = harnessWithTeam(teamFocusedOn('colorist-run'));
      await flushReactiveUpdates();
      treeState.toggleTeamMember('workspace:/ws/a', 'team-1', 'team:post');
      expect(taskTeamOpen(treeState)).toBe(false);

      state.navigationTopologyRevision += 1;
      await flushReactiveUpdates();

      expect(taskTeamOpen(treeState)).toBe(false);
    });
  });

  it('reveals the selected AgentOrg branch by stable workspace identity across catalog registration', async () => {
    const { state, selectedAgentOrg, treeState } = buildReactiveHarness();
    state.nodes = [{
      ...buildAgentWorkspace(),
      agents: [],
      agentOrgDefinitions: [{
        stableKey: 'agent_org_definition:delivery-org',
        definitionId: 'delivery-org',
        name: 'Delivery Org',
        runs: [{ rootRunId: 'org-run-1' }],
      }],
    }];
    selectedAgentOrg.value = { rootRunId: 'org-run-1', focusAddress: '/software/worker', selection: { kind: 'agent_execution', agentRunId: 'worker-task-1' } };

    await flushReactiveUpdates();

    expect(treeState.isWorkspaceExpanded('workspace:/ws/a')).toBe(true);
    expect(treeState.isAgentOrgDefinitionExpanded('workspace:/ws/a', 'delivery-org')).toBe(true);
    expect(treeState.isAgentOrgRunExpanded('org-run-1')).toBe(true);
    expect(treeState.isAgentOrgTeamExpanded('org-run-1', '/software')).toBe(true);
    expect(treeState.isAgentOrgMemberSelected('org-run-1', '/software/worker', 'worker-task-1')).toBe(true);

    expect(treeState.isAgentOrgRunSelected('org-run-1')).toBe(false);
    expect(treeState.isAgentOrgMemberSelected('org-run-1', '/software/worker', 'configured-worker')).toBe(false);
    treeState.toggleAgentOrgTeam('org-run-1', '/software');
    selectedAgentOrg.value = { rootRunId: 'org-run-1', focusAddress: '/software/worker',
      selection: { kind: 'agent_execution', agentRunId: 'worker-task-2' } };
    await flushReactiveUpdates();
    expect(treeState.isAgentOrgTeamExpanded('org-run-1', '/software')).toBe(true);
    expect(treeState.isAgentOrgMemberSelected('org-run-1', '/software/worker', 'worker-task-1')).toBe(false);
    expect(treeState.isAgentOrgMemberSelected('org-run-1', '/software/worker', 'worker-task-2')).toBe(true);

    state.nodes = [{ ...state.nodes[0], workspaceId: 'catalog-workspace-a' }];
    state.navigationTopologyRevision += 1;
    await flushReactiveUpdates();

    expect(treeState.isWorkspaceExpanded('workspace:/ws/a')).toBe(true);
    expect(treeState.isAgentOrgRunExpanded('org-run-1')).toBe(true);
  });
});
