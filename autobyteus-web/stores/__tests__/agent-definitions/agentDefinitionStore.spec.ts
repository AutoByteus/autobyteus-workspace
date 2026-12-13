import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useAgentDefinitionStore } from '../../agentDefinitionStore';
import { GetAgentDefinitions } from '~/graphql/queries/agentDefinitionQueries';
import { ReloadAgentPackageDefinitions } from '~/graphql/mutations/agentPackageDefinitionMutations';

const {
  mockApolloClient,
  mockWaitForBoundBackendReady,
} = vi.hoisted(() => ({
  mockApolloClient: {
    query: vi.fn(),
    mutate: vi.fn(),
  },
  mockWaitForBoundBackendReady: vi.fn(),
}))

vi.mock('~/utils/apolloClient', () => ({
  getApolloClient: () => mockApolloClient,
}));

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({
    waitForBoundBackendReady: mockWaitForBoundBackendReady,
  }),
}));

describe('agentDefinitionStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('sets error when bound backend is not ready', async () => {
    mockWaitForBoundBackendReady.mockResolvedValue(false);

    const store = useAgentDefinitionStore();
    await store.fetchAllAgentDefinitions();

    expect(mockApolloClient.query).not.toHaveBeenCalled();
    expect(store.error).toBeInstanceOf(Error);
    expect((store.error as Error).message).toBe('Bound backend is not ready');
  });

  it('fetches definitions when bound backend is ready', async () => {
    mockWaitForBoundBackendReady.mockResolvedValue(true);
    mockApolloClient.query.mockResolvedValue({
      data: {
        agentDefinitions: [
          {
            id: 'agent-1',
            name: 'Planner',
            role: 'Planner role',
            description: 'Plans tasks',
            instructions: 'Plan and execute tasks.',
            category: 'software-engineering',
            toolNames: [],
            inputProcessorNames: [],
            llmResponseProcessorNames: [],
            toolExecutionResultProcessorNames: [],
            toolInvocationPreprocessorNames: [],
            lifecycleProcessorNames: [],
            skillNames: [],
            ownershipScope: 'SHARED',
            ownerTeamId: null,
            ownerTeamName: null,
          },
        ],
      },
      errors: [],
    });

    const store = useAgentDefinitionStore();
    await store.fetchAllAgentDefinitions();

    expect(mockWaitForBoundBackendReady).toHaveBeenCalledTimes(1);
    expect(mockApolloClient.query).toHaveBeenCalledTimes(1);
    expect(store.agentDefinitions).toHaveLength(1);
    expect(store.agentDefinitions[0].id).toBe('agent-1');
    expect(store.agentDefinitions[0].instructions).toBe('Plan and execute tasks.');
    expect((store.agentDefinitions[0] as any).activePromptVersion).toBeUndefined();
    expect(store.sharedAgentDefinitions).toHaveLength(1);
  });

  it('derives shared-only agent definitions from the visible list', async () => {
    mockWaitForBoundBackendReady.mockResolvedValue(true);
    mockApolloClient.query.mockResolvedValue({
      data: {
        agentDefinitions: [
          {
            id: 'shared-agent',
            name: 'Shared Agent',
            description: 'Shared',
            instructions: 'Shared instructions',
            toolNames: [],
            inputProcessorNames: [],
            llmResponseProcessorNames: [],
            toolExecutionResultProcessorNames: [],
            toolInvocationPreprocessorNames: [],
            lifecycleProcessorNames: [],
            skillNames: [],
            ownershipScope: 'SHARED',
            ownerTeamId: null,
            ownerTeamName: null,
          },
          {
            id: 'team-local-agent:team-a:local-agent',
            name: 'Local Agent',
            description: 'Local',
            instructions: 'Local instructions',
            toolNames: [],
            inputProcessorNames: [],
            llmResponseProcessorNames: [],
            toolExecutionResultProcessorNames: [],
            toolInvocationPreprocessorNames: [],
            lifecycleProcessorNames: [],
            skillNames: [],
            ownershipScope: 'TEAM_LOCAL',
            ownerTeamId: 'team-a',
            ownerTeamName: 'Team A',
          },
        ],
      },
      errors: [],
    });

    const store = useAgentDefinitionStore();
    await store.fetchAllAgentDefinitions();

    expect(store.agentDefinitions).toHaveLength(2);
    expect(store.sharedAgentDefinitions).toHaveLength(1);
    expect(store.sharedAgentDefinitions[0].id).toBe('shared-agent');
    expect(store.getTeamLocalAgentDefinitionsByOwnerTeamId('team-a')).toEqual([
      expect.objectContaining({
        id: 'team-local-agent:team-a:local-agent',
      }),
    ]);
  });

  it('refreshes the backend catalog before network reloading definitions', async () => {
    mockApolloClient.mutate.mockResolvedValue({
      data: {
        reloadAgentPackageDefinitions: true,
      },
      errors: [],
    });
    mockApolloClient.query.mockResolvedValue({
      data: {
        agentDefinitions: [
          {
            id: 'refreshed-agent',
            name: 'Refreshed Agent',
            description: 'Loaded after catalog refresh',
            instructions: 'Use refreshed catalog data.',
            toolNames: [],
            inputProcessorNames: [],
            llmResponseProcessorNames: [],
            toolExecutionResultProcessorNames: [],
            toolInvocationPreprocessorNames: [],
            lifecycleProcessorNames: [],
            skillNames: [],
            ownershipScope: 'SHARED',
            ownerTeamId: null,
            ownerTeamName: null,
          },
        ],
      },
      errors: [],
    });

    const store = useAgentDefinitionStore();
    await store.refreshAndReloadAllAgentDefinitions();

    expect(mockApolloClient.mutate).toHaveBeenCalledWith({
      mutation: ReloadAgentPackageDefinitions,
    });
    expect(mockApolloClient.query).toHaveBeenCalledWith({
      query: GetAgentDefinitions,
      fetchPolicy: 'network-only',
    });
    expect(mockApolloClient.mutate.mock.invocationCallOrder[0]).toBeLessThan(
      mockApolloClient.query.mock.invocationCallOrder[0],
    );
    expect(store.agentDefinitions).toEqual([
      expect.objectContaining({ id: 'refreshed-agent' }),
    ]);
  });

  it('sends defaultLaunchConfig through create and update mutations', async () => {
    mockApolloClient.mutate
      .mockResolvedValueOnce({
        data: {
          createAgentDefinition: {
            id: 'agent-1',
            name: 'Planner',
            description: 'Plans tasks',
            instructions: 'Plan carefully',
            toolNames: [],
            inputProcessorNames: [],
            llmResponseProcessorNames: [],
            toolExecutionResultProcessorNames: [],
            toolInvocationPreprocessorNames: [],
            lifecycleProcessorNames: [],
            skillNames: [],
            defaultLaunchConfig: {
              runtimeKind: 'autobyteus',
              llmModelIdentifier: 'gpt-5.4-mini',
              llmConfig: { reasoning_effort: 'medium' },
            },
          },
        },
        errors: [],
      })
      .mockResolvedValueOnce({
        data: {
          updateAgentDefinition: {
            id: 'agent-1',
            defaultLaunchConfig: {
              runtimeKind: 'codex_app_server',
              llmModelIdentifier: 'gpt-5.4',
              llmConfig: { temperature: 0.1 },
            },
          },
        },
        errors: [],
      })

    const store = useAgentDefinitionStore();
    const cacheMock = {
      readQuery: vi.fn().mockReturnValue({ agentDefinitions: [] }),
      writeQuery: vi.fn(),
    }

    await store.createAgentDefinition({
      name: 'Planner',
      description: 'Plans tasks',
      instructions: 'Plan carefully',
      defaultLaunchConfig: {
        runtimeKind: 'autobyteus',
        llmModelIdentifier: 'gpt-5.4-mini',
        llmConfig: { reasoning_effort: 'medium' },
      },
    })

    const createCall = mockApolloClient.mutate.mock.calls[0]?.[0]
    expect(createCall.variables.input.defaultLaunchConfig).toEqual({
      runtimeKind: 'autobyteus',
      llmModelIdentifier: 'gpt-5.4-mini',
      llmConfig: { reasoning_effort: 'medium' },
    })
    createCall.update(cacheMock, {
      data: {
        createAgentDefinition: {
          id: 'agent-1',
          name: 'Planner',
          description: 'Plans tasks',
          instructions: 'Plan carefully',
          toolNames: [],
          inputProcessorNames: [],
          llmResponseProcessorNames: [],
          toolExecutionResultProcessorNames: [],
          toolInvocationPreprocessorNames: [],
          lifecycleProcessorNames: [],
          skillNames: [],
          defaultLaunchConfig: {
            runtimeKind: 'autobyteus',
            llmModelIdentifier: 'gpt-5.4-mini',
            llmConfig: { reasoning_effort: 'medium' },
          },
        },
      },
    })

    await store.updateAgentDefinition({
      id: 'agent-1',
      defaultLaunchConfig: {
        runtimeKind: 'codex_app_server',
        llmModelIdentifier: 'gpt-5.4',
        llmConfig: { temperature: 0.1 },
      },
    })

    const updateCall = mockApolloClient.mutate.mock.calls[1]?.[0]
    expect(updateCall.variables.input.defaultLaunchConfig).toEqual({
      runtimeKind: 'codex_app_server',
      llmModelIdentifier: 'gpt-5.4',
      llmConfig: { temperature: 0.1 },
    })
  });
  it('resets one personal setting and replaces the listed agent with the effective definition (package-personal-settings)', async () => {
    mockWaitForBoundBackendReady.mockResolvedValue(true);
    mockApolloClient.query.mockResolvedValue({ data: { agentDefinitions: [
      { id: 'solution-designer', name: 'Solution Designer', toolNames: ['read_file', 'mcp_x'], personalSettings: ['TOOLS'], personalSettingsBase: 'PACKAGE' },
    ] }, errors: [] });
    const store = useAgentDefinitionStore();
    await store.fetchAllAgentDefinitions();
    const reset = { id: 'solution-designer', name: 'Solution Designer', toolNames: ['read_file'], personalSettings: [], personalSettingsBase: 'PACKAGE' };
    mockApolloClient.mutate.mockResolvedValue({ data: { resetAgentPersonalSetting: reset }, errors: [] });

    await expect(store.resetAgentPersonalSetting('solution-designer', 'TOOLS')).resolves.toEqual(reset);

    expect(mockApolloClient.mutate).toHaveBeenCalledWith(expect.objectContaining({ variables: { definitionId: 'solution-designer', setting: 'TOOLS' } }));
    expect(store.getAgentDefinitionById('solution-designer')).toMatchObject({ toolNames: ['read_file'], personalSettings: [] });
    mockApolloClient.mutate.mockResolvedValue({ data: null, errors: [{ message: 'Agent Definition x has no personal settings.' }] });
    await expect(store.resetAgentPersonalSetting('x', 'TOOLS')).rejects.toThrow('has no personal settings');
  });
});
