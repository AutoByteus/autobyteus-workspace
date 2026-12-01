import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ArchivedAgentRunOpenError, openAgentRun } from '~/services/runOpen/agentRunOpenCoordinator';

const mocks = vi.hoisted(() => ({
  loadCandidate: vi.fn(), selectRun: vi.fn(),
  selectRunWithoutShellNavigation: vi.fn(), clearTeamConfig: vi.fn(), clearAgentConfig: vi.fn(),
  connect: vi.fn(), disconnect: vi.fn(), patchConfig: vi.fn(), upsertContext: vi.fn(),
  getRun: vi.fn(), isStreamReady: vi.fn(), primeBaseline: vi.fn(), statusOf: vi.fn(),
}));

vi.mock('~/services/runHydration/runContextHydrationService', () => ({
  loadRunContextHydrationCandidate: mocks.loadCandidate,
  emptyRunConversation: (runId: string) => ({ id: runId, messages: [] }),
}));
vi.mock('~/services/eventMonitor/recentEventMonitorMutationCoordinator', () => ({
  primeRecentEventMonitorBaseline: mocks.primeBaseline,
}));
vi.mock('~/stores/agentContextsStore', () => ({
  useAgentContextsStore: () => ({
    getRun: mocks.getRun, patchConfigOnly: mocks.patchConfig, upsertProjectionContext: mocks.upsertContext,
  }),
}));
vi.mock('~/stores/agentSelectionStore', () => ({
  useAgentSelectionStore: () => ({
    beginSelectionIntent: () => ({ isCurrent: () => true }),
    selectRun: mocks.selectRun, selectRunWithoutShellNavigation: mocks.selectRunWithoutShellNavigation,
  }),
}));
vi.mock('~/stores/agentRunConfigStore', () => ({
  useAgentRunConfigStore: () => ({ clearConfig: mocks.clearAgentConfig }),
}));
vi.mock('~/stores/teamRunConfigStore', () => ({
  useTeamRunConfigStore: () => ({ clearConfig: mocks.clearTeamConfig }),
}));
vi.mock('~/stores/runStatusStore', () => ({
  useRunStatusStore: () => ({ statusOf: mocks.statusOf }),
}));
vi.mock('~/stores/agentRunStore', () => ({
  useAgentRunStore: () => ({
    connectToAgentStream: mocks.connect,
    disconnectAgentStream: mocks.disconnect,
    isAgentStreamReady: mocks.isStreamReady,
  }),
}));

const candidate = (runId: string, isActive: boolean) => ({
  runId,
  resumeConfig: { runId, isActive, metadataConfig: {} },
  config: { isLocked: false },
});

