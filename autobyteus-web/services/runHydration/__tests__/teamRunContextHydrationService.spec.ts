import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import {
  hydrateLiveTeamRunContext,
  hydrateTeamRunContextForStreamRecovery,
} from '../teamRunContextHydrationService';
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures';
import { markCommittedTeamRunHydrationAuthority } from '../teamRunHydrationCommit';
import { useCollaborationParticipantMessagesStore } from '~/services/collaborationMessages/collaborationParticipantMessages';

const { queryMock, showFocused } = vi.hoisted(() => ({ queryMock: vi.fn(), showFocused: vi.fn() }));

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: queryMock }) }));
vi.mock('~/services/collaborationMessages/participantMessagesQuery', async () => (await import('~/test-support/participantMessagesStub')).participantMessagesQueryStub);
// The focused member shows from its own stream (autobyteus-688 C-6): the call is recorded.
vi.mock('~/services/teamExecution/teamMemberStreams', () => ({ showFocusedTeamMember: showFocused }));

const twoMemberTree = (teamRunId: string) => buildTestTeamContext({
  teamRunId,
  teamDefinitionId: 'team-def-1',
  teamDefinitionName: 'Recovery Team',
  coordinatorAddress: '/member-a',
  rootChildren: [
    testAgentNode('/member-a', { agentRunId: 'run-a', agentDefinitionId: 'agent-a', llmModelIdentifier: 'gpt-test' }),
    testAgentNode('/member-b', { agentRunId: 'run-b', agentDefinitionId: 'agent-b', llmModelIdentifier: 'gpt-test' }),
  ],
}).view.getExecutionTree();
const resume = (teamRunId: string, isActive: boolean, tree = twoMemberTree(teamRunId)) => ({ data: { getTeamRunResumeConfig: {
  teamRunId, isActive, executionTree: tree, liveSequenceId: isActive ? 'live-1' : null, baseChangeSequence: isActive ? 3 : 0,
  lastMessageChangeSequence: isActive ? 0 : null } }, errors: [] });
const operation = (options: { query: any }) => options.query.definitions[0]?.name?.value;
const input = (teamRunId: string, agentRunId = 'run-b') => ({ teamRunId, agentRunId,
  resolveWorkspaceMetadataByRootPath: vi.fn().mockResolvedValue(null), ensureWorkspaceByRootPath: vi.fn().mockResolvedValue(null) });

describe('a Team\'s view built from its read (autobyteus-688 C-6: no member is read with it)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('builds every member\'s context empty, focuses the requested member, and reads only the Team\'s resume config', async () => {
    queryMock.mockImplementation(async () => resume('team-live', true));
    const result = await hydrateLiveTeamRunContext(input('team-live'));
    expect(result.focusedAgentRunId).toBe('run-b');
    expect(result.hydratedContext.view.listAgentContextEntries().map((entry) => entry.agentRunId)).toEqual(['run-a', 'run-b']);
    expect(result.hydratedContext.view.listAgentContextEntries().every((entry) => entry.agentContext.state.conversation.messages.length === 0)).toBe(true);
    expect(queryMock.mock.calls.map(([options]) => operation(options))).toEqual(['GetTeamRunResumeConfig']);
  });

  it('rejects a requested root that disagrees with the execution tree', async () => {
    queryMock.mockResolvedValue(resume('foreign-root', false, twoMemberTree('team-live')));
    await expect(hydrateLiveTeamRunContext(input('team-live'))).rejects
      .toThrow("Team execution tree root identity mismatch for 'team-live'.");
  });

  it('recovers between two equal checkpoints, at the base the stream continues', async () => {
    const checkpoints = [{ rootTeamRunId: 'team-live', changeSequence: 9, hasOpenExecutionWork: false },
      { rootTeamRunId: 'team-live', changeSequence: 9, hasOpenExecutionWork: false }];
    queryMock.mockImplementation(async (options) => operation(options) === 'GetTeamRunExecutionCheckpoint'
      ? { data: { getTeamRunExecutionCheckpoint: checkpoints.shift() }, errors: [] } : resume('team-live', true));
    const result = await hydrateTeamRunContextForStreamRecovery(input('team-live', 'run-a'));
    expect(result.expectedBaseChangeSequence).toBe(9);
    expect(checkpoints).toEqual([]);
  });

  it('refuses recovery before the read while the root still has open work', async () => {
    queryMock.mockResolvedValue({ data: { getTeamRunExecutionCheckpoint: { rootTeamRunId: 'team-live', changeSequence: 9, hasOpenExecutionWork: true } }, errors: [] });
    await expect(hydrateTeamRunContextForStreamRecovery(input('team-live', 'run-a'))).rejects.toThrow('TEAM_STREAM_RECOVERY_WAIT');
    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  it('cancels recovery when the root checkpoint changes during the read', async () => {
    const checkpoints = [{ rootTeamRunId: 'team-live', changeSequence: 9, hasOpenExecutionWork: false },
      { rootTeamRunId: 'team-live', changeSequence: 10, hasOpenExecutionWork: false }];
    queryMock.mockImplementation(async (options) => operation(options) === 'GetTeamRunExecutionCheckpoint'
      ? { data: { getTeamRunExecutionCheckpoint: checkpoints.shift() }, errors: [] } : resume('team-live', true));
    await expect(hydrateTeamRunContextForStreamRecovery(input('team-live', 'run-a'))).rejects.toThrow('TEAM_STREAM_RECOVERY_CHECKPOINT_CHANGED');
    expect(checkpoints).toEqual([]);
  });
});

describe('a committed Team view shows its focused member and keeps the Team tab\'s lists by sequence (SR-006)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('a running Team commits at its live sequence, so the stream snapshot that follows keeps a list loaded in between', async () => {
    queryMock.mockImplementation(async () => resume('team-lists', true));
    const candidate = await hydrateLiveTeamRunContext(input('team-lists', 'run-a'));
    expect(candidate.rebuild).toEqual({ liveSequenceId: 'live-1', baseChangeSequence: 3, lastMessageChangeSequence: 0 });
    const owner = useCollaborationParticipantMessagesStore();
    const key = { rootKind: 'agent_team', rootRunId: 'team-lists', agentRunId: 'run-a' } as const;
    markCommittedTeamRunHydrationAuthority(candidate);
    expect(showFocused).toHaveBeenCalledWith(candidate.hydratedContext);
    owner.load(key);
    await new Promise((resolve) => setTimeout(resolve, 0));
    owner.reloadRoot('agent_team', 'team-lists', { liveSequenceId: 'live-1', baseChangeSequence: 3, lastMessageChangeSequence: 0 }, () => true);
    expect(owner.statusOf(key).state).toBe('loaded');
  });

  it('a stopped Team names no live sequence: its commit reloads the lists', async () => {
    queryMock.mockImplementation(async () => resume('team-lists', false));
    const candidate = await hydrateLiveTeamRunContext(input('team-lists', 'run-a'));
    expect(candidate.rebuild).toEqual({ liveSequenceId: null, baseChangeSequence: 0, lastMessageChangeSequence: null });
    const owner = useCollaborationParticipantMessagesStore();
    const key = { rootKind: 'agent_team', rootRunId: 'team-lists', agentRunId: 'run-a' } as const;
    owner.load(key);
    await new Promise((resolve) => setTimeout(resolve, 0));
    markCommittedTeamRunHydrationAuthority(candidate);
    expect(owner.statusOf(key).state).toBe('loading');
  });
});
