import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { inspectMountedTeamMember } from '../teamMemberInspectionCoordinator';
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures';
import { MemberOpenFailedError } from '~/services/agentStreaming/memberAgentStreams';

const mocks = vi.hoisted(() => ({
  mounted: null as any,
  ensureProjection: vi.fn(),
}));
vi.mock('~/stores/agentTeamContextsStore', () => ({
  useAgentTeamContextsStore: () => ({ getTeamContextById: () => mocks.mounted }),
}));
vi.mock('~/services/teamExecution/teamMemberStreams', () => ({
  showTeamMember: mocks.ensureProjection,
}));

const team = () => buildTestTeamContext({
  teamRunId: 'team-1',
  coordinatorAddress: '/member-a',
  focusedAgentRunId: 'run-a',
  rootChildren: [testAgentNode('/member-a', { agentRunId: 'run-a' }), testAgentNode('/member-b', { agentRunId: 'run-b' })],
});

describe('teamMemberInspectionCoordinator', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    mocks.mounted = team();
  });

  /** The member's own stream: its open waits until the test sends its first snapshot, or fails it. */
  const heldOpen = () => {
    let snapshot!: () => void;
    let fail!: (error: Error) => void;
    mocks.ensureProjection.mockImplementation((_team: unknown, _agentRunId: string, options?: { commit?: () => void }) =>
      new Promise<void>((resolve, reject) => {
        snapshot = () => { try { options?.commit?.(); resolve(); } catch (error) { reject(error); } };
        fail = reject;
      }));
    return { snapshot: () => snapshot(), fail: (error: Error) => fail(error) };
  };
  const flush = async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve(); };

  // autobyteus-688 C-6, DEC-016: the member shows from its own stream; the selection succeeds at its first snapshot.
  it('keeps the earlier focus until the member\'s first snapshot, then focuses it and commits', async () => {
    const commit = vi.fn();
    const open = heldOpen();
    const result = inspectMountedTeamMember({ teamRunId: 'team-1', agentRunId: 'run-b', commit });
    await flush();
    expect(mocks.ensureProjection).toHaveBeenCalledWith(mocks.mounted, 'run-b', expect.objectContaining({ commit: expect.any(Function) }));
    expect(mocks.mounted.view.getFocusedAgentRunId()).toBe('run-a');
    expect(commit).not.toHaveBeenCalled();
    open.snapshot();
    await expect(result).resolves.toMatchObject({ disposition: 'committed', teamRunId: 'team-1', agentRunId: 'run-b', memberAddress: '/member-b' });
    expect(mocks.mounted.view.getFocusedAgentRunId()).toBe('run-b');
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it('a refused open (AGENT_NOT_FOUND, 4004) rejects the selection and keeps the earlier focus (DEC-016)', async () => {
    const commit = vi.fn();
    const open = heldOpen();
    const result = inspectMountedTeamMember({ teamRunId: 'team-1', agentRunId: 'run-b', commit });
    await flush();
    open.fail(new MemberOpenFailedError('run-b', 'its node refused it'));
    await expect(result).resolves.toMatchObject({ disposition: 'rejected', message: expect.stringContaining('refused') });
    expect(mocks.mounted.view.getFocusedAgentRunId()).toBe('run-a');
    expect(commit).not.toHaveBeenCalled();
  });

  it('a selection that moved on before the first snapshot is superseded, without focusing', async () => {
    const commit = vi.fn();
    const open = heldOpen();
    let current = true;
    const result = inspectMountedTeamMember({ teamRunId: 'team-1', agentRunId: 'run-b', commit,
      selectionIntent: { isCurrent: () => current } as never });
    await flush();
    current = false;
    open.snapshot();
    await expect(result).resolves.toEqual({ disposition: 'superseded' });
    expect(mocks.mounted.view.getFocusedAgentRunId()).toBe('run-a');
    expect(commit).not.toHaveBeenCalled();
  });

  it('rejects a member the mounted Team does not retain, without focusing or committing', async () => {
    const commit = vi.fn();
    await expect(inspectMountedTeamMember({ teamRunId: 'team-1', agentRunId: 'stranger', commit }))
      .resolves.toMatchObject({ disposition: 'rejected', message: expect.stringContaining('not retained') });
    expect(mocks.mounted.view.getFocusedAgentRunId()).toBe('run-a');
    expect(mocks.ensureProjection).not.toHaveBeenCalled();
    expect(commit).not.toHaveBeenCalled();
  });
});
