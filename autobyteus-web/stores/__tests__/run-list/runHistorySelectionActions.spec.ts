import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { selectTreeRunFromHistory, openTeamMemberRunFromHistory, TEAM_RECOVERY_OPEN_WAIT_MS } from '../../runHistorySelectionActions';
import { useTeamStreamRecoveryStore } from '~/stores/teamStreamRecoveryStore';
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures';
import { TeamMountedElsewhereError } from '~/services/runOpen/teamMountedElsewhereError';

const {
  contexts,
  isReopenRequiredMock,
  reopenMock,
  openMock,
  selectionMock,
  teamConfigMock,
  agentConfigMock,
} = vi.hoisted(() => ({
  contexts: new Map<string, any>(),
  isReopenRequiredMock: vi.fn(),
  reopenMock: vi.fn(),
  openMock: vi.fn(),
  selectionMock: { beginSelectionIntent: () => ({ isCurrent: () => true }), selectRun: vi.fn(), selectRunWithoutShellNavigation: vi.fn() },
  teamConfigMock: { clearConfig: vi.fn() },
  agentConfigMock: { clearConfig: vi.fn() },
}));

vi.mock('~/stores/agentTeamContextsStore', () => ({
  useAgentTeamContextsStore: () => ({
    getTeamContextById: (rootTeamRunId: string) => contexts.get(rootTeamRunId),
  }),
}));
vi.mock('~/stores/agentTeamRunStore', () => ({
  useAgentTeamRunStore: () => ({ isTeamStreamReopenRequired: isReopenRequiredMock }),
}));
vi.mock('~/stores/agentSelectionStore', () => ({ useAgentSelectionStore: () => selectionMock }));
vi.mock('~/stores/agentContextsStore', () => ({ useAgentContextsStore: () => ({ getRun: (runId: string) => runId === 'local-run' ? {} : undefined }) }));
vi.mock('~/stores/teamRunConfigStore', () => ({ useTeamRunConfigStore: () => teamConfigMock }));
vi.mock('~/stores/agentRunConfigStore', () => ({ useAgentRunConfigStore: () => agentConfigMock }));
vi.mock('~/services/runOpen/teamRunOpenCoordinator', () => ({
  openTeamRun: openMock,
  reopenTeamRunAfterStreamLoss: reopenMock,
}));

const localContext = buildTestTeamContext({
  teamRunId: 'team-recovery',
  coordinatorAddress: '/member-a',
  rootChildren: [testAgentNode('/member-a', { agentRunId: 'run-a' })],
});

const buildStore = () => ({
  openingRun: false,
  error: null as string | null,
  selectedRunId: 'standalone-before' as string | null,
  selectedTeamRunId: 'team-before' as string | null,
  selectedTeamMemberAddress: '/before' as string | null,
  teamResumeConfigByTeamRunId: {} as Record<string, any>,
  teamMemberInspectionByIdentity: {},
  openTeamMemberRun: vi.fn(function(this: any, team: string, agent: string, options: any) { return openTeamMemberRunFromHistory(this, team, agent, options); }),
  openRun: vi.fn(),
  ensureWorkspaceByRootPath: vi.fn(),
  resolveWorkspaceMetadataByRootPath: vi.fn(),
  inspectTeamMember: vi.fn(),
});