describe('openAgentRun', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isStreamReady.mockReturnValue(false);
    mocks.upsertContext.mockImplementation(({ runId, conversation }) => ({ state: { runId, conversation } }));
    mocks.statusOf.mockReturnValue(null);
  });

  it.each([true, false])('keeps a context whose stream is connected (active %s): its stream keeps it current', async (isActive) => {
    const liveContext = { state: { runId: 'run-1' } };
    mocks.getRun.mockReturnValue(liveContext);
    mocks.isStreamReady.mockReturnValue(true);
    mocks.loadCandidate.mockResolvedValue(candidate('run-1', isActive));

    await openAgentRun({ runId: 'run-1', fallbackAgentName: 'Agent', resolveWorkspaceMetadataByRootPath: vi.fn() });

    expect(mocks.patchConfig).toHaveBeenCalledWith('run-1', { isLocked: isActive });
    expect(mocks.upsertContext).not.toHaveBeenCalled();
    expect(mocks.primeBaseline).toHaveBeenCalledWith(liveContext);
    expect(mocks.connect).toHaveBeenCalledWith('run-1');
  });

  // autobyteus-688 C-1 (UC-2): a stopped run's view is its own stream's snapshot, as an active run's is.
  it('opens a stopped run with an empty view, then connects its stream, whose snapshot fills it', async () => {
    mocks.getRun.mockReturnValue(undefined);
    mocks.loadCandidate.mockResolvedValue(candidate('run-2', false));

    await openAgentRun({ runId: 'run-2', fallbackAgentName: 'Agent', resolveWorkspaceMetadataByRootPath: vi.fn() });

    expect(mocks.upsertContext).toHaveBeenCalledWith(expect.objectContaining({ runId: 'run-2', conversation: { id: 'run-2', messages: [] },
      hasEarlierActiveTraceEvents: false }));
    expect(mocks.selectRun).toHaveBeenCalledWith('run-2', 'agent');
    expect(mocks.connect).toHaveBeenCalledWith('run-2');
    expect(mocks.upsertContext.mock.invocationCallOrder[0]).toBeLessThan(mocks.connect.mock.invocationCallOrder[0]!);
    expect(mocks.disconnect).not.toHaveBeenCalled();
  });

  it('commits the second read over a context a history refresh built during the first', async () => {
    const built = { state: { runId: 'run-4' } };
    // The open began with no context; the refresh committed one before the first read came back, and kept it.
    mocks.getRun.mockReturnValueOnce(undefined).mockReturnValue(built);
    mocks.loadCandidate.mockResolvedValue(candidate('run-4', false));

    await expect(openAgentRun({
      runId: 'run-4', fallbackAgentName: 'Agent', resolveWorkspaceMetadataByRootPath: vi.fn(),
    })).resolves.toMatchObject({ disposition: 'committed' });

    expect(mocks.loadCandidate).toHaveBeenCalledTimes(2);
    // The first read touched nothing; the second, against the built context, committed.
    expect(mocks.upsertContext).toHaveBeenCalledWith(expect.objectContaining({ runId: 'run-4' }));
    expect(mocks.selectRun).toHaveBeenCalledWith('run-4', 'agent');
  });

  it('keeps and shows the context the page holds when it changed again during the second read', async () => {
    const first = { state: { runId: 'run-5' } };
    const second = { state: { runId: 'run-5' } };
    mocks.getRun.mockReturnValueOnce(undefined).mockReturnValueOnce(first).mockReturnValue(second);
    mocks.loadCandidate.mockResolvedValue(candidate('run-5', true));
    const errors = vi.spyOn(console, 'error');

    await expect(openAgentRun({
      runId: 'run-5', fallbackAgentName: 'Agent', resolveWorkspaceMetadataByRootPath: vi.fn(),
    })).resolves.toMatchObject({ disposition: 'committed', runId: 'run-5' });

    expect(mocks.upsertContext).not.toHaveBeenCalled();
    expect(mocks.selectRun).toHaveBeenCalledWith('run-5', 'agent');
    expect(mocks.connect).toHaveBeenCalledWith('run-5');
    expect(errors).not.toHaveBeenCalled();
  });

  // autobyteus-541 D-B1 (AC-005): the status at open is the run's own, never a Running placeholder.
  it.each([
    ['idle', true, 'idle'],
    ['running', true, 'running'],
    [null, true, 'initializing'],
    ['idle', false, 'offline'],
  ] as const)('opens a run whose own status is %s (active %s) as %s', async (known, isActive, shown) => {
    mocks.getRun.mockReturnValue(undefined);
    mocks.statusOf.mockReturnValue(known);
    mocks.loadCandidate.mockResolvedValue(candidate('run-7', isActive));

    await openAgentRun({ runId: 'run-7', fallbackAgentName: 'Agent', resolveWorkspaceMetadataByRootPath: vi.fn() });

    expect(mocks.upsertContext).toHaveBeenCalledWith(expect.objectContaining({ runId: 'run-7', status: shown }));
  });

  it.each(['success', 'error'])('superseded Agent %s never publishes candidate or selection', async (completion) => {
    mocks.getRun.mockReturnValue(undefined);
    let current = true, resolve!: (value: unknown) => void, reject!: (error: Error) => void;
    mocks.loadCandidate.mockReturnValue(new Promise((yes, no) => { resolve = yes; reject = no; }));
    const pending = openAgentRun({ runId: 'old', fallbackAgentName: null, selectionIntent: { isCurrent: () => current }, resolveWorkspaceMetadataByRootPath: vi.fn() });
    current = false;
    if (completion === 'success') resolve(candidate('old', false)); else reject(new Error('old failure'));
    expect(await pending).toEqual({ disposition: 'superseded' });
    expect(mocks.upsertContext).not.toHaveBeenCalled();
    expect(mocks.selectRun).not.toHaveBeenCalled(); expect(mocks.clearAgentConfig).not.toHaveBeenCalled();
  });

  describe('archived runs', () => {
    const withEditability = (runId: string, isActive: boolean, reason: string | null) => {
      const value = candidate(runId, isActive);
      return {
        ...value,
        resumeConfig: { ...value.resumeConfig, modelConfigEditability: { editable: reason === null, reason } },
      };
    };

    it('refuses an archived, stopped run before any context, selection or stream change', async () => {
      mocks.getRun.mockReturnValue(undefined);
      mocks.loadCandidate.mockResolvedValue(withEditability('archived-1', false, 'RUN_ARCHIVED'));

      const pending = openAgentRun({ runId: 'archived-1', fallbackAgentName: null, resolveWorkspaceMetadataByRootPath: vi.fn() });

      await expect(pending).rejects.toBeInstanceOf(ArchivedAgentRunOpenError);
      await expect(pending).rejects.toMatchObject({ runId: 'archived-1' });
      expect(mocks.upsertContext).not.toHaveBeenCalled();
      expect(mocks.patchConfig).not.toHaveBeenCalled();
      expect(mocks.selectRun).not.toHaveBeenCalled();
      expect(mocks.selectRunWithoutShellNavigation).not.toHaveBeenCalled();
      expect(mocks.connect).not.toHaveBeenCalled();
    });

    it('still opens an archived run that is active, so no live run is hidden', async () => {
      mocks.getRun.mockReturnValue(undefined);
      mocks.loadCandidate.mockResolvedValue(withEditability('archived-live', true, 'RUN_ARCHIVED'));

      await openAgentRun({ runId: 'archived-live', fallbackAgentName: null, resolveWorkspaceMetadataByRootPath: vi.fn() });

      expect(mocks.upsertContext).toHaveBeenCalledWith(expect.objectContaining({ runId: 'archived-live' }));
      expect(mocks.selectRun).toHaveBeenCalledWith('archived-live', 'agent');
      expect(mocks.connect).toHaveBeenCalledWith('archived-live');
    });

    it('opens a stopped run that is not archived', async () => {
      mocks.getRun.mockReturnValue(undefined);
      mocks.loadCandidate.mockResolvedValue(withEditability('stopped-1', false, null));

      await openAgentRun({ runId: 'stopped-1', fallbackAgentName: null, resolveWorkspaceMetadataByRootPath: vi.fn() });

      expect(mocks.upsertContext).toHaveBeenCalledWith(expect.objectContaining({ runId: 'stopped-1' }));
      expect(mocks.selectRun).toHaveBeenCalledWith('stopped-1', 'agent');
    });
  });
});
