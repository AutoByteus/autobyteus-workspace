import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadRunContextHydrationCandidate } from '../runContextHydrationService';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  fetchDefinitions: vi.fn(),
  definitionStore: {
    agentDefinitions: [{ id: 'agent-def', name: 'Exact Agent', avatarUrl: null }],
    fetchAllAgentDefinitions: vi.fn(),
    getAgentDefinitionById: vi.fn(() => ({ id: 'agent-def', name: 'Exact Agent', avatarUrl: null })),
  },
}));
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: mocks.query }) }));
vi.mock('~/stores/agentDefinitionStore', () => ({ useAgentDefinitionStore: () => mocks.definitionStore }));

const resumeConfig = {
  runId: 'run-1', isActive: false,
  metadataConfig: {
    agentDefinitionId: 'agent-def', llmModelIdentifier: 'model', runtimeKind: 'autobyteus',
    workspaceRootPath: '/workspace', autoExecuteTools: false, llmConfig: null,
  },
};

describe('runContextHydrationService', () => {
  const resolveWorkspace = vi.fn().mockResolvedValue({
    workspaceId: 'workspace-1', workspaceRootPath: '/workspace', displayName: 'workspace', kind: 'filesystem',
  });
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.query.mockImplementation(async ({ query }: { query: any }) => {
      const operation = query.definitions[0]?.name?.value;
      if (operation === 'GetAgentRunResumeConfig') return { data: { getAgentRunResumeConfig: resumeConfig }, errors: [] };
      throw new Error(`unexpected query ${operation}`);
    });
  });

  it('reads the run\'s config only: its conversation, Activity and file changes come from its own stream (autobyteus-688 C-1)', async () => {
    const candidate = await loadRunContextHydrationCandidate({
      runId: 'run-1', fallbackAgentName: null, resolveWorkspaceMetadataByRootPath: resolveWorkspace,
    });
    expect(mocks.query.mock.calls.map(([options]) => (options as { query: any }).query.definitions[0]?.name?.value))
      .toEqual(['GetAgentRunResumeConfig']);
    expect(candidate).toEqual({ runId: 'run-1', resumeConfig, config: expect.objectContaining({
      agentDefinitionId: 'agent-def', agentDefinitionName: 'Exact Agent', llmModelIdentifier: 'model', isLocked: false }) });
  });

  // autobyteus-461 SR-091: a delegated run's context and header are named as its row is, by the server; no client derives it.
  it('names a delegated run by the server\'s name (its slot); a run nobody delegated by its definition', async () => {
    const base = mocks.query.getMockImplementation()!;
    mocks.query.mockImplementation(async (options: { query: any }) => options.query.definitions[0]?.name?.value === 'GetAgentRunResumeConfig'
      ? { data: { getAgentRunResumeConfig: { ...resumeConfig, displayName: 'worker' } }, errors: [] } : base(options));
    const delegated = await loadRunContextHydrationCandidate({ runId: 'run-1', fallbackAgentName: null, resolveWorkspaceMetadataByRootPath: resolveWorkspace });
    expect(delegated.config.agentDefinitionName).toBe('worker');
    mocks.query.mockImplementation(base);
    const mine = await loadRunContextHydrationCandidate({ runId: 'run-1', fallbackAgentName: null, resolveWorkspaceMetadataByRootPath: resolveWorkspace });
    expect(mine.config.agentDefinitionName).toBe('Exact Agent');
  });
});
