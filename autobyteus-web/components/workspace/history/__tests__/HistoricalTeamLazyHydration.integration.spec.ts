import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, nextTick } from 'vue';
import RunSectionPanel from '../RunSectionPanel.vue';
import TeamWorkspaceView from '../../team/TeamWorkspaceView.vue';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import { useAgentTeamContextsStore } from '~/stores/agentTeamContextsStore';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures';

const flushPromises = async () => {
  await Promise.resolve();
  await nextTick();
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  await nextTick();
};

const agentMetadata = (address: string, agentRunId: string, agentDefinitionId: string) => ({
  kind: 'agent' as const,
  address,
  role: null,
  description: null,
  agentRunId,
  runtimeKind: 'autobyteus',
  platformAgentRunId: null,
  agentDefinitionId,
  llmModelIdentifier: 'model-x',
  autoExecuteTools: false,
  llmConfig: null,
  workspaceRootPath: '/ws/a',
  applicationExecutionContext: null,
});

const buildRootMetadata = () => ({
  kind: 'agent_team' as const,
  address: '/',
  teamDefinitionId: 'team-def-1',
  teamRunId: 'team-1',
  coordinatorAddress: '/solution_designer',
  children: [
    agentMetadata('/solution_designer', 'member-run-sd', 'agent-sd'),
    agentMetadata('/architect_reviewer', 'member-run-ar', 'agent-ar'),
    agentMetadata('/code_reviewer', 'member-run-cr', 'agent-cr'),
  ],
});

const buildCurrentExecutionTree = () => buildTestTeamContext({
  teamRunId: 'team-1',
  teamDefinitionId: 'team-def-1',
  teamDefinitionName: 'Software Engineering Team',
  coordinatorAddress: '/solution_designer',
  rootChildren: [
    testAgentNode('/solution_designer', { agentRunId: 'member-run-sd', agentDefinitionId: 'agent-sd', workspaceRootPath: '/ws/a' }),
    testAgentNode('/architect_reviewer', { agentRunId: 'member-run-ar', agentDefinitionId: 'agent-ar', workspaceRootPath: '/ws/a' }),
    testAgentNode('/code_reviewer', { agentRunId: 'member-run-cr', agentDefinitionId: 'agent-cr', workspaceRootPath: '/ws/a' }),
  ],
  isActive: false,
}).view.getExecutionTree();

const buildWorkspaceHistoryResponse = () => ({
  listWorkspaceRunHistory: [{
    workspaceRootPath: '/ws/a',
    workspaceName: 'autobyteus-workspace-superrepo',
    agentDefinitions: [],
    teamDefinitions: [{
      teamDefinitionId: 'team-def-1',
      teamDefinitionName: 'Software Engineering Team',
      runs: [{
        teamRunId: 'team-1',
        teamDefinitionId: 'team-def-1',
        teamDefinitionName: 'Software Engineering Team',
        coordinatorAddress: '/solution_designer',
        workspaceRootPath: '/ws/a',
        summary: 'Build the demo fruit shop website',
        createdAt: '2026-01-01T00:05:00.000Z',
        isActive: false,
        rootTeam: buildCurrentExecutionTree().root_team,
        members: [
          { memberAddress: '/solution_designer', displayName: 'solution_designer', agentRunId: 'member-run-sd', status: 'idle', workspaceRootPath: '/ws/a' },
          { memberAddress: '/architect_reviewer', displayName: 'architect_reviewer', agentRunId: 'member-run-ar', status: 'idle', workspaceRootPath: '/ws/a' },
          { memberAddress: '/code_reviewer', displayName: 'code_reviewer', agentRunId: 'member-run-cr', status: 'idle', workspaceRootPath: '/ws/a' },
        ],
      }],
    }],
  }],
});

const buildTeamResumeConfigResponse = () => ({
  getTeamRunResumeConfig: { teamRunId: 'team-1',
    isActive: false, liveSequenceId: null, baseChangeSequence: 0, lastMessageChangeSequence: null,
    executionTree: buildCurrentExecutionTree(),
  },
});

const runIdByAddress: Record<string, string> = {
  '/solution_designer': 'member-run-sd',
  '/architect_reviewer': 'member-run-ar',
  '/code_reviewer': 'member-run-cr',
};

const addressByRunId = Object.fromEntries(Object.entries(runIdByAddress).map(([address, runId]) => [runId, address]));

