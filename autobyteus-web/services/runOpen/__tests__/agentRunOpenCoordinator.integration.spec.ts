import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { openAgentRun } from '~/services/runOpen/agentRunOpenCoordinator';
import { useAgentContextsStore } from '~/stores/agentContextsStore';
import { AgentStatus } from '~/types/agent/AgentStatus';

const {
  loadRunContextHydrationCandidateMock,
  connectToAgentStreamMock,
  disconnectAgentStreamMock,
  selectRunMock,
  clearTeamRunConfigMock,
  clearAgentRunConfigMock,
  isAgentStreamReadyMock,
} = vi.hoisted(() => ({
  loadRunContextHydrationCandidateMock: vi.fn(),
  connectToAgentStreamMock: vi.fn(),
  disconnectAgentStreamMock: vi.fn(),
  selectRunMock: vi.fn(),
  clearTeamRunConfigMock: vi.fn(),
  clearAgentRunConfigMock: vi.fn(),
  isAgentStreamReadyMock: vi.fn(),
}));

vi.mock('~/services/runHydration/runContextHydrationService', () => ({
  loadRunContextHydrationCandidate: loadRunContextHydrationCandidateMock,
}));

vi.mock('~/stores/agentRunStore', () => ({
  useAgentRunStore: () => ({
    connectToAgentStream: connectToAgentStreamMock,
    disconnectAgentStream: disconnectAgentStreamMock,
    isAgentStreamReady: isAgentStreamReadyMock,
  }),
}));

vi.mock('~/stores/agentSelectionStore', () => ({
  useAgentSelectionStore: () => ({
    selectRun: selectRunMock,
  }),
}));

vi.mock('~/stores/teamRunConfigStore', () => ({
  useTeamRunConfigStore: () => ({
    clearConfig: clearTeamRunConfigMock,
  }),
}));

vi.mock('~/stores/agentRunConfigStore', () => ({
  useAgentRunConfigStore: () => ({
    clearConfig: clearAgentRunConfigMock,
  }),
}));

const buildConfig = (isLocked = true) => ({
  agentDefinitionId: 'agent-def-1',
  agentDefinitionName: 'SuperAgent',
  llmModelIdentifier: 'gpt-test',
  runtimeKind: 'codex_app_server',
  workspaceId: 'ws-1',
  autoExecuteTools: false,
  llmConfig: null,
  isLocked,
} as any);

const buildConversation = (updatedAt: string) => ({
  id: 'run-offline-1',
  messages: [],
  createdAt: '2026-05-16T00:00:00.000Z',
  updatedAt,
} as any);

describe('openAgentRun integration with real agent context store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    isAgentStreamReadyMock.mockReturnValue(true);
  });

  // autobyteus-688 C-1: the run's stream owns its rows and status; a reopen keeps a context whose stream is connected.
  it('keeps a connected run\'s context when it is reopened stopped: its config unlocks, its stream keeps its rows', async () => {
    const runId = 'run-offline-1';
    const store = useAgentContextsStore();
    store.upsertProjectionContext({
      runId,
      config: buildConfig(true),
      conversation: buildConversation('2026-05-16T00:01:00.000Z'),
      status: AgentStatus.Running,
    });
    const existing = store.getRun(runId)!;
    const shown = existing.state.conversation;
    loadRunContextHydrationCandidateMock.mockResolvedValue({
      runId,
      resumeConfig: { runId, isActive: false, metadataConfig: {} },
      config: buildConfig(false),
    });

    await openAgentRun({
      runId,
      fallbackAgentName: 'SuperAgent',
      resolveWorkspaceMetadataByRootPath: vi.fn(),
      ensureWorkspaceByRootPath: vi.fn(),
      selectRun: false,
    });

    expect(store.getRun(runId)).toBe(existing);
    expect(existing.config.isLocked).toBe(false);
    expect(existing.state.conversation).toBe(shown);
    expect(disconnectAgentStreamMock).not.toHaveBeenCalled();
    expect(connectToAgentStreamMock).toHaveBeenCalledWith(runId);
  });
});