describe('runHistorySelectionActions failed Team stream recovery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    contexts.clear();
    contexts.set('team-recovery', localContext);
    isReopenRequiredMock.mockReturnValue(true);
  });

  it('routes a mounted exact shell through inspection instead of fresh Team replacement', async () => {
    isReopenRequiredMock.mockReturnValue(false);
    const store = buildStore();
    store.inspectTeamMember.mockResolvedValue({
      disposition: 'committed', teamRunId: 'team-recovery', agentRunId: 'run-a', memberAddress: '/member-a',
    });

    await selectTreeRunFromHistory(store, {
      teamRunId: 'team-recovery', agentRunId: 'run-a', memberAddress: '/member-a',
    });

    expect(store.inspectTeamMember).toHaveBeenCalledWith('team-recovery', 'run-a', expect.objectContaining({ selectionIntent: expect.any(Object) }));
    expect(openMock).not.toHaveBeenCalled();
    expect(reopenMock).not.toHaveBeenCalled();
  });

  it('keeps the previous selection and row surface when mounted inspection is rejected', async () => {
    isReopenRequiredMock.mockReturnValue(false);
    const store = buildStore();
    store.inspectTeamMember.mockResolvedValue({
      disposition: 'rejected', code: 'TEAM_MEMBER_INSPECTION_FAILED', message: 'projection unavailable',
    });

    await expect(selectTreeRunFromHistory(store, {
      teamRunId: 'team-recovery', agentRunId: 'run-a', memberAddress: '/member-a',
    })).rejects.toThrow('projection unavailable');

    expect(store.selectedTeamRunId).toBe('team-before');
    expect(store.selectedTeamMemberAddress).toBe('/before');
    expect(store.error).toBeNull();
    expect(openMock).not.toHaveBeenCalled();
  });

  it('routes a known failed local Team selection only through checkpointed recovery', async () => {
    reopenMock.mockImplementation(async (input: any) => {
      const result = {
          disposition: 'committed',
      teamRunId: 'team-recovery',
      focusedAgentRunId: 'run-a',
      focusedMemberAddress: '/member-a',
      resumeConfig: { teamRunId: 'team-recovery', isActive: true, executionTree: {} },
      };
      input.onCommitted(result);
      return result;
    });
    const store = buildStore();

    await selectTreeRunFromHistory(store, {
      teamRunId: 'team-recovery', agentRunId: 'run-a', memberAddress: '/member-a',
    });

    expect(reopenMock).toHaveBeenCalledTimes(1);
    expect(store.inspectTeamMember).not.toHaveBeenCalled();
    expect(store.openTeamMemberRun).toHaveBeenCalledTimes(1);
    expect(store.selectedTeamRunId).toBe('team-recovery');
    expect(store.selectedTeamMemberAddress).toBe('/member-a');
    expect(store.selectedRunId).toBeNull();
  });

  it.each([
    'TEAM_STREAM_RECOVERY_WAIT: still working',
    'TEAM_STREAM_RECOVERY_CHECKPOINT_CHANGED: changed during hydration',
    'TEAM_STREAM_SNAPSHOT_BASE_MISMATCH: candidate base changed',
  ])('preserves navigation and avoids the panel-fatal error for retryable refusal %s', async (message) => {
    reopenMock.mockRejectedValue(new Error(message));
    const store = buildStore();

    await expect(selectTreeRunFromHistory(store, {
      teamRunId: 'team-recovery', agentRunId: 'run-a', memberAddress: '/member-a',
    })).rejects.toThrow(message);

    expect(store.selectedTeamRunId).toBe('team-before');
    expect(store.selectedTeamMemberAddress).toBe('/before');
    expect(store.selectedRunId).toBe('standalone-before');
    expect(store.error).toBeNull();
  });

  it('retries the same Team member after a retryable refusal', async () => {
    reopenMock
      .mockRejectedValueOnce(new Error('TEAM_STREAM_RECOVERY_WAIT: still working'))
      .mockImplementationOnce(async (input: any) => {
        const result = {
          disposition: 'committed',
          teamRunId: 'team-recovery',
          focusedAgentRunId: 'run-a',
          focusedMemberAddress: '/member-a',
          resumeConfig: { teamRunId: 'team-recovery', isActive: true, executionTree: {} },
        };
        input.onCommitted(result);
        return result;
      });
    const store = buildStore();
    const target = {
      teamRunId: 'team-recovery', agentRunId: 'run-a', memberAddress: '/member-a',
    };

    await expect(selectTreeRunFromHistory(store, target)).rejects.toThrow('TEAM_STREAM_RECOVERY_WAIT');
    await selectTreeRunFromHistory(store, target);

    expect(reopenMock).toHaveBeenCalledTimes(2);
    expect(store.error).toBeNull();
    expect(store.selectedTeamRunId).toBe('team-recovery');
    expect(store.selectedTeamMemberAddress).toBe('/member-a');
  });
});