const buildProjectionResponse = (agentRunId: string) => {
  const memberAddress = addressByRunId[agentRunId] ?? '/unknown';
  return ({
  getTeamMemberRunProjection: {
    agentRunId,
    summary: `${memberAddress.slice(1)} summary`,
    lastActivityAt: '2026-01-01T00:05:00.000Z',
    hasEarlierActiveTraceEvents: false,
    conversation: [
      { kind: 'message', role: 'user', content: `hello from ${memberAddress}`, ts: 1700000000 },
      { kind: 'message', role: 'assistant', content: `reply from ${memberAddress}`, ts: 1700000010 },
    ],
    activities: [],
  },
  });
};

const {
  queryMock,
  mutateMock,
  workspaceStoreMock,
  windowNodeContextStoreMock,
  agentDefinitionStoreMock,
  agentTeamDefinitionStoreMock,
  agentContextsStoreMock,
  agentRunConfigStoreMock,
  teamRunConfigStoreMock,
  agentRunStoreMock,
  agentTeamRunStoreMock,
  llmProviderConfigStoreMock,
  workspaceCenterViewStoreMock,
  addToastMock,
} = vi.hoisted(() => ({
  queryMock: vi.fn(),
  mutateMock: vi.fn(),
  workspaceStoreMock: {
    workspacesFetched: true,
    allWorkspaces: [
      {
        workspaceId: 'ws-1',
        absolutePath: '/ws/a',
        workspaceConfig: { root_path: '/ws/a' },
        name: 'autobyteus-workspace-superrepo',
      },
    ],
    workspaces: {
      'ws-1': {
        absolutePath: '/ws/a',
        workspaceConfig: { root_path: '/ws/a' },
      },
    } as Record<string, any>,
    fetchAllWorkspaces: vi.fn().mockResolvedValue(undefined),
    createWorkspace: vi.fn().mockResolvedValue('ws-1'),
  },
  windowNodeContextStoreMock: {
    waitForBoundBackendReady: vi.fn().mockResolvedValue(true),
    lastReadyError: { __v_isRef: true, value: null as string | null },
    isEmbeddedWindow: { __v_isRef: true, value: false },
  },
  agentDefinitionStoreMock: {
    agentDefinitions: [
      { id: 'agent-sd', name: 'Solution Designer', avatarUrl: 'https://example.com/sd.png' },
      { id: 'agent-ar', name: 'Architect Reviewer', avatarUrl: 'https://example.com/ar.png' },
      { id: 'agent-cr', name: 'Code Reviewer', avatarUrl: 'https://example.com/cr.png' },
    ],
    fetchAllAgentDefinitions: vi.fn().mockResolvedValue(undefined),
    getAgentDefinitionById: vi.fn((id: string) => {
      const all = [
        { id: 'agent-sd', name: 'Solution Designer', avatarUrl: 'https://example.com/sd.png' },
        { id: 'agent-ar', name: 'Architect Reviewer', avatarUrl: 'https://example.com/ar.png' },
        { id: 'agent-cr', name: 'Code Reviewer', avatarUrl: 'https://example.com/cr.png' },
      ];
      return all.find((agent) => agent.id === id) ?? null;
    }),
  },
  agentTeamDefinitionStoreMock: {
    agentTeamDefinitions: [
      {
        id: 'team-def-1',
        name: 'Software Engineering Team',
        avatarUrl: 'https://example.com/team.png',
      },
    ],
    fetchAllAgentTeamDefinitions: vi.fn().mockResolvedValue(undefined),
  },
  agentContextsStoreMock: {
    runs: new Map<string, any>(),
    getRun: vi.fn().mockReturnValue(undefined),
  },
  agentRunConfigStoreMock: {
    clearConfig: vi.fn(),
    setTemplate: vi.fn(),
    setAgentConfig: vi.fn(),
    updateAgentConfig: vi.fn(),
  },
  teamRunConfigStoreMock: {
    clearConfig: vi.fn(),
    setConfig: vi.fn(),
    selectDraft: vi.fn(),
  },
  agentRunStoreMock: {
    terminateRun: vi.fn().mockResolvedValue(true),
    closeAgent: vi.fn().mockResolvedValue(undefined),
    connectToAgentStream: vi.fn(),
    disconnectAgentStream: vi.fn(),
  },
  agentTeamRunStoreMock: {
    stopPendingTeamIds: { __v_isRef: true, value: {} as Record<string, boolean> },
    isTeamStreamReopenRequired: vi.fn().mockReturnValue(false),
    terminateTeamRun: vi.fn().mockResolvedValue(undefined),
    connectToTeamStream: vi.fn(),
    disconnectTeamStream: vi.fn(),
  },
  llmProviderConfigStoreMock: {
    models: ['model-x'],
    fetchProvidersWithModels: vi.fn().mockResolvedValue(undefined),
  },
  workspaceCenterViewStoreMock: {
    showChat: vi.fn(),
    showConfig: vi.fn(),
  },
  addToastMock: vi.fn(),
}));

