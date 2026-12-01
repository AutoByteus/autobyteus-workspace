import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useRunHistoryStore } from '../runHistoryStore';
import { parseAgentOrgHistoryItems } from '../runHistoryStoreSupport';
import linkedOrgHistory from '~/test-support/fixtures/linked-org-history-public.json';
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures';

const buildWorkspaceHistoryGroup = (workspace: Record<string, any>): any => {
  const {
    agents,
    agentDefinitions,
    teamRuns,
    teamDefinitions,
    ...rest
  } = workspace;

  const groupedTeamDefinitions = teamDefinitions ?? (teamRuns ?? []).reduce((groups: Array<any>, teamRun: any) => {
    const key = teamRun.teamDefinitionId || teamRun.teamDefinitionName || teamRun.teamRunId;
    const existing = groups.find((group) => group.teamDefinitionId === key);
    if (existing) {
      existing.runs.push(teamRun);
      return groups;
    }
    groups.push({
      teamDefinitionId: teamRun.teamDefinitionId,
      teamDefinitionName: teamRun.teamDefinitionName,
      runs: [teamRun],
    });
    return groups;
  }, []);

  const normalizedAgentDefinitions = (agentDefinitions ?? agents ?? []).map((agent: any) => ({
    ...agent,
    runs: (agent.runs ?? []).map((run: any) => ({
      ...run,
      createdAt: run.createdAt ?? run.lastActivityAt ?? '2026-01-01T00:00:00.000Z',
      status: run.status ?? (run.isActive ? 'running' : run.lastKnownStatus === 'ERROR' ? 'error' : 'offline'),
    })),
  }));

  const normalizedTeamDefinitions = groupedTeamDefinitions.map((definition: any) => ({
    ...definition,
    runs: (definition.runs ?? []).map((teamRun: any) => {
      const members = (teamRun.members ?? []).map((member: any) => ({
        ...member,
        status: member.status ?? 'offline',
      }));
      const coordinatorAddress = teamRun.coordinatorAddress ?? members[0]?.memberAddress ?? '/';
      return {
        ...teamRun,
        coordinatorAddress,
        createdAt: teamRun.createdAt ?? teamRun.lastActivityAt ?? '2026-01-01T00:00:00.000Z',
        members,
        rootTeam: teamRun.rootTeam ?? {
          team_definition_id: teamRun.teamDefinitionId,
          team_definition_name: teamRun.teamDefinitionName,
          team_run_id: teamRun.teamRunId,
          coordinator_address: coordinatorAddress,
          members: members.map((member: any) => ({
            kind: 'configured_agent',
            address: member.memberAddress,
            agent_definition_id: member.agentDefinitionId ?? 'agent-def-1',
            role: null,
            description: null,
            agent_run_id: member.agentRunId,
            platform_agent_run_id: null,
            launch_configuration: {
              runtime_kind: 'AUTOBYTEUS',
              llm_model_identifier: 'model-x',
              llm_config: null,
              auto_execute_tools: false,
              workspace_root_path: member.workspaceRootPath ?? teamRun.workspaceRootPath ?? null,
            },
          })),
        },
      };
    }),
  }));

  return {
    ...rest,
    agentDefinitions: normalizedAgentDefinitions,
    teamDefinitions: normalizedTeamDefinitions,
  };
};

const flattenWorkspaceGroupTeamRuns = (workspaceGroup: Record<string, any> | undefined): Array<any> =>
  workspaceGroup?.teamDefinitions?.flatMap((definition: any) => definition.runs) ?? [];

const asRunTreeRow = (row: Record<string, any>): any => row;

const buildTeamResumeMetadata = (input: {
  teamRunId?: string;
  teamDefinitionId?: string;
  teamDefinitionName?: string;
  coordinatorAddress?: string;
  createdAt?: string;
  members?: Array<Record<string, any>>;
} = {}): any => ({
  schemaVersion: 3,
  teamDefinitionName: input.teamDefinitionName ?? 'Team Alpha',
  createdAt: input.createdAt ?? '2026-01-01T00:00:00.000Z',
  archivedAt: null,
  rootTeam: {
    kind: 'agent_team',
    address: '/',
    teamDefinitionId: input.teamDefinitionId ?? 'team-def-1',
    teamRunId: input.teamRunId ?? 'team-1',
    coordinatorAddress: input.coordinatorAddress ?? '/super_agent',
    children: (input.members ?? []).map((member) => ({
      kind: 'agent',
      address: member.memberAddress,
      role: null,
      description: null,
      agentRunId: member.agentRunId,
      runtimeKind: member.runtimeKind ?? 'codex_app_server',
      platformAgentRunId: member.platformAgentRunId ?? null,
      agentDefinitionId: member.agentDefinitionId,
      llmModelIdentifier: member.llmModelIdentifier ?? 'model-x',
      autoExecuteTools: member.autoExecuteTools ?? false,
      llmConfig: member.llmConfig ?? null,
      workspaceRootPath: member.workspaceRootPath ?? '/ws/a',
      applicationExecutionContext: null,
    })),
  },
  handoffs: [],
});

const buildAgentOrgHistoryRow = (input: {
  rootRunId: string;
  workspaceRootPath?: string | null;
  definitionId?: string;
  definitionName?: string;
  summary?: string;
  treeRootRunId?: string;
}): Record<string, unknown> => {
  const launchConfiguration = {
    runtimeKind: 'codex_app_server',
    llmModelIdentifier: 'gpt-5.6-sol',
    llmConfig: null,
    autoExecuteTools: false,
    workspaceRootPath: input.workspaceRootPath ?? null,
  };
  return {
    root_subject_kind: 'agent_org',
    root_run_id: input.rootRunId,
    created_at: '2026-09-03T00:00:00.000Z',
    last_activity_at: '2026-09-03T00:00:00.000Z',
    archived_at: null,
    is_active: false,
    summary: input.summary ?? 'Agent Org run',
    org: {
      subjectKind: 'agent_org',
      createdAt: '2026-09-03T00:00:00.000Z',
      archivedAt: null,
      applicationBinding: null,
      handoffs: [],
      rootOrg: {
        address: '/',
        orgDefinitionId: input.definitionId ?? 'org-definition',
        orgDefinitionName: input.definitionName ?? 'Delivery Org',
        orgRunId: input.treeRootRunId ?? input.rootRunId,
        defaultLaunchConfiguration: launchConfiguration,
        members: [{
          address: '/writer',
          agentDefinitionId: 'writer-definition',
          role: null,
          description: null,
          agentRunId: `writer-${input.rootRunId}`,
          platformAgentRunId: null,
          launchConfiguration,
        }],
      },
    },
  };
};

const {
  queryMock,
  mutateMock,
  windowNodeContextStoreMock,
  workspaceStoreMock,
  agentDefinitionStoreMock,
  agentContextsStoreMock,
  teamContextsStoreMock,
  agentOrgContextsStoreMock,
  selectionStoreMock,
  agentRunConfigStoreMock,
  teamRunConfigStoreMock,
  agentRunStoreMock,
  agentTeamRunStoreMock,
  llmProviderConfigStoreMock,
  hydrateLiveRunContextMock,
  hydrateLiveTeamRunContextMock,
  hydrateTeamMemberActivitiesFromProjectionMock,
} = vi.hoisted(() => {
  const selection = {
    beginSelectionIntent: () => ({ isCurrent: () => true }),
    selectedType: null as string | null,
    selectedRunId: null as string | null,
    selectRun: vi.fn((runId: string, type: string) => {
      selection.selectedRunId = runId;
      selection.selectedType = type;
    }),
    clearSelection: vi.fn(() => {
      selection.selectedType = null;
      selection.selectedRunId = null;
    }),
  };

  const runs = new Map<string, any>();
  const teams = new Map<string, any>();

  return {
    queryMock: vi.fn(),
    mutateMock: vi.fn(),
    windowNodeContextStoreMock: {
      waitForBoundBackendReady: vi.fn().mockResolvedValue(true),
      lastReadyError: null as string | null,
    },
    workspaceStoreMock: {
      workspacesFetched: true,
      allWorkspaces: [] as Array<{
        workspaceId: string;
        absolutePath: string;
        workspaceRootPath?: string;
        name?: string;
        displayName?: string;
        kind?: string;
        isTemp?: boolean;
      }>,
      workspaces: {} as Record<string, any>,
      workspaceMetadataById: {} as Record<string, any>,
      fetchAllWorkspaces: vi.fn().mockResolvedValue(undefined),
      createWorkspace: vi.fn().mockResolvedValue('ws-created'),
      resolveWorkspaceMetadataByRootPath: vi.fn(async (rootPath: string) => ({
        workspaceId: `ref:${rootPath}`,
        workspaceRootPath: rootPath,
        displayName: rootPath.split('/').filter(Boolean).pop() || rootPath,
        kind: 'filesystem',
      })),
    },
    agentDefinitionStoreMock: {
      agentDefinitions: [{ id: 'agent-def-1', name: 'SuperAgent', avatarUrl: 'https://a' }],
      fetchAllAgentDefinitions: vi.fn().mockResolvedValue(undefined),
      getAgentDefinitionById: vi.fn((id: string) => {
        if (id === 'agent-def-1') {
          return { id, name: 'SuperAgent', avatarUrl: 'https://a' };
        }
        return null;
      }),
    },
    agentContextsStoreMock: {
      runs,
      hydrateFromProjection: vi.fn(),
      upsertProjectionContext: vi.fn((options: any) => {
        const existing = runs.get(options.runId);
        if (existing) {
          existing.config = { ...options.config };
          existing.state.runId = options.runId;
          existing.state.conversation = options.conversation;
          existing.state.currentStatus = options.status ?? 'offline';
          return existing;
        }
        const context = {
          config: { ...options.config },
          state: {
            runId: options.runId,
            agentRunId: options.runId,
            conversation: options.conversation,
            currentStatus: options.status ?? 'offline',
          },
          isSubscribed: false,
        };
        runs.set(options.runId, context);
        return context;
      }),
      patchConfigOnly: vi.fn((runId: string, patch: any) => {
        const context = runs.get(runId);
        if (!context) {
          return false;
        }
        context.config = {
          ...context.config,
          ...patch,
        };
        return true;
      }),
      removeRun: vi.fn((id: string) => {
        runs.delete(id);
      }),
      createRunFromTemplate: vi.fn().mockReturnValue('temp-123'),
      getRun: vi.fn((id: string) => runs.get(id)),
    },
    agentOrgContextsStoreMock: {
      releaseContext: vi.fn(),
      reconcileRetainedHistory: vi.fn(),
    },
    teamContextsStoreMock: {
      teams,
      get allTeamRuns() {
        return Array.from(teams.values());
      },
      addTeamContext: vi.fn((context: any) => {
        teams.set(context.view.getRootTeamRunId(), context);
      }),
      removeTeamContext: vi.fn((teamRunId: string) => {
        teams.delete(teamRunId);
      }),
      getTeamContextById: vi.fn((teamRunId: string) => teams.get(teamRunId)),
      focusMemberAndEnsureHydrated: vi.fn(async (teamRunId: string, agentRunId: string) => {
        const teamContext = teams.get(teamRunId);
        teamContext?.view.focusAgent(agentRunId);
      }),
    },
    selectionStoreMock: selection,
    agentRunConfigStoreMock: {
      clearConfig: vi.fn(),
      setTemplate: vi.fn(),
      setAgentConfig: vi.fn(),
      updateAgentConfig: vi.fn(),
    },
    teamRunConfigStoreMock: {
      clearConfig: vi.fn(),
      selectDraft: vi.fn(),
    },
    agentRunStoreMock: {
      connectToAgentStream: vi.fn(),
      disconnectAgentStream: vi.fn(),
      isAgentStreamReady: vi.fn().mockReturnValue(false),
      isActivationPending: vi.fn().mockReturnValue(false),
      clearActivationPending: vi.fn(),
    },
    agentTeamRunStoreMock: {
      connectToTeamStream: vi.fn(),
      disconnectTeamStream: vi.fn(),
      isTeamStreamReady: vi.fn().mockReturnValue(false),
      isTeamStreamReopenRequired: vi.fn().mockReturnValue(false),
    },
    llmProviderConfigStoreMock: {
      models: vi.fn(() => ['model-default']),
      fetchProvidersWithModels: vi.fn().mockResolvedValue(undefined),
      ensureMissingDynamicProviders: vi.fn().mockResolvedValue(undefined),
    },
    hydrateLiveRunContextMock: vi.fn().mockResolvedValue(undefined),
    hydrateLiveTeamRunContextMock: vi.fn().mockResolvedValue(undefined),
    hydrateTeamMemberActivitiesFromProjectionMock: vi.fn(),
  };
});

// A shown member's own stream (autobyteus-688 C-6) is not this spec's subject: the call is recorded.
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
  GetAgentRunResumeConfig: 'GetAgentRunResumeConfig',
  GetTeamRunResumeConfig: 'GetTeamRunResumeConfig',
  GetTeamMemberRunProjection: 'GetTeamMemberRunProjection',
  GetTeamCommunicationMessages: 'GetTeamCommunicationMessages',
}));

vi.mock('~/graphql/queries/collaborationRootHistoryQueries', () => ({
  ListCollaborationRootHistory: 'ListCollaborationRootHistory',
  GetAgentOrgRootHistory: 'GetAgentOrgRootHistory',
}));

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => windowNodeContextStoreMock,
}));

vi.mock('~/stores/workspace', () => ({
  useWorkspaceStore: () => workspaceStoreMock,
}));

vi.mock('~/stores/agentDefinitionStore', () => ({
  useAgentDefinitionStore: () => agentDefinitionStoreMock,
}));

vi.mock('~/stores/agentContextsStore', () => ({
  useAgentContextsStore: () => agentContextsStoreMock,
}));

vi.mock('~/stores/agentTeamContextsStore', () => ({
  useAgentTeamContextsStore: () => teamContextsStoreMock,
}));

vi.mock('~/stores/agentOrgContextsStore', () => ({
  useAgentOrgContextsStore: () => agentOrgContextsStoreMock,
}));

