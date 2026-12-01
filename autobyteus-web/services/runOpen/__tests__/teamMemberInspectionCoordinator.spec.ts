import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { inspectMountedTeamMember } from '../teamMemberInspectionCoordinator';
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures';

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

  // autobyteus-688 C-6: the focused member shows from its own stream; no read sits before the focus commit.
  it('focuses the member, shows it from its own stream, then commits the outer selection metadata', async () => {
    const commit = vi.fn();
    await expect(inspectMountedTeamMember({ teamRunId: 'team-1', agentRunId: 'run-b', commit })).resolves.toMatchObject({
      disposition: 'committed', teamRunId: 'team-1', agentRunId: 'run-b', memberAddress: '/member-b',
    });
    expect(mocks.mounted.view.getFocusedAgentRunId()).toBe('run-b');
    expect(mocks.ensureProjection).toHaveBeenCalledWith(mocks.mounted, 'run-b');
    expect(mocks.ensureProjection.mock.invocationCallOrder[0]).toBeLessThan(commit.mock.invocationCallOrder[0]!);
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