// A shown member's own stream (autobyteus-688 C-6): the call is recorded.
const memberStreams = vi.hoisted(() => ({ show: vi.fn(), release: vi.fn() }))
vi.mock('~/services/agentStreaming/memberAgentStreams', () => ({ showMemberStream: memberStreams.show, releaseMemberStream: memberStreams.release, shownMemberOf: () => null }))
vi.mock('~/utils/apolloClient', () => ({
  getApolloClient: () => ({
    query: queryMock,
    mutate: mutateMock,
  }),
}));

vi.mock('~/graphql/queries/runHistoryQueries', () => ({
  ListWorkspaceRunHistory: 'ListWorkspaceRunHistory',
  GetWorkspaceRunHistory: 'GetWorkspaceRunHistory',
  GetRunProjection: 'GetRunProjection',
  GetRunFileChanges: 'GetRunFileChanges',
  GetTeamMemberFileChanges: 'GetTeamMemberFileChanges',
  GetAgentOrgMemberFileChanges: 'GetAgentOrgMemberFileChanges',
  GetAgentRunResumeConfig: 'GetAgentRunResumeConfig',
  GetTeamRunResumeConfig: 'GetTeamRunResumeConfig',
  GetTeamMemberRunProjection: 'GetTeamMemberRunProjection',
  GetTeamCommunicationMessages: 'GetTeamCommunicationMessages',
}));

vi.mock('~/graphql/mutations/runHistoryMutations', () => ({
  DeleteStoredRun: 'DeleteStoredRun',
  DeleteStoredTeamRun: 'DeleteStoredTeamRun',
}));

vi.mock('~/stores/workspace', () => ({
  useWorkspaceStore: () => workspaceStoreMock,
}));

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => windowNodeContextStoreMock,
}));

vi.mock('~/stores/agentDefinitionStore', () => ({
  useAgentDefinitionStore: () => agentDefinitionStoreMock,
}));

vi.mock('~/stores/agentTeamDefinitionStore', () => ({
  useAgentTeamDefinitionStore: () => agentTeamDefinitionStoreMock,
}));

vi.mock('~/stores/agentContextsStore', () => ({
  useAgentContextsStore: () => agentContextsStoreMock,
}));

vi.mock('~/stores/agentRunConfigStore', () => ({
  useAgentRunConfigStore: () => agentRunConfigStoreMock,
}));

vi.mock('~/stores/teamRunConfigStore', () => ({
  useTeamRunConfigStore: () => teamRunConfigStoreMock,
}));

vi.mock('~/stores/agentRunStore', () => ({
  useAgentRunStore: () => agentRunStoreMock,
}));

vi.mock('~/stores/agentTeamRunStore', () => ({
  useAgentTeamRunStore: () => agentTeamRunStoreMock,
}));

vi.mock('~/stores/llmProviderConfig', () => ({
  useLLMProviderConfigStore: () => llmProviderConfigStoreMock,
}));

vi.mock('~/stores/workspaceCenterViewStore', () => ({
  useWorkspaceCenterViewStore: () => workspaceCenterViewStoreMock,
}));

vi.mock('~/composables/useNativeFolderDialog', () => ({
  pickFolderPath: vi.fn().mockResolvedValue(null),
}));

vi.mock('~/composables/useToasts', () => ({
  useToasts: () => ({
    addToast: addToastMock,
  }),
}));

const Harness = defineComponent({
  components: {
    RunSectionPanel,
    TeamWorkspaceView,
  },
  template: `
    <div>
      <RunSectionPanel />
      <TeamWorkspaceView />
    </div>
  `,
});