vi.mock('~/stores/agentSelectionStore', () => ({
  useAgentSelectionStore: () => selectionStoreMock,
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

vi.mock('~/services/runHydration/runContextHydrationService', async () => {
  const actual = await vi.importActual<typeof import('~/services/runHydration/runContextHydrationService')>(
    '~/services/runHydration/runContextHydrationService',
  );
  return {
    ...actual,
    hydrateLiveRunContext: hydrateLiveRunContextMock,
  };
});

vi.mock('~/services/runHydration/teamRunContextHydrationService', async () => {
  const actual = await vi.importActual<typeof import('~/services/runHydration/teamRunContextHydrationService')>(
    '~/services/runHydration/teamRunContextHydrationService',
  );
  return {
    ...actual,
    hydrateLiveTeamRunContext: hydrateLiveTeamRunContextMock,
    hydrateTeamMemberActivitiesFromProjection: hydrateTeamMemberActivitiesFromProjectionMock,
  };
});

// The Workspaces view lists runs only under a registered folder, Org runs included (workspace-tree-vs-chooser CR-001).
const ORG_ROOT = '/ws/org';
const registerWorkspaces = (roots: string[]) => {
  workspaceStoreMock.allWorkspaces = roots.map((root, index) => ({
    workspaceId: `ws-${index}`, absolutePath: root, workspaceRootPath: root, name: root.split('/').at(-1),
  }));
  workspaceStoreMock.workspaces = Object.fromEntries(workspaceStoreMock.allWorkspaces.map((entry: { workspaceId: string }) => [entry.workspaceId, entry]));
};

describe('runHistoryStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();

    windowNodeContextStoreMock.waitForBoundBackendReady.mockResolvedValue(true);
    windowNodeContextStoreMock.lastReadyError = null;

    workspaceStoreMock.workspacesFetched = true;
    workspaceStoreMock.allWorkspaces = [];
    workspaceStoreMock.workspaces = {};
    workspaceStoreMock.workspaceMetadataById = {};
    workspaceStoreMock.fetchAllWorkspaces.mockResolvedValue(undefined);
    workspaceStoreMock.createWorkspace.mockResolvedValue('ws-created');
    workspaceStoreMock.resolveWorkspaceMetadataByRootPath.mockImplementation(async (rootPath: string) => ({
      workspaceId: `ref:${rootPath}`,
      workspaceRootPath: rootPath,
      displayName: rootPath.split('/').filter(Boolean).pop() || rootPath,
      kind: 'filesystem',
    }));

    agentDefinitionStoreMock.agentDefinitions = [
      { id: 'agent-def-1', name: 'SuperAgent', avatarUrl: 'https://a' },
    ];
    agentDefinitionStoreMock.fetchAllAgentDefinitions.mockResolvedValue(undefined);
    agentDefinitionStoreMock.getAgentDefinitionById.mockImplementation((id: string) => {
      if (id === 'agent-def-1') {
        return { id, name: 'SuperAgent', avatarUrl: 'https://a' };
      }
      return null;
    });

    agentContextsStoreMock.runs.clear();
    teamContextsStoreMock.teams.clear();

    selectionStoreMock.selectedType = null;
    selectionStoreMock.selectedRunId = null;
    llmProviderConfigStoreMock.models.mockReturnValue(['model-default']);
    llmProviderConfigStoreMock.fetchProvidersWithModels.mockResolvedValue(undefined);
    hydrateLiveRunContextMock.mockReset();
    hydrateLiveRunContextMock.mockResolvedValue(undefined);
    hydrateLiveTeamRunContextMock.mockReset();
    hydrateTeamMemberActivitiesFromProjectionMock.mockReset();
    hydrateLiveTeamRunContextMock.mockImplementation(async ({ teamRunId }: { teamRunId: string }) => {
      const member = testAgentNode('/super_agent', {
        displayName: 'Super Agent',
        agentDefinitionId: 'agent-def-1',
        agentRunId: 'member-run-live-1',
        currentStatus: 'offline' as any,
      });
      const hydratedContext = buildTestTeamContext({
        teamRunId,
        teamDefinitionId: 'team-def-1',
        teamDefinitionName: 'Team Alpha',
        rootChildren: [member],
        coordinatorAddress: member.address,
        focusedAgentRunId: member.agentRunId,
        workspaceRootPath: '/ws/a',
        isActive: true,
      });
      const metadata = buildTeamResumeMetadata({
        teamRunId,
        members: [{
          memberAddress: member.address,
          agentRunId: member.agentRunId,
          agentDefinitionId: member.agentDefinitionId,
        }],
      });
      return {
        teamRunId,
        focusedAgentRunId: hydratedContext.view.getFocusedAgentRunId(),
        resumeConfig: { teamRunId, isActive: true, metadata },
        hydratedContext,
        projectionByAgentRunId: new Map([[member.agentRunId, { agentRunId: member.agentRunId }]]),
        memberRunStates: [],
        rebuild: { liveSequenceId: 'live-1', baseChangeSequence: 0, lastMessageChangeSequence: 0 },
      };
    });
    mutateMock.mockReset();
    agentRunStoreMock.isAgentStreamReady.mockReturnValue(false);
    agentTeamRunStoreMock.isTeamStreamReady.mockReturnValue(false);
  });

  it('publishes the asynchronously loaded initial workspace catalog with exactly one topology refresh', async () => {
    workspaceStoreMock.workspacesFetched = false;
    workspaceStoreMock.allWorkspaces = [];
    workspaceStoreMock.workspaces = {};
    let resolveCatalogLoad!: () => void;
    workspaceStoreMock.fetchAllWorkspaces.mockImplementation(() => new Promise<void>((resolve) => {
      resolveCatalogLoad = () => {
        const workspace = {
          workspaceId: 'ws-boot',
          absolutePath: '/persisted/workspace',
          workspaceRootPath: '/persisted/workspace',
          name: 'Persisted Workspace',
          displayName: 'Persisted Workspace',
          kind: 'filesystem',
          isTemp: false,
          workspaceConfig: { root_path: '/persisted/workspace' },
        };
        workspaceStoreMock.allWorkspaces = [workspace];
        workspaceStoreMock.workspaces = { 'ws-boot': workspace };
        workspaceStoreMock.workspacesFetched = true;
        resolve();
      };
    }));

    const store = useRunHistoryStore();
    // A folder is listed only while it has a listed run (workspace-tree-vs-chooser REQ-009).
    store.workspaceGroups = [buildWorkspaceHistoryGroup({
      workspaceRootPath: '/persisted/workspace', workspaceName: 'Listed',
      agents: [{ agentDefinitionId: 'agent-def-1', agentName: 'SuperAgent', runs: [{ runId: 'run-stored', summary: 'Stored', lastActivityAt: '2025-12-31T00:00:00.000Z', isActive: false }] }],
      teamRuns: [],
    })];
    const fetchTreeSpy = vi.spyOn(store, 'fetchTree');
    expect(store.navigationProjection).toBeNull();
    expect(store.getTreeNodes()).toEqual([]);
    expect(store.navigationTopologyRevision).toBe(1);

    const catalogLoad = store.loadWorkspaceCatalogForNavigation();
    await Promise.resolve();
    expect(store.getTreeNodes()).toEqual([]);
    resolveCatalogLoad();
    await catalogLoad;

    expect(store.navigationTopologyRevision).toBe(2);
    expect(store.getTreeNodes()).toEqual([
      expect.objectContaining({
        workspaceId: 'ws-boot',
        workspaceRootPath: '/persisted/workspace',
        workspaceName: 'Persisted Workspace',
      }),
    ]);
    expect(fetchTreeSpy).not.toHaveBeenCalled();

    await store.loadWorkspaceCatalogForNavigation();
    expect(workspaceStoreMock.fetchAllWorkspaces).toHaveBeenCalledTimes(1);
    expect(store.navigationTopologyRevision).toBe(2);
  });

  it('fetches run history tree from GraphQL', async () => {
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'ListWorkspaceRunHistory') {
        return {
          data: {
            listWorkspaceRunHistory: [
              buildWorkspaceHistoryGroup({
                workspaceRootPath: '/ws/a',
                workspaceName: 'a',
                agents: [
                  {
                    agentDefinitionId: 'agent-def-1',
                    agentName: 'SuperAgent',
                    runs: [
                      {
                        runId: 'run-1',
                        summary: 'Do a task',
                        lastActivityAt: new Date().toISOString(),
                        lastKnownStatus: 'IDLE',
                        isActive: false,
                      },
                    ],
                  },
                ],
                teamRuns: [
                  {
                    teamRunId: 'team-1',
                    teamDefinitionId: 'team-def-1',
                    teamDefinitionName: 'Team Alpha',
                    workspaceRootPath: '/ws/a',
                    summary: 'Team task',
                    lastActivityAt: new Date().toISOString(),
                    lastKnownStatus: 'IDLE',
                    deleteLifecycle: 'READY',
                    isActive: false,
                    members: [
                      {
                        memberAddress: '/super_agent',
                        displayName: 'Super Agent',
                        agentRunId: 'member-run-1',
                        workspaceRootPath: '/ws/a',
                      },
                    ],
                  },
                ],
              }),
            ],
          },
          errors: [],
        };
      }
      if (query === 'GetTeamCommunicationMessages') {
        return { data: { getTeamCommunicationMessages: [] } };
      }
      throw new Error(`Unexpected query: ${String(query)}`);
    });

    const store = useRunHistoryStore();
    await store.fetchTree();

    expect(store.error).toBeNull();
    expect(store.workspaceGroups).toHaveLength(1);
    expect(flattenWorkspaceGroupTeamRuns(store.workspaceGroups[0])).toHaveLength(1);
    expect(store.workspaceGroups[0]?.agentDefinitions[0]?.runs[0]?.runId).toBe('run-1');
    expect(store.agentAvatarByDefinitionId['agent-def-1']).toBe('https://a');
  });

  it('strictly merges AgentOrg roots beneath registered folders by normalized key; a root that is not a registered folder makes no node', async () => {
    workspaceStoreMock.allWorkspaces = [{
      workspaceId: 'ws-a', absolutePath: '/ws/a', workspaceRootPath: '/ws/a', name: 'Workspace A',
    }];
    workspaceStoreMock.workspaces = { 'ws-a': workspaceStoreMock.allWorkspaces[0] };
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'ListWorkspaceRunHistory') {
        return {
          data: { listWorkspaceRunHistory: [buildWorkspaceHistoryGroup({
            workspaceRootPath: '/ws/a', workspaceName: 'Workspace A', agents: [],
            teamRuns: [{
              teamRunId: 'team-1', teamDefinitionId: 'team-definition', teamDefinitionName: 'Team One',
              workspaceRootPath: '/ws/a', summary: 'Standalone Team', lastActivityAt: '2026-09-01T00:00:00.000Z',
              isActive: false, deleteLifecycle: 'READY', members: [],
            }],
          })] },
          errors: [],
        };
      }
      if (query === 'ListCollaborationRootHistory') {
        return {
          data: { listCollaborationRootHistory: [
            { root_subject_kind: 'agent_team', root_run_id: 'team-1' },
            buildAgentOrgHistoryRow({ rootRunId: 'org-a', workspaceRootPath: '/ws/a/' }),
            buildAgentOrgHistoryRow({ rootRunId: 'org-missing', workspaceRootPath: '/catalog/missing' }),
            buildAgentOrgHistoryRow({ rootRunId: 'org-no-workspace', workspaceRootPath: null }),
          ] },
          errors: [],
        };
      }
      throw new Error(`Unexpected query: ${String(query)}`);
    });

    const store = useRunHistoryStore();
    await store.fetchTree();

    const nodes = store.getTreeNodes();
    // workspace-tree-vs-chooser CR-001: like Agent and Team runs, an Org run of a folder that is not registered (a removed
    // folder) gives no node in the Workspaces view; the store keeps every Org run for the Runs view.
    expect(nodes.map((node) => [node.workspaceRootPath, node.stableKey])).toEqual([['/ws/a', 'workspace:/ws/a']]);
    expect(nodes[0]?.agentOrgDefinitions[0]?.runs.map((run) => run.rootRunId)).toEqual(['org-a']);
    expect(store.agentOrgHistory.map((run) => run.rootRunId).sort()).toEqual(['org-a', 'org-missing', 'org-no-workspace']);
    expect(store.getTeamNodes('/ws/a').map((team) => team.teamRunId)).toEqual(['team-1']);
    expect(store.getTeamNodes('/ws/a')).toHaveLength(1);
    expect(store.historyFamilyErrors).toEqual({ workspace: null, agentOrg: null });
  });

  it('loads all retained linked Org trees from the real public facade fixture without losing family or worker identity', async () => {
    registerWorkspaces(linkedOrgHistory.map((row) => row.org.rootOrg.defaultLaunchConfiguration.workspaceRootPath as string));
    // Public-only fixture provenance records real stored/active-seam producer controls.
    // Never import server/core into the web, or accept private lifetime fields here.
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'ListWorkspaceRunHistory') return { data: { listWorkspaceRunHistory: [] }, errors: [] };
      if (query === 'ListCollaborationRootHistory') return {
        data: { listCollaborationRootHistory: [
          { root_subject_kind: 'agent_team', root_run_id: 'standalone-team-not-an-org' },
          ...linkedOrgHistory,
        ] }, errors: [],
      };
      throw new Error(`Unexpected query: ${String(query)}`);
    });
    const store = useRunHistoryStore();
    await store.fetchTree();
    const assertFamily = () => {
      expect(store.historyFamilyErrors).toEqual({ workspace: null, agentOrg: null });
      expect(store.agentOrgHistory).toHaveLength(3);
      expect(store.agentOrgHistory.map(row => [row.rootRunId, row.isActive, row.executionTree])).toEqual(
        linkedOrgHistory.map(row => [row.root_run_id, row.is_active, row.org]),
      );
      const visible = store.getTreeNodes().flatMap(node => node.agentOrgDefinitions).flatMap(group => group.runs);
      expect(visible.map(row => row.rootRunId).sort()).toEqual(linkedOrgHistory.map(row => row.root_run_id).sort());
      for (const row of visible) expect(row.executionTree).toEqual(
        linkedOrgHistory.find(original => original.root_run_id === row.rootRunId)!.org,
      );
      expect(JSON.stringify(store.agentOrgHistory)).not.toContain('taskLifetime');
    };
    assertFamily();
    await store.refreshAgentOrgHistory();
    assertFamily();
    expect(queryMock).toHaveBeenCalledWith(expect.objectContaining({
      query: 'ListCollaborationRootHistory', fetchPolicy: 'network-only', context: { queryDeduplication: false },
    }));
    expect(agentOrgContextsStoreMock.reconcileRetainedHistory).toHaveBeenCalledWith(linkedOrgHistory.map(row => row.root_run_id));
  });

  it.each(['private-stamp', 'wrong-root'] as const)('scoped public Org refresh keeps the complete forest and rejects %s without replacing other rows', async invalid => {
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'ListWorkspaceRunHistory') return { data: { listWorkspaceRunHistory: [] }, errors: [] };
      return { data: { listCollaborationRootHistory: linkedOrgHistory }, errors: [] };
    });
    const store = useRunHistoryStore();
    await store.fetchTree();
    const id = linkedOrgHistory[0]!.root_run_id;
    const others = store.agentOrgHistory.filter(row => row.rootRunId !== id);
    queryMock.mockReset();
    const updated = { ...linkedOrgHistory[0]!, summary: 'Scoped current summary' };
    queryMock.mockResolvedValueOnce({ data: { getAgentOrgRootHistory: updated }, errors: [] });
    await store.refreshAgentOrgHistoryItem(id);
    expect(queryMock).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      query: 'GetAgentOrgRootHistory', variables: { orgRunId: id }, fetchPolicy: 'network-only',
      context: { queryDeduplication: false },
    }));
    expect(store.agentOrgHistory).toHaveLength(3);
    const selected = store.agentOrgHistory.find(row => row.rootRunId === id)!;
    expect(selected.summary).toBe('Scoped current summary');
    expect(selected.executionTree).toEqual(updated.org);
    for (const row of others) expect(store.agentOrgHistory.find(next => next.rootRunId === row.rootRunId)).toBe(row);
    const retained = store.agentOrgHistory;
    const bad = structuredClone(updated);
    if (invalid === 'private-stamp') Object.assign(bad.org.rootOrg.members[0]!, {
      taskLifetime: { lifetimeId: 'negative-scoped-control', purpose: 'assignment' },
    });
    else bad.org.rootOrg.orgRunId = 'not-selected-root';
    queryMock.mockResolvedValueOnce({ data: { getAgentOrgRootHistory: bad }, errors: [] });
    await store.refreshAgentOrgHistoryItem(id);
    expect(store.agentOrgHistory).toBe(retained);
    expect(store.agentOrgHistoryItemErrors[id]).toContain(invalid === 'private-stamp' ? 'taskLifetime' : 'does not match');
    expect(store.historyFamilyErrors.agentOrg).toBeNull();
    queryMock.mockResolvedValueOnce({ data: { getAgentOrgRootHistory: updated }, errors: [] });
    await store.refreshAgentOrgHistoryItem(id);
    expect(store.agentOrgHistoryItemErrors[id]).toBeUndefined();
  });

  it('still rejects a private-stamped Org history reply and keeps the last valid complete family', async () => {
    let leakPrivateStamp = false;
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'ListWorkspaceRunHistory') return { data: { listWorkspaceRunHistory: [] }, errors: [] };
      const rows = structuredClone(linkedOrgHistory);
      if (leakPrivateStamp) Object.assign(rows[0]!.org.rootOrg.members[0]!, {
        taskLifetime: { lifetimeId: 'negative-private-control', purpose: 'assignment' },
      });
      return { data: { listCollaborationRootHistory: rows }, errors: [] };
    });
    const store = useRunHistoryStore();
    await store.fetchTree();
    const retained = store.agentOrgHistory;
    expect(retained).toHaveLength(3);
    leakPrivateStamp = true;
    await store.fetchTree();
    expect(store.agentOrgHistory).toBe(retained);
    expect(store.historyFamilyErrors.agentOrg).toContain('taskLifetime');
    expect(store.historyFamilyErrors.workspace).toBeNull();
    await store.refreshAgentOrgHistory();
    expect(store.agentOrgHistory).toBe(retained);
    expect(store.historyFamilyErrors.agentOrg).toContain('taskLifetime');
  });

  it('retains each successful history-family slice when the other query fails', async () => {
    workspaceStoreMock.allWorkspaces = [{
      workspaceId: 'ws-a', absolutePath: '/ws/a', workspaceRootPath: '/ws/a', name: 'Workspace A',
    }];
    workspaceStoreMock.workspaces = { 'ws-a': workspaceStoreMock.allWorkspaces[0] };
    let round = 0;
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'ListWorkspaceRunHistory') {
        if (round === 1) throw new Error('Workspace history unavailable');
        return {
          data: { listWorkspaceRunHistory: [buildWorkspaceHistoryGroup({
            workspaceRootPath: '/ws/a', workspaceName: 'Workspace A', agents: [{
              agentDefinitionId: 'agent-def-1', agentName: 'SuperAgent', runs: [{
                runId: round === 0 ? 'agent-old' : 'agent-new', summary: 'Agent run',
                lastActivityAt: '2026-09-03T00:00:00.000Z', isActive: false,
              }],
            }], teamRuns: [],
          })] }, errors: [],
        };
      }
      if (query === 'ListCollaborationRootHistory') {
        if (round === 2) throw new Error('AgentOrg history unavailable');
        return {
          data: { listCollaborationRootHistory: [buildAgentOrgHistoryRow({
            rootRunId: round === 0 ? 'org-old' : 'org-new', workspaceRootPath: '/ws/a',
          })] }, errors: [],
        };
      }
      throw new Error(`Unexpected query: ${String(query)}`);
    });

    const store = useRunHistoryStore();
    await store.fetchTree();
    expect(store.workspaceGroups[0]?.agentDefinitions[0]?.runs[0]?.runId).toBe('agent-old');
    expect(store.agentOrgHistory[0]?.rootRunId).toBe('org-old');

    round = 1;
    await store.fetchTree();
    expect(store.workspaceGroups[0]?.agentDefinitions[0]?.runs[0]?.runId).toBe('agent-old');
    expect(store.agentOrgHistory[0]?.rootRunId).toBe('org-new');
    expect(store.historyFamilyErrors).toEqual({
      workspace: 'Workspace history unavailable', agentOrg: null,
    });

    round = 2;
    await store.fetchTree();
    expect(store.workspaceGroups[0]?.agentDefinitions[0]?.runs[0]?.runId).toBe('agent-new');
    expect(store.agentOrgHistory[0]?.rootRunId).toBe('org-new');
    expect(store.historyFamilyErrors).toEqual({
      workspace: null, agentOrg: 'AgentOrg history unavailable',
    });
  });

  it('retains the prior AgentOrg slice when strict root correlation rejects a later response', async () => {
    let invalid = false;
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'ListWorkspaceRunHistory') {
        return { data: { listWorkspaceRunHistory: [] }, errors: [] };
      }
      if (query === 'ListCollaborationRootHistory') {
        return {
          data: { listCollaborationRootHistory: [buildAgentOrgHistoryRow({
            rootRunId: 'org-run',
            treeRootRunId: invalid ? 'different-org-run' : 'org-run',
            workspaceRootPath: '/ws/a',
          })] },
          errors: [],
        };
      }
      throw new Error(`Unexpected query: ${String(query)}`);
    });

    const store = useRunHistoryStore();
    await store.fetchTree();
    const accepted = store.agentOrgHistory[0];
    invalid = true;
    await store.fetchTree();

    expect(store.agentOrgHistory[0]).toBe(accepted);
    expect(store.historyFamilyErrors.agentOrg).toContain('does not match its execution tree root')
  });

  it('commits only the newest initiated AgentOrg refresh and retains its slice on a later failure', async () => {
    let resolveOlder!: (value: unknown) => void;
    let resolveNewer!: (value: unknown) => void;
    const older = new Promise((resolve) => { resolveOlder = resolve; });
    const newer = new Promise((resolve) => { resolveNewer = resolve; });
    queryMock.mockReturnValueOnce(older).mockReturnValueOnce(newer);
    const store = useRunHistoryStore();
    store.agentOrgHistory = [buildAgentOrgHistoryRow({ rootRunId: 'org-existing', summary: 'Existing' }) as any];

    const olderRefresh = store.refreshAgentOrgHistory();
    const newerRefresh = store.refreshAgentOrgHistory();
    resolveNewer({ data: { listCollaborationRootHistory: [buildAgentOrgHistoryRow({ rootRunId: 'org-winner', summary: 'Winner' })] }, errors: [] });
    await newerRefresh;
    resolveOlder({ data: { listCollaborationRootHistory: [buildAgentOrgHistoryRow({ rootRunId: 'org-stale', summary: 'Stale' })] }, errors: [] });
    await olderRefresh;
    expect(store.agentOrgHistory[0]?.rootRunId).toBe('org-winner');

    queryMock.mockRejectedValueOnce(new Error('Focused Org refresh failed'));
    await store.refreshAgentOrgHistory();
    expect(store.agentOrgHistory[0]?.rootRunId).toBe('org-winner');
    expect(store.historyFamilyErrors.agentOrg).toBe('Focused Org refresh failed');
  });

  it('publishes only the confirmed exact root activity and preserves other rows before refresh', async () => {
    let resolveRefresh!: (value: unknown) => void;
    queryMock.mockReturnValueOnce(new Promise((resolve) => { resolveRefresh = resolve; }));
    const store = useRunHistoryStore();
    registerWorkspaces([ORG_ROOT]);
    const rows = [buildAgentOrgHistoryRow({ rootRunId: 'org-restored', summary: 'Restored title', workspaceRootPath: ORG_ROOT }),
      buildAgentOrgHistoryRow({ rootRunId: 'org-unrelated', summary: 'Other title', workspaceRootPath: ORG_ROOT })];
    store.agentOrgHistory = parseAgentOrgHistoryItems(rows);
    const projectedRows = () => store.getTreeNodes().flatMap((node) => node.agentOrgDefinitions).flatMap((group) => group.runs);
    const original = projectedRows().find((run) => run.rootRunId === 'org-restored')!;
    const unrelated = projectedRows().find((run) => run.rootRunId === 'org-unrelated')!;
    store.applyAgentOrgActivity('org-restored', true);
    const refresh = store.refreshAgentOrgHistoryItem('org-restored');
    expect(projectedRows().find((run) => run.rootRunId === 'org-restored')).toEqual({ ...original, isActive: true });
    expect(projectedRows().find((run) => run.rootRunId === 'org-unrelated')).toBe(unrelated);
    expect(projectedRows()).toHaveLength(2);
    await vi.waitFor(() => expect(queryMock).toHaveBeenCalledTimes(1));
    resolveRefresh({ data: { getAgentOrgRootHistory: { ...rows[0], is_active: true } }, errors: [] });
    await refresh;
    await vi.waitFor(() => expect(store.historyFamilyErrors.agentOrg).toBeNull());
  });

  it.each(['old-first', 'failure-first'])('publishes confirmed Stop to existing navigation before I/O (%s)', async (order) => {
    let resolveOlder!: (value: unknown) => void;
    let rejectFresh!: (reason: Error) => void;
    queryMock.mockReturnValueOnce(new Promise((resolve) => { resolveOlder = resolve; }))
      .mockReturnValueOnce(new Promise((_resolve, reject) => { rejectFresh = reject; }));
    const store = useRunHistoryStore();
    registerWorkspaces([ORG_ROOT]);
    const activeRow = { ...buildAgentOrgHistoryRow({ rootRunId: 'org-confirmed', summary: 'Do not alter title', workspaceRootPath: ORG_ROOT }), is_active: true };
    store.agentOrgHistory = parseAgentOrgHistoryItems([activeRow]);
    const projectedRow = () => store.getTreeNodes().flatMap((node) => node.agentOrgDefinitions)
      .flatMap((group) => group.runs).find((run) => run.rootRunId === 'org-confirmed')!;
    const original = projectedRow(); // The visible projection must exist BEFORE Stop.
    expect(original.isActive).toBe(true);
    const pending = store.refreshAgentOrgHistory();
    await vi.waitFor(() => expect(queryMock).toHaveBeenCalledTimes(1));
    store.applyAgentOrgActivity('org-confirmed', false);
    const refresh = store.refreshAgentOrgHistoryItem('org-confirmed');
    expect(projectedRow()).toEqual({ ...original, isActive: false });
    await vi.waitFor(() => expect(queryMock).toHaveBeenCalledTimes(2));
    const releaseOld = async () => {
      resolveOlder({ data: { listCollaborationRootHistory: [activeRow] }, errors: [] });
      await pending;
      expect(projectedRow()).toEqual({ ...original, isActive: false });
    };
    const failFresh = async () => {
      rejectFresh(new Error('fresh history unavailable'));
      await refresh;
      await vi.waitFor(() => expect(store.agentOrgHistoryItemErrors['org-confirmed']).toBe('fresh history unavailable'));
      expect(projectedRow()).toEqual({ ...original, isActive: false });
    };
    if (order === 'old-first') { await releaseOld(); await failFresh(); }
    else { await failFresh(); await releaseOld(); }
    expect(store.agentOrgHistory).toEqual([{ ...original, isActive: false }]);
    expect(store.agentOrgHistoryItemErrors['org-confirmed']).toBe('fresh history unavailable');
  });

  it('shares AgentOrg request generation between full history loads and focused refreshes', async () => {
    let resolveFullOrg!: (value: unknown) => void;
    const fullOrg = new Promise((resolve) => { resolveFullOrg = resolve; });
    let orgRequestCount = 0;
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'ListWorkspaceRunHistory') {
        return { data: { listWorkspaceRunHistory: [] }, errors: [] };
      }
      if (query === 'ListCollaborationRootHistory') {
        orgRequestCount += 1;
        if (orgRequestCount === 1) return fullOrg;
        return {
          data: { listCollaborationRootHistory: [buildAgentOrgHistoryRow({
            rootRunId: 'org-focused-winner', summary: 'Committed winner',
          })] },
          errors: [],
        };
      }
      throw new Error(`Unexpected query: ${String(query)}`);
    });
    const store = useRunHistoryStore();

    const olderFullLoad = store.fetchTree();
    await vi.waitFor(() => expect(orgRequestCount).toBe(1));
    await store.refreshAgentOrgHistory();
    resolveFullOrg({
      data: { listCollaborationRootHistory: [buildAgentOrgHistoryRow({
        rootRunId: 'org-stale-full-load', summary: 'Stale',
      })] },
      errors: [],
    });
    await olderFullLoad;

    expect(store.agentOrgHistory[0]?.rootRunId).toBe('org-focused-winner');
    expect(store.agentOrgHistory[0]?.summary).toBe('Committed winner');
  });

  it('hydrates and connects newly discovered active runs from workspace history', async () => {
    queryMock.mockResolvedValue({
      data: {
        listWorkspaceRunHistory: [
          buildWorkspaceHistoryGroup({
            workspaceRootPath: '/ws/a',
            workspaceName: 'a',
            agents: [
              {
                agentDefinitionId: 'agent-def-1',
                agentName: 'SuperAgent',
                runs: [
                  {
                    runId: 'run-live-1',
                    summary: 'Live task',
                    lastActivityAt: new Date().toISOString(),
                    lastKnownStatus: 'ACTIVE',
                    isActive: true,
                  },
                ],
              },
            ],
            teamRuns: [
              {
                teamRunId: 'team-live-1',
                teamDefinitionId: 'team-def-1',
                teamDefinitionName: 'Team Alpha',
                workspaceRootPath: '/ws/a',
                summary: 'Live team task',
                lastActivityAt: new Date().toISOString(),
                lastKnownStatus: 'ACTIVE',
                deleteLifecycle: 'READY',
                isActive: true,
                members: [
                  {
                    memberAddress: '/super_agent',
                    displayName: 'Super Agent',
                    agentRunId: 'member-run-live-1',
                    workspaceRootPath: '/ws/a',
                  },
                ],
              },
            ],
          }),
        ],
      },
      errors: [],
    });

    const store = useRunHistoryStore();
    await store.fetchTree();

    expect(hydrateLiveRunContextMock).toHaveBeenCalledWith({
      runId: 'run-live-1',
      fallbackAgentName: 'SuperAgent',
      resolveWorkspaceMetadataByRootPath: expect.any(Function),
      ensureWorkspaceByRootPath: expect.any(Function),
      currentStatus: 'running',
    });
    expect(agentRunStoreMock.connectToAgentStream).toHaveBeenCalledWith('run-live-1');
    expect(hydrateLiveTeamRunContextMock).toHaveBeenCalledWith({
      teamRunId: 'team-live-1',
      agentRunId: 'member-run-live-1',
      resolveWorkspaceMetadataByRootPath: expect.any(Function),
      ensureWorkspaceByRootPath: expect.any(Function),
      selectRun: false,
    });
    expect(agentTeamRunStoreMock.connectToTeamStream).toHaveBeenCalledWith('team-live-1');
  });

  it('a Team another open mounted while the sync loaded it is left to that open: no warning, nothing added (autobyteus-685 C-1)', async () => {
    queryMock.mockResolvedValue({ data: { listWorkspaceRunHistory: [buildWorkspaceHistoryGroup({ workspaceRootPath: '/ws/a', workspaceName: 'a', agents: [],
      teamRuns: [{ teamRunId: 'team-live-1', teamDefinitionId: 'team-def-1', teamDefinitionName: 'Team Alpha', workspaceRootPath: '/ws/a', summary: 'Live team task',
        lastActivityAt: new Date().toISOString(), lastKnownStatus: 'ACTIVE', deleteLifecycle: 'READY', isActive: true,
        members: [{ memberAddress: '/super_agent', displayName: 'Super Agent', agentRunId: 'member-run-live-1', workspaceRootPath: '/ws/a' }] }] })] }, errors: [] });
    const load = hydrateLiveTeamRunContextMock.getMockImplementation()!;
    hydrateLiveTeamRunContextMock.mockImplementation(async (input: { teamRunId: string }) => {
      const hydrated = await load(input);
      // A member tap's open mounted the Team while the sync loaded it.
      teamContextsStoreMock.teams.set(input.teamRunId, hydrated.hydratedContext);
      return hydrated;
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await useRunHistoryStore().fetchTree();
    expect(hydrateLiveTeamRunContextMock).toHaveBeenCalledWith(expect.objectContaining({ teamRunId: 'team-live-1', selectRun: false }));
    expect(warn.mock.calls.filter(([text]) => String(text).includes('Failed to hydrate active team run'))).toEqual([]);
    expect(teamContextsStoreMock.addTeamContext).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('fetchWorkspaceHistory does not reconcile unrelated active contexts outside the scoped workspace', async () => {
    queryMock.mockImplementation(async ({ query, variables }: { query: string; variables: Record<string, unknown> }) => {
      expect(query).toBe('GetWorkspaceRunHistory');
      expect(variables).toEqual({ workspaceId: 'ws-a', limitPerAgent: 6 });
      return {
        data: {
          workspaceRunHistory: buildWorkspaceHistoryGroup({
            workspaceRootPath: '/ws/a',
            workspaceName: 'a',
            agents: [],
            teamRuns: [],
          }),
        },
        errors: [],
      };
    });

    const activeAgentContext = {
      config: { workspaceId: 'ws-b', agentDefinitionId: 'agent-def-1' },
      state: {
        currentStatus: 'running',
        conversation: { messages: [] },
      },
      isSubscribed: true,
    };
    const activeTeamNode = testAgentNode('/member_b', {
      agentDefinitionId: 'agent-def-1',
      agentRunId: 'member-b-run',
      currentStatus: 'running' as any,
    });
    const activeTeamContext = buildTestTeamContext({
      teamRunId: 'team-b-active',
      rootChildren: [activeTeamNode],
      coordinatorAddress: activeTeamNode.address,
      workspaceRootPath: '/ws/b',
      isActive: true,
      configuration: { workspaceId: 'ws-b' },
    });
    const activeTeamMemberContext = activeTeamContext.view.getAgentContext(activeTeamNode.agentRunId)!;
    activeTeamMemberContext.state.currentStatus = 'running' as any;
    agentContextsStoreMock.runs.set('run-b-active', activeAgentContext);
    teamContextsStoreMock.teams.set('team-b-active', activeTeamContext);

    const store = useRunHistoryStore();
    await store.fetchWorkspaceHistory('ws-a');

    expect(store.workspaceGroups).toHaveLength(1);
    expect(store.workspaceGroups[0]?.workspaceRootPath).toBe('/ws/a');
    expect(agentRunStoreMock.disconnectAgentStream).not.toHaveBeenCalled();
    expect(agentTeamRunStoreMock.disconnectTeamStream).not.toHaveBeenCalled();
    expect(activeAgentContext.state.currentStatus).toBe('running');
    expect(activeTeamContext.view.isRootTeamActive()).toBe(true);
    expect(activeTeamMemberContext.state.currentStatus).toBe('running');
  });

  it('projects backend-visible temp workspace descriptors as non-removable roots with local drafts', () => {
    workspaceStoreMock.allWorkspaces = [
      {
        workspaceId: 'temp_ws_default',
        absolutePath: '/tmp/autobyteus-temp',
        workspaceRootPath: '/tmp/autobyteus-temp',
        name: 'Temp Workspace',
        kind: 'temp',
        isTemp: true,
      },
    ];
    workspaceStoreMock.workspaces = {
      temp_ws_default: {
        workspaceId: 'temp_ws_default',
        absolutePath: '/tmp/autobyteus-temp',
        workspaceRootPath: '/tmp/autobyteus-temp',
        workspaceConfig: { root_path: '/tmp/autobyteus-temp' },
      },
    };
    agentContextsStoreMock.runs.set('temp-123', {
      config: {
        agentDefinitionId: 'agent-def-1',
        agentDefinitionName: 'SuperAgent',
        workspaceId: 'temp_ws_default',
        workspaceMetadata: { workspaceRootPath: '/tmp/autobyteus-temp' },
      },
      state: {
        currentStatus: 'offline',
        conversation: {
          id: 'temp-123',
          messages: [],
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      },
    });

    const store = useRunHistoryStore();
    // A folder is listed only while it has a listed run (workspace-tree-vs-chooser REQ-009).
    store.workspaceGroups = [buildWorkspaceHistoryGroup({
      workspaceRootPath: '/tmp/autobyteus-temp', workspaceName: 'Listed',
      agents: [{ agentDefinitionId: 'agent-def-1', agentName: 'SuperAgent', runs: [{ runId: 'run-stored', summary: 'Stored', lastActivityAt: '2025-12-31T00:00:00.000Z', isActive: false }] }],
      teamRuns: [],
    })];
    const nodes = store.getTreeNodes();

    expect(nodes).toHaveLength(1);
    expect(nodes[0]).toMatchObject({
      workspaceId: 'temp_ws_default',
      workspaceName: 'Temp Workspace',
      workspaceKind: 'temp',
    });
    expect(nodes[0]?.agents[0]?.runs.find((run) => run.runId === 'temp-123')).toMatchObject({
      runId: 'temp-123',
      source: 'draft',
      isDraft: true,
    });
  });

  it('prefers the fixed temp identity when temp and filesystem descriptors share one root', () => {
    workspaceStoreMock.allWorkspaces = [
      {
        workspaceId: 'agent_ws_duplicate',
        absolutePath: '/tmp/autobyteus-temp',
        workspaceRootPath: '/tmp/autobyteus-temp',
        name: 'Registered duplicate',
        kind: 'filesystem',
        isTemp: false,
      },
      {
        workspaceId: 'temp_ws_default',
        absolutePath: '/tmp/autobyteus-temp',
        workspaceRootPath: '/tmp/autobyteus-temp',
        name: 'Temp Workspace',
        kind: 'temp',
        isTemp: true,
      },
    ];

    const store = useRunHistoryStore();
    // A folder is listed only while it has a listed run (workspace-tree-vs-chooser REQ-009).
    store.workspaceGroups = [buildWorkspaceHistoryGroup({
      workspaceRootPath: '/tmp/autobyteus-temp', workspaceName: 'Listed',
      agents: [{ agentDefinitionId: 'agent-def-1', agentName: 'SuperAgent', runs: [{ runId: 'run-stored', summary: 'Stored', lastActivityAt: '2025-12-31T00:00:00.000Z', isActive: false }] }],
      teamRuns: [],
    })];
    const nodes = store.getTreeNodes();

    expect(nodes).toHaveLength(1);
    expect(nodes[0]).toMatchObject({
      workspaceId: 'temp_ws_default',
      workspaceName: 'Temp Workspace',
      workspaceKind: 'temp',
    });
  });

  it('keeps permanent local standalone contexts visible until history reconciliation dedupes them', () => {
    workspaceStoreMock.allWorkspaces = [
      { workspaceId: 'ws-1', absolutePath: '/ws/a', workspaceRootPath: '/ws/a', name: 'Workspace A' },
    ];
    workspaceStoreMock.workspaces = {
      'ws-1': {
        workspaceId: 'ws-1',
        absolutePath: '/ws/a',
        workspaceRootPath: '/ws/a',
        workspaceConfig: { root_path: '/ws/a' },
      },
    };
    agentContextsStoreMock.runs.set('run-permanent', {
      config: {
        agentDefinitionId: 'agent-def-1',
        agentDefinitionName: 'SuperAgent',
        workspaceId: 'ws-1',
        workspaceMetadata: { workspaceRootPath: '/ws/a' },
      },
      state: {
        currentStatus: 'running',
        conversation: {
          id: 'run-permanent',
          messages: [],
          createdAt: '2026-01-02T00:00:00.000Z',
          updatedAt: '2026-01-02T00:00:00.000Z',
        },
      },
    });

    const store = useRunHistoryStore();
    let rows = store.getTreeNodes()[0]?.agents[0]?.runs ?? [];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      runId: 'run-permanent',
      source: 'local',
      isDraft: false,
    });

    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'Workspace A',
        agents: [
          {
            agentDefinitionId: 'agent-def-1',
            agentName: 'SuperAgent',
            runs: [
              {
                runId: 'run-permanent',
                summary: 'Persisted row',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                status: 'offline',
                isActive: false,
              },
            ],
          },
        ],
        teamRuns: [],
      }),
    ];
    store.refreshRunNavigationTopology('test-history-reconciliation');

    rows = store.getTreeNodes()[0]?.agents[0]?.runs ?? [];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      runId: 'run-permanent',
      source: 'history',
      summary: 'Persisted row',
    });
  });

  it('does not project history-only removed workspace roots without visible descriptors', () => {
    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/removed',
        workspaceName: 'Removed',
        agents: [
          {
            agentDefinitionId: 'agent-def-1',
            agentName: 'SuperAgent',
            runs: [
              {
                runId: 'run-removed',
                summary: 'Removed root history',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                status: 'offline',
                isActive: false,
              },
            ],
          },
        ],
        teamRuns: [],
      }),
    ];

    expect(store.getTreeNodes()).toEqual([]);
  });

  it('preserves failed-stream member statuses without background stream resurrection', async () => {
    queryMock.mockResolvedValue({
      data: {
        listWorkspaceRunHistory: [
          buildWorkspaceHistoryGroup({
            workspaceRootPath: '/ws/a',
            workspaceName: 'a',
            agents: [],
            teamRuns: [
              {
                teamRunId: 'team-live-1',
                teamDefinitionId: 'team-def-1',
                teamDefinitionName: 'Team Alpha',
                coordinatorAddress: '/solution_designer',
                workspaceRootPath: '/ws/a',
                summary: 'Live team task',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                lastKnownStatus: 'ACTIVE',
                status: 'running',
                deleteLifecycle: 'READY',
                isActive: true,
                members: [
                  {
                    memberAddress: '/solution_designer',
                    displayName: 'Solution Designer',
                    agentRunId: 'member-run-solution',
                    workspaceRootPath: '/ws/a',
                    status: 'running',
                  },
                  {
                    memberAddress: '/implementation_engineer',
                    displayName: 'Implementation Engineer',
                    agentRunId: 'member-run-implementation',
                    workspaceRootPath: '/ws/a',
                    status: 'offline',
                  },
                  {
                    memberAddress: '/code_reviewer',
                    displayName: 'Code Reviewer',
                    agentRunId: 'member-run-review',
                    workspaceRootPath: '/ws/a',
                    status: 'offline',
                  },
                ],
              },
            ],
          }),
        ],
      },
      errors: [],
    });
    const solution = testAgentNode('/solution_designer', { displayName: 'Solution Designer', agentRunId: 'member-run-solution' });
    const implementation = testAgentNode('/implementation_engineer', { displayName: 'Implementation Engineer', agentRunId: 'member-run-implementation' });
    const review = testAgentNode('/code_reviewer', { displayName: 'Code Reviewer', agentRunId: 'member-run-review' });
    const liveTeam = buildTestTeamContext({
      teamRunId: 'team-live-1',
      teamDefinitionId: 'team-def-1',
      teamDefinitionName: 'Team Alpha',
      rootChildren: [solution, implementation, review],
      coordinatorAddress: solution.address,
      workspaceRootPath: '/ws/a',
      isActive: true,
      configuration: { workspaceId: 'ws-1', isLocked: false },
    });
    const liveMember = (agentRunId: string) => liveTeam.view.getAgentContext(agentRunId)!;
    liveMember(solution.agentRunId).state.currentStatus = 'offline' as any;
    liveMember(implementation.agentRunId).state.currentStatus = 'idle' as any;
    liveMember(review.agentRunId).state.currentStatus = 'running' as any;
    teamContextsStoreMock.teams.set('team-live-1', liveTeam);
    agentTeamRunStoreMock.isTeamStreamReady.mockReturnValue(false);
    agentTeamRunStoreMock.isTeamStreamReopenRequired.mockImplementation(
      (teamRunId: string) => teamRunId === 'team-live-1',
    );

    const store = useRunHistoryStore();
    await store.fetchTree();

    const context = teamContextsStoreMock.teams.get('team-live-1');
    expect(context.view.isRootTeamActive()).toBe(true);
    expect(liveMember(solution.agentRunId).state.currentStatus).toBe('offline');
    expect(liveMember(implementation.agentRunId).state.currentStatus).toBe('idle');
    expect(liveMember(review.agentRunId).state.currentStatus).toBe('running');
    expect(agentTeamRunStoreMock.connectToTeamStream).not.toHaveBeenCalledWith('team-live-1');

    const teamNode = store.getTeamNodes().find((node) => node.teamRunId === 'team-live-1');
    expect(teamNode?.isActive).toBe(true);
    expect(Object.fromEntries(
      (teamNode?.members || []).map((member) => [member.memberAddress, member.currentStatus]),
    )).toEqual({
      '/solution_designer': 'offline',
      '/implementation_engineer': 'idle',
      '/code_reviewer': 'running',
    });
  });

  it('preserves subscribed single-agent live status during active history refresh', async () => {
    queryMock.mockResolvedValue({
      data: {
        listWorkspaceRunHistory: [
          buildWorkspaceHistoryGroup({
            workspaceRootPath: '/ws/a',
            workspaceName: 'a',
            agents: [
              {
                agentDefinitionId: 'agent-def-1',
                agentName: 'SuperAgent',
                runs: [
                  {
                    runId: 'run-live-1',
                    summary: 'Live task',
                    lastActivityAt: '2026-01-01T00:00:00.000Z',
                    lastKnownStatus: 'ACTIVE',
                    status: 'running',
                    isActive: true,
                  },
                ],
              },
            ],
            teamRuns: [],
          }),
        ],
      },
      errors: [],
    });
    agentContextsStoreMock.runs.set('run-live-1', {
      config: { isLocked: false },
      state: {
        runId: 'run-live-1',
        conversation: { id: 'run-live-1', messages: [] },
        currentStatus: 'running',
      },
      isSubscribed: true,
    });
    agentRunStoreMock.isAgentStreamReady.mockImplementation((runId: string) => runId === 'run-live-1');

    const store = useRunHistoryStore();
    await store.fetchTree();

    const context = agentContextsStoreMock.runs.get('run-live-1');
    expect(context.config.isLocked).toBe(true);
    expect(context.state.currentStatus).toBe('running');
    expect(agentRunStoreMock.connectToAgentStream).not.toHaveBeenCalledWith('run-live-1');
  });

  // autobyteus-541 D-C1 (DEC-002, AC-004): a refresh never puts an Initializing placeholder on an existing context; its
  // stream's snapshot sets the status, and until then the last one shown (and its Send) stays.
  const listActiveRun = (runId: string) => queryMock.mockResolvedValue({
    data: {
      listWorkspaceRunHistory: [
        buildWorkspaceHistoryGroup({
          workspaceRootPath: '/ws/a',
          workspaceName: 'a',
          agents: [{ agentDefinitionId: 'agent-def-1', agentName: 'SuperAgent', runs: [{
            runId, summary: 'Live task', lastActivityAt: '2026-01-01T00:00:00.000Z',
            lastKnownStatus: 'ACTIVE', status: 'running', isActive: true,
          }] }],
          teamRuns: [],
        }),
      ],
    },
    errors: [],
  });
  const existingRun = (runId: string, currentStatus: string) => {
    agentContextsStoreMock.runs.set(runId, {
      config: { isLocked: false },
      state: { runId, conversation: { id: runId, messages: [] }, currentStatus },
    });
    return agentContextsStoreMock.runs.get(runId);
  };

  it.each(['idle', 'running'])('keeps a disconnected active run %s on refresh and reconnects its stream', async (status) => {
    listActiveRun('run-dropped');
    const context = existingRun('run-dropped', status);
    agentRunStoreMock.isAgentStreamReady.mockReturnValue(false);

    await useRunHistoryStore().fetchTree();

    expect(context.state.currentStatus).toBe(status);
    expect(context.config.isLocked).toBe(true);
    expect(agentRunStoreMock.connectToAgentStream).toHaveBeenCalledWith('run-dropped');
  });

  // ARCH-REV-001 N-3: a run started elsewhere stays Offline here until its stream says otherwise (a send to it then
  // marks its activation pending: agentRunStore.spec "marks a resume of a offline run before connecting").
  it('keeps an Offline context whose run became active Offline until its stream, and connects it', async () => {
    listActiveRun('run-started-elsewhere');
    const context = existingRun('run-started-elsewhere', 'offline');
    agentRunStoreMock.isAgentStreamReady.mockReturnValue(false);

    await useRunHistoryStore().fetchTree();

    expect(context.state.currentStatus).toBe('offline');
    expect(agentRunStoreMock.connectToAgentStream).toHaveBeenCalledWith('run-started-elsewhere');
  });

  it('keeps a disconnected active Team\'s member statuses on refresh and reconnects its stream', async () => {
    queryMock.mockResolvedValue({
      data: {
        listWorkspaceRunHistory: [
          buildWorkspaceHistoryGroup({
            workspaceRootPath: '/ws/a',
            workspaceName: 'a',
            agents: [],
            teamRuns: [{
              teamRunId: 'team-dropped', teamDefinitionId: 'team-def-1', teamDefinitionName: 'Team Alpha',
              coordinatorAddress: '/lead', workspaceRootPath: '/ws/a', summary: 'Live team task',
              lastActivityAt: '2026-01-01T00:00:00.000Z', lastKnownStatus: 'ACTIVE', status: 'running',
              deleteLifecycle: 'READY', isActive: true,
              members: [
                { memberAddress: '/lead', displayName: 'Lead', agentRunId: 'member-lead', workspaceRootPath: '/ws/a', status: 'running' },
                { memberAddress: '/worker', displayName: 'Worker', agentRunId: 'member-worker', workspaceRootPath: '/ws/a', status: 'idle' },
              ],
            }],
          }),
        ],
      },
      errors: [],
    });
    const lead = testAgentNode('/lead', { displayName: 'Lead', agentRunId: 'member-lead' });
    const worker = testAgentNode('/worker', { displayName: 'Worker', agentRunId: 'member-worker' });
    const team = buildTestTeamContext({
      teamRunId: 'team-dropped', teamDefinitionId: 'team-def-1', teamDefinitionName: 'Team Alpha',
      rootChildren: [lead, worker], coordinatorAddress: lead.address, workspaceRootPath: '/ws/a', isActive: true,
      configuration: { workspaceId: 'ws-1', isLocked: false },
    });
    team.view.getAgentContext('member-lead')!.state.currentStatus = 'running' as any;
    team.view.getAgentContext('member-worker')!.state.currentStatus = 'idle' as any;
    teamContextsStoreMock.teams.set('team-dropped', team);
    agentTeamRunStoreMock.isTeamStreamReady.mockReturnValue(false);
    agentTeamRunStoreMock.isTeamStreamReopenRequired.mockReturnValue(false);

    await useRunHistoryStore().fetchTree();

    expect(team.view.getAgentContext('member-lead')!.state.currentStatus).toBe('running');
    expect(team.view.getAgentContext('member-worker')!.state.currentStatus).toBe('idle');
    expect(team.view.getAgentContext('member-worker')!.config.isLocked).toBe(true);
    expect(agentTeamRunStoreMock.connectToTeamStream).toHaveBeenCalledWith('team-dropped');
  });

  it('returns backend readiness error on fetchTree when backend is not ready', async () => {
    windowNodeContextStoreMock.waitForBoundBackendReady.mockResolvedValueOnce(false);
    windowNodeContextStoreMock.lastReadyError = 'Backend down';

    const store = useRunHistoryStore();
    await store.fetchTree();

    expect(store.error).toContain('Backend down');
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('opens a run, hydrates projection, selects runContext, and connects stream when active', async () => {
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'GetRunProjection') {
        return {
          data: {
            getRunProjection: {
              runId: 'run-1',
              summary: 'Describe messaging bindings',
              lastActivityAt: '2026-01-01T00:00:00.000Z',
              conversation: [
                { kind: 'message', role: 'user', content: 'hello', ts: 1700000000 },
                { kind: 'message', role: 'assistant', content: 'hi', ts: 1700000010 },
              ],
            },
          },
          errors: [],
        };
      }
      if (query === 'GetRunFileChanges') {
        return {
          data: {
            getRunFileChanges: [],
          },
          errors: [],
        };
      }
      if (query === 'GetAgentRunResumeConfig') {
        return {
          data: {
            getAgentRunResumeConfig: {
              runId: 'run-1',
              isActive: true,
              metadataConfig: {
                agentDefinitionId: 'agent-def-1',
                workspaceRootPath: '/ws/a',
                llmModelIdentifier: 'model-x',
                llmConfig: { temperature: 0.3 },
                autoExecuteTools: false,
                runtimeKind: 'codex_app_server',
                runtimeReference: {
                  runtimeKind: 'codex_app_server',
                  sessionId: 'session-1',
                  threadId: 'thread-1',
                  metadata: { origin: 'test' },
                },
              },
              modelConfigEditability: { editable: true, reason: null },
            },
          },
          errors: [],
        };
      }
      if (query === 'GetRunFileChanges') {
        return {
          data: {
            getRunFileChanges: [],
          },
          errors: [],
        };
      }
      if (query === 'GetTeamCommunicationMessages') {
        return { data: { getTeamCommunicationMessages: [] } };
      }
      throw new Error(`Unexpected query: ${String(query)}`);
    });

    workspaceStoreMock.workspacesFetched = true;
    workspaceStoreMock.allWorkspaces = [
      { workspaceId: 'ws-1', absolutePath: '/ws/a', name: 'a' },
    ];

    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'a',
        agents: [
          {
            agentDefinitionId: 'agent-def-1',
            agentName: 'SuperAgent',
            runs: [
              {
                runId: 'run-1',
                summary: 'Describe messaging bindings',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                lastKnownStatus: 'ACTIVE',
                isActive: true,
              },
            ],
          },
        ],
        teamRuns: [],
      }),
    ];

    await store.openRun('run-1');

    expect(agentContextsStoreMock.upsertProjectionContext).toHaveBeenCalledTimes(1);
    expect(selectionStoreMock.selectRun).toHaveBeenCalledWith('run-1', 'agent');
    expect(agentRunConfigStoreMock.clearConfig).toHaveBeenCalled();
    expect(teamRunConfigStoreMock.clearConfig).toHaveBeenCalled();
    expect(agentRunStoreMock.connectToAgentStream).toHaveBeenCalledWith('run-1');
    expect(store.isRuntimeLockedForRun('run-1')).toBe(true);
    expect(agentContextsStoreMock.upsertProjectionContext).toHaveBeenCalledWith(
      expect.objectContaining({
        // Its own status is not known on the page yet: Initializing until its stream's, never Running (541 D-B1).
        status: 'initializing',
        config: expect.objectContaining({
          runtimeKind: 'codex_app_server',
        }),
      }),
    );
    expect(store.selectedRunId).toBe('run-1');
  });

  // autobyteus-688 C-1 (UC-2): a stopped run's view is its own stream's snapshot.
  it('opens an inactive run offline and connects its stream, whose snapshot is its view', async () => {
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'GetRunProjection') {
        return {
          data: {
            getRunProjection: {
              runId: 'run-2',
              summary: 'Historical run',
              lastActivityAt: '2026-01-01T00:00:00.000Z',
              conversation: [
                { kind: 'message', role: 'user', content: 'hello', ts: 1700000000 },
                { kind: 'message', role: 'assistant', content: 'hi', ts: 1700000010 },
              ],
            },
          },
          errors: [],
        };
      }
      if (query === 'GetRunFileChanges') {
        return {
          data: {
            getRunFileChanges: [],
          },
          errors: [],
        };
      }
      if (query === 'GetAgentRunResumeConfig') {
        return {
          data: {
            getAgentRunResumeConfig: {
              runId: 'run-2',
              isActive: false,
              metadataConfig: {
                agentDefinitionId: 'agent-def-1',
                workspaceRootPath: '/ws/a',
                llmModelIdentifier: 'model-x',
                llmConfig: { temperature: 0.3 },
                autoExecuteTools: false,
              },
              modelConfigEditability: { editable: true, reason: null },
            },
          },
          errors: [],
        };
      }
      if (query === 'GetRunFileChanges') {
        return {
          data: {
            getRunFileChanges: [],
          },
          errors: [],
        };
      }
      if (query === 'GetTeamCommunicationMessages') {
        return { data: { getTeamCommunicationMessages: [] } };
      }
      throw new Error(`Unexpected query: ${String(query)}`);
    });

    workspaceStoreMock.workspacesFetched = true;
    workspaceStoreMock.allWorkspaces = [
      { workspaceId: 'ws-1', absolutePath: '/ws/a', name: 'a' },
    ];

    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'a',
        agents: [
          {
            agentDefinitionId: 'agent-def-1',
            agentName: 'SuperAgent',
            runs: [
              {
                runId: 'run-2',
                summary: 'Historical run',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                status: 'offline',
                lastKnownStatus: 'IDLE',
                isActive: false,
              },
            ],
          },
        ],
        teamRuns: [],
      }),
    ];

    await store.openRun('run-2');

    expect(agentContextsStoreMock.upsertProjectionContext).toHaveBeenCalledWith(
      expect.objectContaining({
        runId: 'run-2',
        status: 'offline',
      }),
    );
    expect(store.isRuntimeLockedForRun('run-2')).toBe(true);
    expect(workspaceStoreMock.resolveWorkspaceMetadataByRootPath).toHaveBeenCalledWith('/ws/a');
    expect(workspaceStoreMock.createWorkspace).not.toHaveBeenCalled();
    expect(agentContextsStoreMock.upsertProjectionContext).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({
          workspaceId: 'ref:/ws/a',
          workspaceMetadata: expect.objectContaining({
            workspaceId: 'ref:/ws/a',
            workspaceRootPath: '/ws/a',
          }),
        }),
      }),
    );
    expect(agentRunStoreMock.connectToAgentStream).toHaveBeenCalledWith('run-2');
    expect(selectionStoreMock.selectRun).toHaveBeenCalledWith('run-2', 'agent');
    expect(store.selectedRunId).toBe('run-2');
  });

  it('trusts history active state and reconnects an agent stream when reopening an active run', async () => {
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'GetRunProjection') {
        return {
          data: {
            getRunProjection: {
              runId: 'run-stale-1',
              summary: 'Stale active run',
              lastActivityAt: '2026-01-01T00:00:00.000Z',
              conversation: [
                { kind: 'message', role: 'user', content: 'hello', ts: 1700000000 },
              ],
            },
          },
          errors: [],
        };
      }
      if (query === 'GetRunFileChanges') {
        return {
          data: {
            getRunFileChanges: [],
          },
          errors: [],
        };
      }
      if (query === 'GetAgentRunResumeConfig') {
        return {
          data: {
            getAgentRunResumeConfig: {
              runId: 'run-stale-1',
              isActive: true,
              metadataConfig: {
                agentDefinitionId: 'agent-def-1',
                workspaceRootPath: '/ws/a',
                llmModelIdentifier: 'model-x',
                llmConfig: null,
                autoExecuteTools: false,
                runtimeKind: 'codex_app_server',
                runtimeReference: null,
              },
              modelConfigEditability: { editable: true, reason: null },
            },
          },
          errors: [],
        };
      }
      if (query === 'GetRunFileChanges') {
        return {
          data: {
            getRunFileChanges: [],
          },
          errors: [],
        };
      }
      if (query === 'GetTeamCommunicationMessages') {
        return { data: { getTeamCommunicationMessages: [] } };
      }
      throw new Error(`Unexpected query: ${String(query)}`);
    });

    workspaceStoreMock.workspacesFetched = true;
    workspaceStoreMock.allWorkspaces = [
      { workspaceId: 'ws-1', absolutePath: '/ws/a', name: 'a' },
    ];

    const store = useRunHistoryStore();
    await store.openRun('run-stale-1');

    expect(agentRunStoreMock.connectToAgentStream).toHaveBeenCalledWith('run-stale-1');
    expect(agentContextsStoreMock.upsertProjectionContext).toHaveBeenCalledWith(
      expect.objectContaining({
        runId: 'run-stale-1',
        // Its own status is not known on the page yet: Initializing until its stream's, never Running (541 D-B1).
        status: 'initializing',
        config: expect.objectContaining({
          isLocked: true,
        }),
      }),
    );
  });

  it('does not clobber live active context state when reopening an already subscribed run', async () => {
    queryMock.mockImplementation(async ({ query }: { query: string }) => {
      if (query === 'GetRunProjection') {
        return {
          data: {
            getRunProjection: {
              runId: 'run-1',
              summary: 'Describe messaging bindings',
              lastActivityAt: '2026-01-01T00:00:00.000Z',
              conversation: [
                { kind: 'message', role: 'user', content: 'hello', ts: 1700000000 },
                { kind: 'message', role: 'assistant', content: 'hi', ts: 1700000010 },
              ],
            },
          },
          errors: [],
        };
      }
      if (query === 'GetRunFileChanges') {
        return {
          data: {
            getRunFileChanges: [],
          },
          errors: [],
        };
      }
      if (query === 'GetAgentRunResumeConfig') {
        return {
          data: {
            getAgentRunResumeConfig: {
              runId: 'run-1',
              isActive: true,
              metadataConfig: {
                agentDefinitionId: 'agent-def-1',
                workspaceRootPath: '/ws/a',
                llmModelIdentifier: 'model-x',
                llmConfig: { temperature: 0.3 },
                autoExecuteTools: false,
              },
              modelConfigEditability: { editable: true, reason: null },
            },
          },
          errors: [],
        };
      }
      if (query === 'GetRunFileChanges') {
        return {
          data: {
            getRunFileChanges: [],
          },
          errors: [],
        };
      }
      if (query === 'GetTeamCommunicationMessages') {
        return { data: { getTeamCommunicationMessages: [] } };
      }
      throw new Error(`Unexpected query: ${String(query)}`);
    });

    workspaceStoreMock.workspacesFetched = true;
    workspaceStoreMock.allWorkspaces = [
      { workspaceId: 'ws-1', absolutePath: '/ws/a', name: 'a' },
    ];

    agentContextsStoreMock.runs.set('run-1', {
      isSubscribed: true,
      config: {
        agentDefinitionId: 'agent-def-1',
        agentDefinitionName: 'SuperAgent',
        agentAvatarUrl: 'https://a',
        llmModelIdentifier: 'model-old',
        workspaceId: 'ws-1',
        autoExecuteTools: true,
        llmConfig: null,
        isLocked: false,
      },
      state: {
        agentRunId: 'run-1',
        currentStatus: 'idle',
        conversation: {
          id: 'run-1',
          messages: [{ type: 'user', text: 'existing', timestamp: new Date(), contextFilePaths: [] }],
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:01.000Z',
          agentDefinitionId: 'agent-def-1',
        },
      },
    });
    agentRunStoreMock.isAgentStreamReady.mockImplementation((runId: string) => runId === 'run-1');
    const store = useRunHistoryStore();
    await store.openRun('run-1');

    expect(agentContextsStoreMock.upsertProjectionContext).not.toHaveBeenCalled();
    expect(agentContextsStoreMock.patchConfigOnly).toHaveBeenCalledWith(
      'run-1',
      expect.objectContaining({
        llmModelIdentifier: 'model-x',
        isLocked: true,
      }),
    );
    const context = agentContextsStoreMock.runs.get('run-1');
    expect(context.state.currentStatus).toBe('idle');
    expect(context.state.conversation.messages[0]?.text).toBe('existing');
  });

  it('reuses an existing workspace id when local cache has matching root path', async () => {
    workspaceStoreMock.workspacesFetched = true;
    workspaceStoreMock.allWorkspaces = [
      { workspaceId: 'stale-ws-id', absolutePath: '/ws/a', name: 'a' },
    ];

    const store = useRunHistoryStore();
    const workspaceId = await store.ensureWorkspaceByRootPath('/ws/a');

    expect(workspaceId).toBe('stale-ws-id');
    expect(workspaceStoreMock.createWorkspace).not.toHaveBeenCalled();
  });

  it('fetches workspaces before creating one when cache is not loaded yet', async () => {
    workspaceStoreMock.workspacesFetched = false;
    workspaceStoreMock.fetchAllWorkspaces.mockImplementation(async () => {
      workspaceStoreMock.workspacesFetched = true;
      workspaceStoreMock.allWorkspaces = [
        { workspaceId: 'resolved-ws-id', absolutePath: '/ws/a', name: 'a' },
      ];
    });

    const store = useRunHistoryStore();
    const workspaceId = await store.ensureWorkspaceByRootPath('/ws/a');

    expect(workspaceStoreMock.fetchAllWorkspaces).toHaveBeenCalledTimes(1);
    expect(workspaceId).toBe('resolved-ws-id');
    expect(workspaceStoreMock.createWorkspace).not.toHaveBeenCalled();
  });

  it('projects persisted history and temp drafts into workspace tree', () => {
    const store = useRunHistoryStore();
    store.agentAvatarByDefinitionId = {
      'agent-def-1': 'https://a',
    };
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'Alpha',
        agents: [
          {
            agentDefinitionId: 'agent-def-1',
            agentName: 'SuperAgent',
            runs: [
              {
                runId: 'run-1',
                summary: 'Persisted run',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                lastKnownStatus: 'IDLE',
                isActive: false,
              },
            ],
          },
        ],
        teamRuns: [],
      }),
    ];

    workspaceStoreMock.allWorkspaces = [
      { workspaceId: 'ws-1', absolutePath: '/ws/a', name: 'Alpha' },
      { workspaceId: 'ws-2', absolutePath: '/ws/b', name: 'Beta' },
    ];
    workspaceStoreMock.workspaces = {
      'ws-1': { workspaceId: 'ws-1', absolutePath: '/ws/a', name: 'Alpha', workspaceConfig: {} },
      'ws-2': { workspaceId: 'ws-2', absolutePath: '/ws/b', name: 'Beta', workspaceConfig: {} },
    };

    agentContextsStoreMock.runs.set('temp-1', {
      config: {
        workspaceId: 'ws-1',
        agentDefinitionId: 'agent-def-1',
        agentDefinitionName: 'SuperAgent',
      },
      state: {
        currentStatus: 'offline',
        conversation: {
          id: 'temp-1',
          messages: [],
          createdAt: '2026-01-02T00:00:00.000Z',
          updatedAt: '2026-01-02T00:00:00.000Z',
        },
      },
    });

    const nodes = store.getTreeNodes();

    // Beta has no run, so the Workspaces view does not list it (workspace-tree-vs-chooser REQ-009).
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.workspaceRootPath).toBe('/ws/a');

    const alphaAgent = nodes[0]?.agents[0];
    expect(alphaAgent?.agentAvatarUrl).toBe('https://a');
    expect(alphaAgent?.runs.map(run => run.runId)).toEqual(['temp-1', 'run-1']);
    expect(alphaAgent?.runs[0]?.source).toBe('draft');
    expect(alphaAgent?.runs[1]?.source).toBe('history');

    expect(nodes.some((node) => node.workspaceRootPath === '/ws/b')).toBe(false);
  });

  it('pruneWorkspace clears global agent selection when the selected run belongs to the removed workspace', () => {
    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'Alpha',
        agents: [
          {
            agentDefinitionId: 'agent-def-1',
            agentName: 'SuperAgent',
            runs: [
              {
                runId: 'run-removed',
                summary: 'Removed workspace run',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                lastKnownStatus: 'IDLE',
                isActive: false,
              },
            ],
          },
        ],
        teamRuns: [],
      }),
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/b',
        workspaceName: 'Beta',
        agents: [],
        teamRuns: [],
      }),
    ];
    store.selectedRunId = 'run-removed';
    selectionStoreMock.selectedType = 'agent';
    selectionStoreMock.selectedRunId = 'run-removed';

    store.pruneWorkspace('ws-a', '/ws/a');

    expect(selectionStoreMock.clearSelection).toHaveBeenCalledTimes(1);
    expect(store.selectedRunId).toBeNull();
    expect(store.workspaceGroups.map((group) => group.workspaceRootPath)).toEqual(['/ws/b']);
  });

  it('pruneWorkspace clears global team selection when the selected team belongs to the removed workspace', () => {
    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'Alpha',
        agents: [],
        teamRuns: [
          {
            teamRunId: 'team-removed',
            teamDefinitionId: 'team-def-1',
            teamDefinitionName: 'Team Alpha',
            workspaceRootPath: '/ws/a',
            summary: 'Removed workspace team',
            lastActivityAt: '2026-01-01T00:00:00.000Z',
            lastKnownStatus: 'IDLE',
            deleteLifecycle: 'READY',
            isActive: false,
            members: [],
          },
        ],
      }),
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/b',
        workspaceName: 'Beta',
        agents: [],
        teamRuns: [],
      }),
    ];
    store.selectedTeamRunId = 'team-removed';
    store.selectedTeamMemberAddress = '/super_agent';
    selectionStoreMock.selectedType = 'team';
    selectionStoreMock.selectedRunId = 'team-removed';

    store.pruneWorkspace('ws-a', '/ws/a');

    expect(selectionStoreMock.clearSelection).toHaveBeenCalledTimes(1);
    expect(store.selectedTeamRunId).toBeNull();
    expect(store.selectedTeamMemberAddress).toBeNull();
    expect(store.workspaceGroups.map((group) => group.workspaceRootPath)).toEqual(['/ws/b']);
  });

  it('overlays persisted run status with matching live context only', () => {
    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'Alpha',
        agents: [
          {
            agentDefinitionId: 'agent-def-1',
            agentName: 'SuperAgent',
            runs: [
              {
                runId: 'run-a',
                summary: 'Run A',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                lastKnownStatus: 'IDLE',
                isActive: false,
              },
              {
                runId: 'run-b',
                summary: 'Run B',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                lastKnownStatus: 'IDLE',
                isActive: false,
              },
            ],
          },
        ],
        teamRuns: [],
      }),
    ];

    workspaceStoreMock.allWorkspaces = [
      { workspaceId: 'ws-1', absolutePath: '/ws/a', name: 'Alpha' },
    ];

    agentContextsStoreMock.runs.set('run-b', {
      config: {
        workspaceId: 'ws-1',
        agentDefinitionId: 'agent-def-1',
        agentDefinitionName: 'SuperAgent',
      },
      state: {
        currentStatus: 'running',
        conversation: {
          id: 'run-b',
          messages: [],
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-03T00:00:00.000Z',
        },
      },
    });

    const nodes = store.getTreeNodes();
    const runA = nodes[0]?.agents[0]?.runs.find((run) => run.runId === 'run-a');
    const runB = nodes[0]?.agents[0]?.runs.find((run) => run.runId === 'run-b');

    expect(runA?.isActive).toBe(false);
    expect(runA?.lastKnownStatus).toBe('IDLE');
    expect(runB?.isActive).toBe(true);
    expect(runB?.lastKnownStatus).toBe('ACTIVE');
    expect(runB?.lastActivityAt).toBe('2026-01-03T00:00:00.000Z');
  });

  it('workspace-tree-vs-chooser VIS-017: a draft-only folder appears with the first sent message (a patch outside the listed folders rebuilds)', () => {
    const store = useRunHistoryStore();
    workspaceStoreMock.allWorkspaces = [{ workspaceId: 'ws-1', absolutePath: '/ws/a', name: 'Alpha' }];
    workspaceStoreMock.workspaces = { 'ws-1': { workspaceId: 'ws-1', absolutePath: '/ws/a', name: 'Alpha', workspaceConfig: {} } };
    const draft = {
      config: { workspaceId: 'ws-1', agentDefinitionId: 'agent-def-1', agentDefinitionName: 'SuperAgent' },
      state: {
        currentStatus: 'offline',
        conversation: { id: 'temp-1', messages: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
      },
    };
    agentContextsStoreMock.runs.set('temp-1', draft);
    expect(store.getTreeNodes()).toEqual([]);

    // Sent: the prepared run takes its permanent ID and starts.
    agentContextsStoreMock.runs.delete('temp-1');
    agentContextsStoreMock.runs.set('run-sent', { ...draft, state: { ...draft.state, currentStatus: 'initializing' } });
    const changed = store.applyRunNavigationEffect(
      { kind: 'standalone', runId: 'run-sent', currentStatus: 'initializing' as never },
      { kind: 'PRESENTATION', occurredAt: '2026-01-01T00:00:01.000Z' },
    );

    expect(changed).toBe(true);
    expect(store.getTreeNodes().map((node) => node.workspaceRootPath)).toEqual(['/ws/a']);
    expect(store.getTreeNodes()[0]?.agents[0]?.runs.map((run) => [run.runId, run.source])).toEqual([['run-sent', 'local']]);
  });

  it('projects offline draft contexts as inactive in tree projection', () => {
    const store = useRunHistoryStore();
    // A folder is listed only while it has a listed run (workspace-tree-vs-chooser REQ-009).
    store.workspaceGroups = [buildWorkspaceHistoryGroup({
      workspaceRootPath: '/ws/a', workspaceName: 'Listed',
      agents: [{ agentDefinitionId: 'agent-def-1', agentName: 'SuperAgent', runs: [{ runId: 'run-stored', summary: 'Stored', lastActivityAt: '2025-12-31T00:00:00.000Z', isActive: false }] }],
      teamRuns: [],
    })];
    workspaceStoreMock.allWorkspaces = [
      { workspaceId: 'ws-1', absolutePath: '/ws/a', name: 'Alpha' },
    ];
    workspaceStoreMock.workspaces = {
      'ws-1': { workspaceId: 'ws-1', absolutePath: '/ws/a', name: 'Alpha', workspaceConfig: {} },
    };

    agentContextsStoreMock.runs.set('temp-1', {
      config: {
        workspaceId: 'ws-1',
        agentDefinitionId: 'agent-def-1',
        agentDefinitionName: 'SuperAgent',
      },
      state: {
        currentStatus: 'offline',
        conversation: {
          id: 'temp-1',
          messages: [],
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-03T00:00:00.000Z',
        },
      },
    });

    const nodes = store.getTreeNodes();
    const draft = nodes[0]?.agents[0]?.runs.find((run) => run.runId === 'temp-1');

    expect(draft?.source).toBe('draft');
    expect(draft?.isActive).toBe(false);
    expect(draft?.currentStatus).toBe('offline');
    expect(draft?.lastKnownStatus).toBe('IDLE');
  });

  it('selectTreeRun delegates to openRun for history rows', async () => {
    const store = useRunHistoryStore();
    const openRunSpy = vi.spyOn(store, 'openRun').mockResolvedValue({ disposition: 'committed' });

    await store.selectTreeRun(asRunTreeRow({
      runId: 'run-1',
      summary: 'Persisted run',
      lastActivityAt: '2026-01-01T00:00:00.000Z',
      currentStatus: 'offline' as any,
      lastKnownStatus: 'IDLE',
      isActive: false,
      source: 'history',
      isDraft: false,
    }));

    expect(openRunSpy).toHaveBeenCalledWith('run-1', expect.objectContaining({ selectionIntent: expect.any(Object) }));
  });

  it('selectTreeRun selects local temp context for draft rows', async () => {
    const store = useRunHistoryStore();
    agentContextsStoreMock.runs.set('temp-1', {
      config: { workspaceId: 'ws-1' },
      state: { conversation: { messages: [] } },
    });

    await store.selectTreeRun(asRunTreeRow({
      runId: 'temp-1',
      summary: 'New - SuperAgent',
      lastActivityAt: '2026-01-01T00:00:00.000Z',
      currentStatus: 'offline' as any,
      lastKnownStatus: 'IDLE',
      isActive: false,
      source: 'draft',
      isDraft: true,
    }));

    expect(selectionStoreMock.selectRun).toHaveBeenCalledWith('temp-1', 'agent');
    expect(store.selectedRunId).toBe('temp-1');
    expect(agentRunConfigStoreMock.clearConfig).toHaveBeenCalled();
    expect(teamRunConfigStoreMock.clearConfig).toHaveBeenCalled();
  });

  // Current rooted Team history, selection, transient task execution, and lazy hydration
  // are maintained in the focused runHistoryNavigationProjection, runHistoryTeamRows,
  // runHistoryTeamExecutionRows, teamRunOpenCoordinator, and historical integration suites.

  it('deleteRun removes local state and refreshes tree when backend succeeds', async () => {
    mutateMock.mockResolvedValueOnce({
      data: {
        deleteStoredRun: {
          success: true,
          message: 'Run deleted.',
        },
      },
      errors: [],
    });

    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'a',
        agents: [
          {
            agentDefinitionId: 'agent-def-1',
            agentName: 'SuperAgent',
            runs: [
              {
                runId: 'run-1',
                summary: 'Persisted run',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                lastKnownStatus: 'IDLE',
                isActive: false,
              },
            ],
          },
        ],
        teamRuns: [],
      }),
    ];
    store.resumeConfigByRunId = {
      'run-1': {
        runId: 'run-1',
        isActive: false,
        metadataConfig: {
          agentDefinitionId: 'agent-def-1',
          workspaceRootPath: '/ws/a',
          llmModelIdentifier: 'model-x',
          llmConfig: null,
          autoExecuteTools: false,
        },
        modelConfigEditability: { editable: true, reason: null },
      },
    };
    store.selectedRunId = 'run-1';

    selectionStoreMock.selectedType = 'agent';
    selectionStoreMock.selectedRunId = 'run-1';
    agentContextsStoreMock.runs.set('run-1', {
      config: { workspaceId: 'ws-1' },
      state: { conversation: { messages: [] } },
    });

    const refreshSpy = vi.spyOn(store, 'refreshTreeQuietly').mockResolvedValue(undefined);
    const deleted = await store.deleteRun('run-1');

    expect(deleted).toBe(true);
    expect(mutateMock).toHaveBeenCalledTimes(1);
    expect(agentContextsStoreMock.removeRun).toHaveBeenCalledWith('run-1');
    expect(store.selectedRunId).toBeNull();
    expect(store.resumeConfigByRunId['run-1']).toBeUndefined();
    expect(store.workspaceGroups).toEqual([]);
    expect(refreshSpy).toHaveBeenCalledTimes(1);
  });

  it('deleteRun does not mutate local state when backend rejects deletion', async () => {
    mutateMock.mockResolvedValueOnce({
      data: {
        deleteStoredRun: {
          success: false,
          message: 'Run is active.',
        },
      },
      errors: [],
    });

    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'a',
        agents: [
          {
            agentDefinitionId: 'agent-def-1',
            agentName: 'SuperAgent',
            runs: [
              {
                runId: 'run-1',
                summary: 'Persisted run',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                lastKnownStatus: 'IDLE',
                isActive: false,
              },
            ],
          },
        ],
        teamRuns: [],
      }),
    ];

    const deleted = await store.deleteRun('run-1');

    expect(deleted).toBe(false);
    expect(store.workspaceGroups[0]?.agentDefinitions[0]?.runs[0]?.runId).toBe('run-1');
    expect(agentContextsStoreMock.removeRun).not.toHaveBeenCalled();
  });

  it('deleteRun rejects draft run IDs without backend mutation call', async () => {
    const store = useRunHistoryStore();
    const deleted = await store.deleteRun('temp-123');

    expect(deleted).toBe(false);
    expect(mutateMock).not.toHaveBeenCalled();
  });

  it('archiveRun removes local state and refreshes tree when backend succeeds', async () => {
    mutateMock.mockResolvedValueOnce({
      data: {
        archiveStoredRun: {
          success: true,
          message: 'Run archived.',
        },
      },
      errors: [],
    });

    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'a',
        agents: [
          {
            agentDefinitionId: 'agent-def-1',
            agentName: 'SuperAgent',
            runs: [
              {
                runId: 'run-1',
                summary: 'Persisted run',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                lastKnownStatus: 'IDLE',
                isActive: false,
              },
            ],
          },
        ],
        teamRuns: [],
      }),
    ];
    store.resumeConfigByRunId = {
      'run-1': {
        runId: 'run-1',
        isActive: false,
        metadataConfig: {
          agentDefinitionId: 'agent-def-1',
          workspaceRootPath: '/ws/a',
          llmModelIdentifier: 'model-x',
          llmConfig: null,
          autoExecuteTools: false,
        },
        modelConfigEditability: { editable: true, reason: null },
      },
    };
    store.selectedRunId = 'run-1';
    selectionStoreMock.selectedType = 'agent';
    selectionStoreMock.selectedRunId = 'run-1';
    agentContextsStoreMock.runs.set('run-1', {
      config: { workspaceId: 'ws-1' },
      state: { conversation: { messages: [] } },
    });

    const refreshSpy = vi.spyOn(store, 'refreshTreeQuietly').mockResolvedValue(undefined);
    const archived = await store.archiveRun('run-1');

    expect(archived).toBe(true);
    expect(mutateMock).toHaveBeenCalledWith(expect.objectContaining({
      variables: { runId: 'run-1' },
    }));
    expect(agentContextsStoreMock.removeRun).toHaveBeenCalledWith('run-1');
    expect(selectionStoreMock.clearSelection).toHaveBeenCalledTimes(1);
    expect(store.selectedRunId).toBeNull();
    expect(store.resumeConfigByRunId['run-1']).toBeUndefined();
    expect(store.workspaceGroups).toEqual([]);
    expect(refreshSpy).toHaveBeenCalledTimes(1);
  });

  it('CR-461-087: archiveRuns keeps each refused run\'s reason from the server, for every kind; a transport error gives none', async () => {
    const reason = "This run can't be archived while a run it delegated to is working (/fact_checker_924b).";
    mutateMock
      .mockResolvedValueOnce({ data: { archiveStoredRun: { success: true, message: 'Run archived.' } }, errors: [] })
      .mockResolvedValueOnce({ data: { archiveStoredRun: { success: false, message: reason } }, errors: [] })
      .mockResolvedValueOnce({ data: { archiveStoredTeamRun: { success: false, message: 'Team run is active.' } }, errors: [] })
      .mockRejectedValueOnce(new Error('network down'));
    const store = useRunHistoryStore();
    vi.spyOn(store, 'refreshTreeQuietly').mockResolvedValue(undefined);
    vi.spyOn(store, 'refreshRunNavigationTopology').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const outcome = await store.archiveRuns({ agentRunIds: ['run-1', 'run-2'], teamRunIds: ['team-1'], orgRunIds: ['org-1'] });
    expect(outcome).toEqual({ archivedRunIds: ['run-1'], failedRunIds: ['run-2', 'team-1', 'org-1'], failureReasons: [reason, 'Team run is active.'] });
  });

  it('archiveRun does not mutate local state when backend rejects archive', async () => {
    mutateMock.mockResolvedValueOnce({
      data: {
        archiveStoredRun: {
          success: false,
          message: 'Run is active.',
        },
      },
      errors: [],
    });

    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'a',
        agents: [
          {
            agentDefinitionId: 'agent-def-1',
            agentName: 'SuperAgent',
            runs: [
              {
                runId: 'run-1',
                summary: 'Persisted run',
                lastActivityAt: '2026-01-01T00:00:00.000Z',
                lastKnownStatus: 'IDLE',
                isActive: false,
              },
            ],
          },
        ],
        teamRuns: [],
      }),
    ];

    const archived = await store.archiveRun('run-1');

    expect(archived).toBe(false);
    expect(store.workspaceGroups[0]?.agentDefinitions[0]?.runs[0]?.runId).toBe('run-1');
    expect(agentContextsStoreMock.removeRun).not.toHaveBeenCalled();
  });

  it('archiveRun rejects draft run IDs without backend mutation call', async () => {
    const store = useRunHistoryStore();
    const archived = await store.archiveRun('temp-123');

    expect(archived).toBe(false);
    expect(mutateMock).not.toHaveBeenCalled();
  });

  it('archiveTeamRun removes local team state and refreshes tree when backend succeeds', async () => {
    mutateMock.mockResolvedValueOnce({
      data: {
        archiveStoredTeamRun: {
          success: true,
          message: 'Team archived.',
        },
      },
      errors: [],
    });

    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'a',
        agents: [],
        teamRuns: [
          {
            teamRunId: 'team-1',
            teamDefinitionId: 'team-def-1',
            teamDefinitionName: 'Team Alpha',
            workspaceRootPath: '/ws/a',
            summary: 'Team task',
            lastActivityAt: '2026-01-01T00:00:00.000Z',
            lastKnownStatus: 'IDLE',
            deleteLifecycle: 'READY',
            isActive: false,
            members: [],
          },
        ],
      }),
    ];
    store.teamResumeConfigByTeamRunId = {
      'team-1': {
        teamRunId: 'team-1',
        isActive: false,
        executionTree: buildTestTeamContext({
          teamRunId: 'team-1', coordinatorAddress: '/super_agent',
          rootChildren: [testAgentNode('/super_agent', { agentRunId: 'super-agent-run' })],
        }).view.getExecutionTree(),
        modelConfigEditability: { editable: true, reason: null },
      },
    };
    store.selectedTeamRunId = 'team-1';
    store.selectedTeamMemberAddress = '/super_agent';
    selectionStoreMock.selectedType = 'team';
    selectionStoreMock.selectedRunId = 'team-1';
    teamContextsStoreMock.teams.set('team-1', { teamRunId: 'team-1' });

    const refreshSpy = vi.spyOn(store, 'refreshTreeQuietly').mockResolvedValue(undefined);
    const archived = await store.archiveTeamRun('team-1');

    expect(archived).toBe(true);
    expect(mutateMock).toHaveBeenCalledWith(expect.objectContaining({
      variables: { teamRunId: 'team-1' },
    }));
    expect(teamContextsStoreMock.removeTeamContext).toHaveBeenCalledWith('team-1');
    expect(selectionStoreMock.clearSelection).toHaveBeenCalledTimes(1);
    expect(store.selectedTeamRunId).toBeNull();
    expect(store.selectedTeamMemberAddress).toBeNull();
    expect(store.teamResumeConfigByTeamRunId['team-1']).toBeUndefined();
    expect(store.workspaceGroups).toEqual([]);
    expect(refreshSpy).toHaveBeenCalledTimes(1);
  });

  it('archiveTeamRun leaves local state unchanged when backend rejects archive', async () => {
    mutateMock.mockResolvedValueOnce({
      data: {
        archiveStoredTeamRun: {
          success: false,
          message: 'Team is active.',
        },
      },
      errors: [],
    });

    const store = useRunHistoryStore();
    store.workspaceGroups = [
      buildWorkspaceHistoryGroup({
        workspaceRootPath: '/ws/a',
        workspaceName: 'a',
        agents: [],
        teamRuns: [
          {
            teamRunId: 'team-1',
            teamDefinitionId: 'team-def-1',
            teamDefinitionName: 'Team Alpha',
            workspaceRootPath: '/ws/a',
            summary: 'Team task',
            lastActivityAt: '2026-01-01T00:00:00.000Z',
            lastKnownStatus: 'IDLE',
            deleteLifecycle: 'READY',
            isActive: false,
            members: [],
          },
        ],
      }),
    ];

    const archived = await store.archiveTeamRun('team-1');

    expect(archived).toBe(false);
    expect(flattenWorkspaceGroupTeamRuns(store.workspaceGroups[0])[0]?.teamRunId).toBe('team-1');
    expect(teamContextsStoreMock.removeTeamContext).not.toHaveBeenCalled();
  });

  it.each([
    ["archive", "archiveStoredAgentOrgRun"],
    ["delete", "deleteStoredAgentOrgRun"],
  ] as const)("%sAgentOrgRun prunes and releases only the exact root after authoritative success", async (kind, resultKey) => {
    mutateMock.mockResolvedValueOnce({
      data: { [resultKey]: { success: true, message: "completed", orgRunId: "org-target" } },
      errors: [],
    });
    const store = useRunHistoryStore();
    store.agentOrgHistory = parseAgentOrgHistoryItems([
      buildAgentOrgHistoryRow({ rootRunId: "org-target" }),
      buildAgentOrgHistoryRow({ rootRunId: "org-sibling" }),
    ]);
    const refreshSpy = vi.spyOn(store, "refreshTreeQuietly").mockResolvedValue(undefined);

    const changed = kind === "archive"
      ? await store.archiveAgentOrgRun("org-target")
      : await store.deleteAgentOrgRun("org-target");

    expect(changed).toBe(true);
    expect(mutateMock).toHaveBeenCalledWith(expect.objectContaining({ variables: { orgRunId: "org-target" } }));
    expect(store.agentOrgHistory.map((run) => run.rootRunId)).toEqual(["org-sibling"]);
    expect(agentOrgContextsStoreMock.releaseContext).toHaveBeenCalledExactlyOnceWith("org-target");
    expect(refreshSpy).toHaveBeenCalledOnce();
  });

  it("keeps AgentOrg rows and contexts when mutation fails or returns a mismatched identity", async () => {
    mutateMock.mockResolvedValueOnce({
      data: { archiveStoredAgentOrgRun: { success: false, message: "active", orgRunId: null } }, errors: [],
    }).mockResolvedValueOnce({
      data: { deleteStoredAgentOrgRun: { success: true, message: "wrong", orgRunId: "org-other" } }, errors: [],
    });
    const store = useRunHistoryStore();
    store.agentOrgHistory = parseAgentOrgHistoryItems([buildAgentOrgHistoryRow({ rootRunId: "org-target" })]);

    await expect(store.archiveAgentOrgRun("org-target")).resolves.toBe(false);
    await expect(store.deleteAgentOrgRun("org-target")).resolves.toBe(false);

    expect(store.agentOrgHistory.map((run) => run.rootRunId)).toEqual(["org-target"]);
    expect(agentOrgContextsStoreMock.releaseContext).not.toHaveBeenCalled();
  });

  // A run that left the server's history (deleted or archived from another window or client) leaves its own group.
  describe('top-level rows of runs that left the history', () => {
    const WS = '/ws/a';
    const agentRow = (runId: string, createdAt: string) => ({ runId, summary: runId, createdAt, isActive: false, lastKnownStatus: 'IDLE' });
    const teamRow = (teamRunId: string) => ({
      teamRunId, teamDefinitionId: 'team-def-1', teamDefinitionName: 'Team Alpha', workspaceRootPath: WS, summary: teamRunId,
      lastActivityAt: '2026-01-01T00:00:00.000Z', isActive: false, deleteLifecycle: 'READY', members: [],
    });
    /** What the server lists from now on (agent history: the newest runs per agent; team history: every run). */
    const serveHistory = (agentRuns: Array<[string, string]>, teamRunIds: string[]) => {
      queryMock.mockImplementation(async ({ query }: { query: string }) => {
        if (query === 'ListWorkspaceRunHistory') return { errors: [], data: { listWorkspaceRunHistory: [buildWorkspaceHistoryGroup({
          workspaceRootPath: WS, workspaceName: 'a',
          agents: agentRuns.length ? [{ agentDefinitionId: 'agent-def-1', agentName: 'SuperAgent',
            runs: agentRuns.map(([runId, createdAt]) => agentRow(runId, createdAt)) }] : [],
          teamRuns: teamRunIds.map(teamRow),
        })] } };
        if (query === 'ListCollaborationRootHistory') return { errors: [], data: { listCollaborationRootHistory: [] } };
        throw new Error(`Unexpected query: ${String(query)}`);
      });
    };
    /** A run this session opened (from a history row or newly created): its context is held whatever the server lists. */
    const holdAgentContext = (runId: string) => agentContextsStoreMock.runs.set(runId, {
      config: { agentDefinitionId: 'agent-def-1', agentDefinitionName: 'SuperAgent', workspaceId: null, workspaceMetadata: { workspaceRootPath: WS } },
      state: { runId, currentStatus: 'idle', conversation: { id: runId, messages: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' } },
    });
    const holdTeamContext = (teamRunId: string) => teamContextsStoreMock.teams.set(teamRunId, buildTestTeamContext({
      teamRunId, teamDefinitionId: 'team-def-1', teamDefinitionName: 'Team Alpha', workspaceRootPath: WS,
      rootChildren: [testAgentNode('/coordinator', { agentRunId: `${teamRunId}-coordinator` })],
    }));
    const shownAgentRuns = (store: ReturnType<typeof useRunHistoryStore>) =>
      store.getTreeNodes().flatMap((workspace) => workspace.agents.flatMap((agent) => agent.runs.map((run) => run.runId))).sort();
    const shownTeamRuns = (store: ReturnType<typeof useRunHistoryStore>) => store.getTeamNodes().map((team) => team.teamRunId).sort();

    beforeEach(() => {
      workspaceStoreMock.allWorkspaces = [{ workspaceId: 'ws-a', absolutePath: WS, workspaceRootPath: WS, name: 'a' }];
      workspaceStoreMock.workspaces = { 'ws-a': workspaceStoreMock.allWorkspaces[0] };
    });

    it('drops an open agent run and an open team run once a later read no longer lists them, and shows them again if listed', async () => {
      holdAgentContext('run-open');
      holdTeamContext('team-open');
      const store = useRunHistoryStore();
      serveHistory([['run-other', '2026-01-02T00:00:00.000Z'], ['run-open', '2026-01-01T00:00:00.000Z']], ['team-open', 'team-other']);
      await store.fetchTree();
      expect(shownAgentRuns(store)).toEqual(['run-open', 'run-other']);
      expect(shownTeamRuns(store)).toEqual(['team-open', 'team-other']);

      // Removed from the history elsewhere (another window or client): the server no longer lists them.
      serveHistory([['run-other', '2026-01-02T00:00:00.000Z']], ['team-other']);
      await store.fetchTree();
      expect(shownAgentRuns(store)).toEqual(['run-other']);
      expect(shownTeamRuns(store)).toEqual(['team-other']);
      // Their contexts stay usable (shown under the coordinator).
      expect(agentContextsStoreMock.runs.has('run-open')).toBe(true);
      expect(teamContextsStoreMock.teams.has('team-open')).toBe(true);

      serveHistory([['run-other', '2026-01-02T00:00:00.000Z'], ['run-open', '2026-01-01T00:00:00.000Z']], ['team-open', 'team-other']);
      await store.fetchTree();
      expect(shownAgentRuns(store)).toEqual(['run-open', 'run-other']);
      expect(shownTeamRuns(store)).toEqual(['team-open', 'team-other']);
    });

    it('keeps an open agent run that only fell out of the per-agent window, and drops it once a read would have listed it', async () => {
      holdAgentContext('run-open');
      const newer = (count: number) => Array.from({ length: count }, (_, index): [string, string] =>
        [`run-${index}`, `2026-02-0${index + 1}T00:00:00.000Z`]);
      const store = useRunHistoryStore();
      serveHistory([...newer(5), ['run-open', '2026-01-01T00:00:00.000Z']], []);
      await store.fetchTree();
      expect(shownAgentRuns(store)).toContain('run-open');

      // Six newer runs fill the window (limit 6): the open run is older than all of them, so it may still be in the history.
      serveHistory(newer(6), []);
      await store.fetchTree();
      expect(shownAgentRuns(store)).toContain('run-open');

      // A read with room for it that still leaves it out: it left the history.
      serveHistory(newer(2), []);
      await store.fetchTree();
      expect(shownAgentRuns(store)).toEqual(['run-0', 'run-1']);
    });

    it('never drops a run no read has listed yet (a run created this session)', async () => {
      holdAgentContext('run-new');
      const store = useRunHistoryStore();
      serveHistory([['run-other', '2026-01-02T00:00:00.000Z']], []);
      await store.fetchTree();
      await store.fetchTree();
      expect(shownAgentRuns(store)).toEqual(['run-new', 'run-other']);
    });

    it('archiving an open team run takes it out of its group, and the next read keeps it out', async () => {
      holdTeamContext('team-open');
      const store = useRunHistoryStore();
      serveHistory([], ['team-open', 'team-other']);
      await store.fetchTree();
      mutateMock.mockResolvedValueOnce({ data: { archiveStoredTeamRun: { success: true, message: 'Team archived.' } }, errors: [] });
      // The team history leaves out an archived run that is not active.
      serveHistory([], ['team-other']);
      expect(await store.archiveTeamRun('team-open')).toBe(true);
      expect(teamContextsStoreMock.removeTeamContext).toHaveBeenCalledWith('team-open');
      expect(shownTeamRuns(store)).toEqual(['team-other']);
    });
  });

  describe('group archive', () => {
    const agentGroupWorkspace = (runIds: string[]) => buildWorkspaceHistoryGroup({
      workspaceRootPath: '/ws/a',
      workspaceName: 'a',
      agents: [{
        agentDefinitionId: 'agent-def-1',
        agentName: 'SuperAgent',
        runs: runIds.map((runId) => ({
          runId,
          summary: runId,
          lastActivityAt: '2026-01-01T00:00:00.000Z',
          lastKnownStatus: 'IDLE',
          isActive: false,
        })),
      }],
      teamRuns: [],
    });
    const teamGroupWorkspace = (teamRunIds: string[]) => buildWorkspaceHistoryGroup({
      workspaceRootPath: '/ws/a',
      workspaceName: 'a',
      agents: [],
      teamRuns: teamRunIds.map((teamRunId) => ({
        teamRunId,
        teamDefinitionId: 'team-def-1',
        teamDefinitionName: 'Team Alpha',
        workspaceRootPath: '/ws/a',
        summary: teamRunId,
        lastActivityAt: '2026-01-01T00:00:00.000Z',
        lastKnownStatus: 'IDLE',
        deleteLifecycle: 'READY',
        isActive: false,
        members: [],
      })),
    });
    const groupResult = (archivedRunIds: string[], activeRunIds: string[] = [], failedRunIds: string[] = []) => ({
      data: { archiveStoredAgentRunGroup: { archivedRunIds, activeRunIds, failedRunIds } },
      errors: [],
    });

    it('archiveAgentRunGroup archives through one server mutation, cleans each archived run and refreshes once', async () => {
      mutateMock.mockResolvedValueOnce(groupResult(['run-1', 'run-hidden']));
      const store = useRunHistoryStore();
      store.workspaceGroups = [agentGroupWorkspace(['run-1'])];
      store.selectedRunId = 'run-1';
      selectionStoreMock.selectedType = 'agent';
      selectionStoreMock.selectedRunId = 'run-1';
      agentContextsStoreMock.runs.set('run-1', { config: { workspaceId: 'ws-1' }, state: { conversation: { messages: [] } } });
      const refreshSpy = vi.spyOn(store, 'refreshTreeQuietly').mockResolvedValue(undefined);
      const topologySpy = vi.spyOn(store, 'refreshRunNavigationTopology');

      await expect(store.archiveAgentRunGroup('/ws/a', 'agent-def-1')).resolves.toEqual({
        archivedRunIds: ['run-1', 'run-hidden'], activeRunIds: [], failedRunIds: [],
      });

      expect(mutateMock).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
        variables: { workspaceRootPath: '/ws/a', agentDefinitionId: 'agent-def-1' },
      }));
      expect(agentContextsStoreMock.removeRun).toHaveBeenCalledWith('run-1');
      expect(selectionStoreMock.clearSelection).toHaveBeenCalledTimes(1);
      expect(store.selectedRunId).toBeNull();
      expect(store.workspaceGroups).toEqual([]);
      expect(refreshSpy).toHaveBeenCalledOnce();
      expect(topologySpy).toHaveBeenCalledExactlyOnceWith('group-archive');
    });

    it('archiveAgentRunGroup keeps local state and skips the refresh when the server reports running runs', async () => {
      mutateMock.mockResolvedValueOnce(groupResult([], ['run-1']));
      const store = useRunHistoryStore();
      store.workspaceGroups = [agentGroupWorkspace(['run-1', 'run-2'])];
      const refreshSpy = vi.spyOn(store, 'refreshTreeQuietly').mockResolvedValue(undefined);

      const outcome = await store.archiveAgentRunGroup('/ws/a', 'agent-def-1');

      expect(outcome.activeRunIds).toEqual(['run-1']);
      expect(store.workspaceGroups[0]?.agentDefinitions[0]?.runs.map((run: any) => run.runId)).toEqual(['run-1', 'run-2']);
      expect(refreshSpy).not.toHaveBeenCalled();
    });

    it('archiveAgentRunGroup throws transport errors to the caller', async () => {
      mutateMock.mockResolvedValueOnce({ data: null, errors: [{ message: 'boom' }] });
      const store = useRunHistoryStore();
      await expect(store.archiveAgentRunGroup('/ws/a', 'agent-def-1')).rejects.toThrow('boom');
    });

    it('archiveTeamRuns archives each listed team run, records refusals and refreshes once', async () => {
      mutateMock
        .mockResolvedValueOnce({ data: { archiveStoredTeamRun: { success: true, message: 'ok' } }, errors: [] })
        .mockResolvedValueOnce({ data: { archiveStoredTeamRun: { success: false, message: 'Team run is active.' } }, errors: [] })
        .mockResolvedValueOnce({ data: { archiveStoredTeamRun: { success: true, message: 'ok' } }, errors: [] });
      const store = useRunHistoryStore();
      store.workspaceGroups = [teamGroupWorkspace(['team-1', 'team-2', 'team-3'])];
      const refreshSpy = vi.spyOn(store, 'refreshTreeQuietly').mockResolvedValue(undefined);
      const topologySpy = vi.spyOn(store, 'refreshRunNavigationTopology');

      await expect(store.archiveTeamRuns(['team-1', 'team-2', 'team-3'])).resolves.toEqual({
        archivedRunIds: ['team-1', 'team-3'], failedRunIds: ['team-2'], failureReasons: ['Team run is active.'],
      });

      expect(mutateMock.mock.calls.map(([options]: any) => options.variables)).toEqual([
        { teamRunId: 'team-1' }, { teamRunId: 'team-2' }, { teamRunId: 'team-3' },
      ]);
      expect(teamContextsStoreMock.removeTeamContext.mock.calls).toEqual([['team-1'], ['team-3']]);
      expect(flattenWorkspaceGroupTeamRuns(store.workspaceGroups[0]).map((run) => run.teamRunId)).toEqual(['team-2']);
      expect(refreshSpy).toHaveBeenCalledOnce();
      expect(topologySpy).toHaveBeenCalledExactlyOnceWith('group-archive');
    });

    it('archiveTeamRuns does not refresh when nothing was archived', async () => {
      mutateMock.mockResolvedValueOnce({ data: { archiveStoredTeamRun: { success: false, message: 'active' } }, errors: [] });
      const store = useRunHistoryStore();
      store.workspaceGroups = [teamGroupWorkspace(['team-1'])];
      const refreshSpy = vi.spyOn(store, 'refreshTreeQuietly').mockResolvedValue(undefined);

      await expect(store.archiveTeamRuns(['team-1'])).resolves.toEqual({ archivedRunIds: [], failedRunIds: ['team-1'], failureReasons: ['active'] });
      expect(refreshSpy).not.toHaveBeenCalled();
    });

    it('archiveAgentOrgRuns archives each listed Org run, releases its context and refreshes once', async () => {
      mutateMock
        .mockResolvedValueOnce({ data: { archiveStoredAgentOrgRun: { success: true, message: 'ok', orgRunId: 'org-1' } }, errors: [] })
        .mockResolvedValueOnce({ data: { archiveStoredAgentOrgRun: { success: true, message: 'ok', orgRunId: 'org-2' } }, errors: [] });
      const store = useRunHistoryStore();
      store.agentOrgHistory = parseAgentOrgHistoryItems([
        buildAgentOrgHistoryRow({ rootRunId: 'org-1' }),
        buildAgentOrgHistoryRow({ rootRunId: 'org-2' }),
        buildAgentOrgHistoryRow({ rootRunId: 'org-other' }),
      ]);
      const refreshSpy = vi.spyOn(store, 'refreshTreeQuietly').mockResolvedValue(undefined);

      await expect(store.archiveAgentOrgRuns(['org-1', 'org-2'])).resolves.toEqual({
        archivedRunIds: ['org-1', 'org-2'], failedRunIds: [], failureReasons: [],
      });

      expect(store.agentOrgHistory.map((run) => run.rootRunId)).toEqual(['org-other']);
      expect(agentOrgContextsStoreMock.releaseContext.mock.calls).toEqual([['org-1'], ['org-2']]);
      expect(refreshSpy).toHaveBeenCalledOnce();
    });
  });
});