// autobyteus-654 H2 (R-3, R-9): a member open that meets a recovery commit (feedback `retry`) retries once on the
// committed context, after the recovery ends; an exhausted recovery or 30 s shows today's message.
describe('openTeamMemberRunFromHistory around a Team recovery commit', () => {
  const committedOpen = async (input: any) => {
    const result = {
      disposition: 'committed', teamRunId: 'team-recovery', focusedAgentRunId: 'run-a', focusedMemberAddress: '/member-a',
      resumeConfig: { teamRunId: 'team-recovery', isActive: true, executionTree: {} },
    };
    input.onCommitted(result);
    return result;
  };
  const changed = () => new Error('TEAM_STREAM_RECOVERY_CHECKPOINT_CHANGED: Team activity changed.');
  let releaseOwner: () => void = () => undefined;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    setActivePinia(createPinia());
    releaseOwner = useTeamStreamRecoveryStore().registerOwner();
    isReopenRequiredMock.mockReturnValue(true);
  });
  afterEach(() => {
    releaseOwner();
    vi.useRealTimers();
  });

  it('a recovery that commits within 30 s: one retry after its end focuses the linked member', async () => {
    const recovery = useTeamStreamRecoveryStore();
    recovery.publishRequired('team-recovery');
    recovery.setProgress('team-recovery', 'recovering');
    reopenMock.mockRejectedValueOnce(changed()).mockImplementationOnce(committedOpen);
    const store = buildStore();
    const opening = openTeamMemberRunFromHistory(store, 'team-recovery', 'run-a');
    await vi.advanceTimersByTimeAsync(5_000);
    expect(reopenMock).toHaveBeenCalledTimes(1);
    expect(store.openingRun).toBe(true);
    recovery.clear('team-recovery'); // the commit
    await expect(opening).resolves.toMatchObject({ disposition: 'committed' });
    expect(reopenMock).toHaveBeenCalledTimes(2);
    expect(store.selectedTeamMemberAddress).toBe('/member-a');
    expect(store.openingRun).toBe(false);
  });

  it('no recovery under way: the retry runs at once', async () => {
    reopenMock.mockRejectedValueOnce(new Error('TEAM_STREAM_SNAPSHOT_BASE_MISMATCH: Expected 3, received 4.')).mockImplementationOnce(committedOpen);
    await expect(openTeamMemberRunFromHistory(buildStore(), 'team-recovery', 'run-a')).resolves.toMatchObject({ disposition: 'committed' });
    expect(reopenMock).toHaveBeenCalledTimes(2);
  });

  it('an exhausted recovery during the click shows the message within one tick, with no retry', async () => {
    const recovery = useTeamStreamRecoveryStore();
    recovery.publishRequired('team-recovery');
    reopenMock.mockRejectedValue(changed());
    const store = buildStore();
    const opening = openTeamMemberRunFromHistory(store, 'team-recovery', 'run-a').catch((error: Error) => error);
    await vi.advanceTimersByTimeAsync(1_000);
    recovery.setProgress('team-recovery', 'exhausted');
    await vi.advanceTimersByTimeAsync(0);
    expect(await opening).toMatchObject({ message: expect.stringContaining('TEAM_STREAM_RECOVERY_CHECKPOINT_CHANGED') });
    expect(reopenMock).toHaveBeenCalledTimes(1);
    expect(store.openingRun).toBe(false);
  });

  it('a recovery that does not end within 30 s shows the message; nothing loads for ever', async () => {
    useTeamStreamRecoveryStore().publishRequired('team-recovery');
    reopenMock.mockRejectedValue(changed());
    const store = buildStore();
    const opening = openTeamMemberRunFromHistory(store, 'team-recovery', 'run-a').catch((error: Error) => error);
    await vi.advanceTimersByTimeAsync(TEAM_RECOVERY_OPEN_WAIT_MS - 1);
    expect(store.openingRun).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(await opening).toBeInstanceOf(Error);
    expect(reopenMock).toHaveBeenCalledTimes(1);
    expect(store.openingRun).toBe(false);
  });

  it('a refusal that is not a recovery commit (wait, or any other) is not retried', async () => {
    reopenMock.mockRejectedValueOnce(new Error('TEAM_STREAM_RECOVERY_WAIT: still working'));
    await expect(openTeamMemberRunFromHistory(buildStore(), 'team-recovery', 'run-a')).rejects.toThrow('TEAM_STREAM_RECOVERY_WAIT');
    reopenMock.mockRejectedValueOnce(new Error('network down'));
    await expect(openTeamMemberRunFromHistory(buildStore(), 'team-recovery', 'run-a')).rejects.toThrow('network down');
    expect(reopenMock).toHaveBeenCalledTimes(2);
  });
});