describe('Historical team lazy hydration integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setActivePinia(createPinia());
  });

  const mountHarness = () => mount(Harness, {
    global: {
      stubs: {
        Icon: { template: '<span class="icon-stub" />' },
        ConfirmationModal: { template: '<div data-test="confirmation-modal" />' },
        AgentTeamEventMonitor: { template: '<div data-test="team-event-monitor" />' },
        AgentUserInputForm: { template: '<div data-test="agent-user-input-form" />' },
        WorkspaceHeaderActions: {
          template: `
            <div>
              <button type="button" data-test="new-agent" @click="$emit('new-agent')" />
              <button type="button" data-test="edit-config" @click="$emit('edit-config')" />
            </div>
          `,
        },
        AgentStatusDisplay: {
          props: ['status'],
          template: '<div data-test="header-status">{{ status }}</div>',
        },
      },
    },
  });

  const expandTeamDefinitionGroup = async (wrapper: any) => {
    const workspaceRow = wrapper.get('[data-test="workspace-row"][data-workspace-root="/ws/a"]');
    if (workspaceRow.attributes('aria-expanded') !== 'true') {
      await workspaceRow.get('button').trigger('click');
      await flushPromises();
    }

    const teamDefinitionRow = wrapper.get('[data-test="workspace-team-definition-row-team-def-1"]');
    if (teamDefinitionRow.attributes('aria-expanded') !== 'true') {
      await teamDefinitionRow.trigger('click');
      await flushPromises();
    }
  };

  it('opens a historical team through the sidebar and shows the selected member from its own stream (autobyteus-688 C-6)', async () => {
    const projectionCalls: string[] = [];
    let resumeConfigCalls = 0;

    queryMock.mockImplementation(async ({ query, variables }: { query: string; variables?: Record<string, unknown> }) => {
      if (query === 'ListWorkspaceRunHistory') {
        return {
          data: buildWorkspaceHistoryResponse(),
          errors: [],
        };
      }

      if (query === 'GetWorkspaceRunHistory') {
        return {
          data: {
            workspaceRunHistory: buildWorkspaceHistoryResponse().listWorkspaceRunHistory[0],
          },
          errors: [],
        };
      }

      if (query === 'GetTeamRunResumeConfig') {
        resumeConfigCalls += 1;
        expect(variables).toEqual({ teamRunId: 'team-1' });
        return {
          data: buildTeamResumeConfigResponse(),
          errors: [],
        };
      }

      if (query === 'GetTeamMemberRunProjection') {
        const agentRunId = String(variables?.agentRunId);
        projectionCalls.push(agentRunId);
        return {
          data: buildProjectionResponse(agentRunId),
          errors: [],
        };
      }

      if (query === 'GetTeamCommunicationMessages') {
        return {
          data: { getTeamCommunicationMessages: [] },
          errors: [],
        };
      }

      if (query === 'GetTeamMemberFileChanges') {
        return { data: { getTeamMemberFileChanges: [] }, errors: [] };
      }

      throw new Error(`Unexpected query: ${String(query)}`);
    });

    const wrapper = mountHarness();
    const runHistoryStore = useRunHistoryStore();
    const teamContextsStore = useAgentTeamContextsStore();
    const selectionStore = useAgentSelectionStore();

    await flushPromises();
    await runHistoryStore.fetchTree();
    await flushPromises();

    expect(runHistoryStore.workspaceGroups).toHaveLength(1);
    await expandTeamDefinitionGroup(wrapper);
    await wrapper.get('[data-test="workspace-team-row-team-1"]').trigger('click');
    await flushPromises();

    const hydratedTeam = teamContextsStore.getTeamContextById('team-1') as any;
    expect(hydratedTeam).toBeTruthy();
    expect(hydratedTeam?.view.getFocusedAgentRunId()).toBe('member-run-sd');
    expect(hydratedTeam?.view.getFocusedMemberAddress()).toBe('/solution_designer');
    // No member is read with the Team: the focused one shows from its own stream.
    expect(projectionCalls).toEqual([]);
    expect(memberStreams.show).toHaveBeenLastCalledWith({ kind: 'agent_team', runId: 'team-1' }, 'member-run-sd',
      hydratedTeam.view.getAgentContext('member-run-sd'));
    expect(resumeConfigCalls).toBe(1);
    expect(selectionStore.selectedType).toBe('team');
    expect(selectionStore.selectedRunId).toBe('team-1');
    expect(wrapper.find('h4').text()).toBe('solution_designer');

    await wrapper.get('[data-test="workspace-team-member-team-1-/architect_reviewer"]').trigger('click');
    await flushPromises();

    const refocusedTeam = teamContextsStore.getTeamContextById('team-1') as any;
    expect(resumeConfigCalls).toBe(1);
    expect(projectionCalls).toEqual([]);
    expect(refocusedTeam?.view.getFocusedMemberAddress()).toBe('/architect_reviewer');
    expect(memberStreams.show).toHaveBeenLastCalledWith({ kind: 'agent_team', runId: 'team-1' }, 'member-run-ar',
      refocusedTeam.view.getAgentContext('member-run-ar'));
    expect(wrapper.find('h4').text()).toBe('architect_reviewer');

    wrapper.unmount();
  });
});