// autobyteus-277: a run of this session (no history row yet) opens on the phone without shell navigation.
describe('selectTreeRunFromHistory, a local run', () => {
  beforeEach(() => vi.clearAllMocks());
  const localRow = { runId: 'local-run', source: 'local' } as never;

  it('the phone selects it without shell navigation', async () => {
    const store = buildStore();
    await expect(selectTreeRunFromHistory(store as never, localRow, { selectionMode: 'mobile' })).resolves.toEqual({ disposition: 'committed' });
    expect(selectionMock.selectRunWithoutShellNavigation).toHaveBeenCalledWith('local-run', 'agent');
    expect(selectionMock.selectRun).not.toHaveBeenCalled();
    expect(store.selectedRunId).toBe('local-run');
  });

  it('the desktop (no mode) selects it with shell navigation, as before', async () => {
    const store = buildStore();
    await selectTreeRunFromHistory(store as never, localRow);
    expect(selectionMock.selectRun).toHaveBeenCalledWith('local-run', 'agent');
    expect(selectionMock.selectRunWithoutShellNavigation).not.toHaveBeenCalled();
  });
});

describe('openTeamMemberRunFromHistory when the Team was mounted by another caller (autobyteus-685 C-1)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    contexts.clear();
    isReopenRequiredMock.mockReturnValue(false);
  });

  it.each(['desktop', 'mobile'] as const)('%s: continues once on the mounted Team through the mounted path, under the same intent', async (selectionMode) => {
    openMock.mockRejectedValueOnce(new TeamMountedElsewhereError('team-raced', 'while_loading'));
    const store = buildStore();
    store.inspectTeamMember.mockResolvedValue({ disposition: 'committed' });
    const intent = { isCurrent: () => true };
    await expect(openTeamMemberRunFromHistory(store, 'team-raced', 'run-a', { selectionIntent: intent as never, selectionMode }))
      .resolves.toEqual({ disposition: 'committed' });
    expect(openMock).toHaveBeenCalledTimes(1);
    expect(store.inspectTeamMember).toHaveBeenCalledExactlyOnceWith('team-raced', 'run-a', { selectionIntent: intent, selectionMode });
    expect(store.openingRun).toBe(false);
    expect(store.teamMemberInspectionByIdentity).toEqual({});
  });

  it('at the start too: the mounted path, not an error', async () => {
    openMock.mockRejectedValueOnce(new TeamMountedElsewhereError('team-raced', 'at_start'));
    const store = buildStore();
    store.inspectTeamMember.mockResolvedValue({ disposition: 'committed' });
    await expect(openTeamMemberRunFromHistory(store, 'team-raced', 'run-a')).resolves.toEqual({ disposition: 'committed' });
    expect(store.error).toBeNull();
  });

  it('a superseded intent returns superseded and inspects nothing', async () => {
    let current = true;
    openMock.mockImplementationOnce(async () => { current = false; throw new TeamMountedElsewhereError('team-raced', 'while_loading'); });
    const store = buildStore();
    await expect(openTeamMemberRunFromHistory(store, 'team-raced', 'run-a', { selectionIntent: { isCurrent: () => current } as never }))
      .resolves.toEqual({ disposition: 'superseded' });
    expect(store.inspectTeamMember).not.toHaveBeenCalled();
  });

  it('a rejected inspection of the mounted member fails the open with its message', async () => {
    openMock.mockRejectedValueOnce(new TeamMountedElsewhereError('team-raced', 'while_loading'));
    const store = buildStore();
    store.inspectTeamMember.mockResolvedValue({ disposition: 'rejected', message: 'AgentRun run-a is not a member.' });
    await expect(openTeamMemberRunFromHistory(store, 'team-raced', 'run-a')).rejects.toThrow('AgentRun run-a is not a member.');
  });
});
