import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { AIMessage } from '~/types/conversation';
import { TeamStreamingService } from '../TeamStreamingService';
import { useAgentBackgroundTaskStore } from '~/stores/agentBackgroundTaskStore';
import { useCollaborationParticipantMessagesStore } from '~/services/collaborationMessages/collaborationParticipantMessages';
import {
  buildTestTeamContext,
  testAgentNode,
} from '~/test-support/currentTeamTestFixtures';

const { handleBrowserToolExecutionSucceededMock, runHistoryStoreMock, teamContextsStoreMock } = vi.hoisted(() => ({
  handleBrowserToolExecutionSucceededMock: vi.fn(),
  runHistoryStoreMock: {
    applyRunNavigationEffect: vi.fn(),
    refreshRunNavigationTopology: vi.fn(),
    reconcileFocusedTeamMemberProjection: vi.fn().mockResolvedValue(undefined),
  },
  teamContextsStoreMock: { getTeamContextById: vi.fn() },
}));

vi.mock('../browser/browserToolExecutionSucceededHandler', () => ({
  handleBrowserToolExecutionSucceeded: handleBrowserToolExecutionSucceededMock,
}));
vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => runHistoryStoreMock }));
vi.mock('~/stores/agentTeamContextsStore', () => ({ useAgentTeamContextsStore: () => teamContextsStoreMock }));
vi.mock('~/services/collaborationMessages/participantMessagesQuery', async () => (await import('~/test-support/participantMessagesStub')).participantMessagesQueryStub);

const rootTeamRunId = 'classroom-run';
const teacherRunId = 'teacher-run';
const persistentStudentRunId = 'persistent-student-run';
// A third own member (a run a member delegated is its own run, outside the Team: autobyteus-461 rule 2).
const taskStudentRunId = 'tutor-run';

const createHarness = () => {
  const callbacks = new Map<string, (payload?: any) => void>();
  const wsClient = {
    state: 'connected',
    connect: vi.fn(),
    disconnect: vi.fn(),
    send: vi.fn(),
    on: vi.fn((event: string, callback: (payload?: any) => void) => callbacks.set(event, callback)),
    off: vi.fn(),
  } as any;
  const team = buildTestTeamContext({
    teamRunId: rootTeamRunId,
    coordinatorAddress: '/Teacher',
    rootChildren: [
      testAgentNode('/Teacher', { agentRunId: teacherRunId, displayName: 'Teacher' }),
      testAgentNode('/Student', { agentRunId: persistentStudentRunId, displayName: 'Student' }),
      testAgentNode('/Tutor', { agentRunId: taskStudentRunId, displayName: 'Tutor' }),
    ],
  });
  const recoveryRequired = vi.fn();
  const service = new TeamStreamingService('ws://localhost:8000/ws/agent-team', {
    wsClient,
    onStreamRecoveryRequired: recoveryRequired,
  });
  service.connect(rootTeamRunId, team);
  return { callbacks, recoveryRequired, service, team, wsClient };
};

const emit = (
  callbacks: Map<string, (payload?: any) => void>,
  type: string,
  payload: Record<string, unknown>,
) => callbacks.get('onMessage')?.(JSON.stringify({ type, payload }));

const snapshotPayload = (team: ReturnType<typeof buildTestTeamContext>, baseChangeSequence = team.view.getChangeSequence()) => ({
  root_team_run_id: rootTeamRunId,
  base_change_sequence: baseChangeSequence, live_sequence_id: 'live-1', last_message_change_sequence: 0,
  execution_tree: team.view.getExecutionTree(),
  agent_input_states: [], agent_statuses: team.view.listAgentContextEntries().map((entry) => ({
    agent_run_id: entry.agentRunId,
    member_address: entry.memberAddress,
    status: 'idle',
    trigger: null,
    tool_name: null,
    error_message: null,
    error_details: null, background_tasks_running: 0,
    recoverableBlock: null,
  })),
});

const admitReady = (
  callbacks: Map<string, (payload?: any) => void>,
  team: ReturnType<typeof buildTestTeamContext>,
  baseChangeSequence = team.view.getChangeSequence(),
): void => {
  emit(callbacks, 'CONNECTED', { session_id: 'team-session-1', root_team_run_id: rootTeamRunId });
  emit(callbacks, 'TEAM_EXECUTION_VIEW_SNAPSHOT', snapshotPayload(team, baseChangeSequence));
};

const statusPayload = (changeSequence: number, agentRunId: string, status: string) => ({
  change_sequence: changeSequence,
  agent_run_id: agentRunId,
  status,
  trigger: null,
  tool_name: null,
  error_message: null,
  error_details: null, background_tasks_running: 0,
    recoverableBlock: null,
});

describe('TeamStreamingService current AgentRun event dispatch', () => {
  beforeEach(() => vi.clearAllMocks());

  it('becomes ready only after the exact connected root and complete authoritative snapshot', () => {
    const { callbacks, service, team } = createHarness();
    teamContextsStoreMock.getTeamContextById.mockReturnValue(team);
    expect(service.isReady).toBe(false);

    callbacks.get('onConnect')?.();
    expect(service.isReady).toBe(false);
    emit(callbacks, 'CONNECTED', { session_id: 'team-session-1', root_team_run_id: rootTeamRunId });
    expect(service.isReady).toBe(false);
    // A rebuilt view (a newer base): the focused member is reconciled (an unchanged one keeps it, CR-461-082).
    emit(callbacks, 'TEAM_EXECUTION_VIEW_SNAPSHOT', snapshotPayload(team, team.view.getChangeSequence() + 1));
    expect(service.isReady).toBe(true);
    expect(runHistoryStoreMock.refreshRunNavigationTopology)
      .toHaveBeenCalledWith('team-stream-structure');
    expect(runHistoryStoreMock.reconcileFocusedTeamMemberProjection)
      .toHaveBeenCalledWith(rootTeamRunId, teacherRunId);

    emit(callbacks, 'TEAM_RUN_LIFECYCLE', { is_active: false });
    expect(team.view.isRootTeamActive()).toBe(false);
    expect(runHistoryStoreMock.applyRunNavigationEffect).toHaveBeenCalledWith({
      kind: 'team_run', teamRunId: rootTeamRunId, isActive: false,
    }, { kind: 'PRESENTATION' });
    expect(runHistoryStoreMock.refreshRunNavigationTopology)
      .toHaveBeenCalledWith('team-stream-lifecycle');

    callbacks.get('onDisconnect')?.('closed');
    expect(service.isReady).toBe(false);
    expect(team.view.isRootTeamActive()).toBe(false);
  });

  it('a stopped Team\'s first message to its own member settles after the in-band live snapshot, and the composer does not stay pending (autobyteus-461 SR-048)', async () => {
    const { callbacks, service, team } = createHarness();
    teamContextsStoreMock.getTeamContextById.mockReturnValue(team);
    // The view of a stopped Team: its stored-mode snapshot and lifecycle.
    admitReady(callbacks, team);
    emit(callbacks, 'TEAM_RUN_LIFECYCLE', { is_active: false });
    let settled = false;
    const sending = service.sendMessage('start on this input', teacherRunId, [], [], { messageId: 'message-start', dedupeKey: 'dedupe-start' })
      .then(() => { settled = true; });

    // The server restores the Team and switches the view to live first: a fresh snapshot with a new sequence base.
    emit(callbacks, 'TEAM_EXECUTION_VIEW_SNAPSHOT', { ...snapshotPayload(team, 7), live_sequence_id: 'live-2' });
    emit(callbacks, 'TEAM_RUN_LIFECYCLE', { is_active: true });
    await Promise.resolve();
    // A snapshot neither drains nor settles the pending send.
    expect(settled).toBe(false);
    expect(service.isReady).toBe(true);

    // Then it posts the message: its echo is an ordinary live event after the snapshot, and settles the send by identity.
    emit(callbacks, 'MEMBER_INPUT_MESSAGE', {
      change_sequence: 8, recipient_agent_run_id: teacherRunId, message_id: 'message-start', dedupe_key: 'dedupe-start',
      content: 'start on this input', input_origin: 'user_message', received_at: '2026-11-11T00:00:00.000Z', context_file_paths: [],
      sender_agent_run_id: null, parent_communication_message_id: null,
    });
    await sending;
    expect(settled).toBe(true);
    expect(team.view.isRootTeamActive()).toBe(true);
    // Nothing is left pending for the member: its next message is admitted.
    expect(() => service.sendMessage('next input', teacherRunId, [], [], { messageId: 'message-next', dedupeKey: 'dedupe-next' })).not.toThrow();
  });

  it('rejects a foreign connected root and cannot admit its snapshot', () => {
    const { callbacks, service, team } = createHarness();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    emit(callbacks, 'CONNECTED', { session_id: 'foreign-session', root_team_run_id: 'foreign-root' });
    emit(callbacks, 'TEAM_EXECUTION_VIEW_SNAPSHOT', snapshotPayload(team));

    expect(service.isReady).toBe(false);
    expect(error).toHaveBeenCalledWith('Rejected invalid Team WebSocket message:', expect.anything());
    error.mockRestore();
  });

  it('projects status and segment content only into the exact persistent AgentRun', () => {
    const { callbacks, team } = createHarness();
    admitReady(callbacks, team);
    const teacher = team.view.getAgentContext(teacherRunId)!;
    const persistentStudent = team.view.getAgentContext(persistentStudentRunId)!;
    const taskStudent = team.view.getAgentContext(taskStudentRunId)!;

    emit(callbacks, 'AGENT_STATUS', statusPayload(1, teacherRunId, 'running'));
    emit(callbacks, 'SEGMENT_START', { occurred_at: '2026-11-23T16:55:09.697Z',
      change_sequence: 2,
      agent_run_id: teacherRunId,
      segment_id: 'teacher-segment',
      turn_id: 'turn-1',
      segment_type: 'text',
      metadata: null,
    });
    emit(callbacks, 'SEGMENT_CONTENT', { occurred_at: '2026-11-23T16:55:09.697Z',
      change_sequence: 3,
      agent_run_id: teacherRunId,
      segment_id: 'teacher-segment',
      turn_id: 'turn-1',
      segment_type: 'text',
      delta: 'Exact teacher output',
    });

    expect(teacher.state.currentStatus).toBe(AgentStatus.Running);
    expect((teacher.state.conversation.messages[0] as AIMessage | undefined)?.segments[0]).toMatchObject({
      content: 'Exact teacher output',
    });
    expect(persistentStudent.state.conversation.messages).toHaveLength(0);
    expect(taskStudent.state.conversation.messages).toHaveLength(0);
  });

  it('shows a member\'s failed message (a failed tool-list reopen) as an error in that member\'s conversation only (autobyteus-324 AC-007)', () => {
    const { callbacks, team } = createHarness();
    admitReady(callbacks, team);
    const teacher = team.view.getAgentContext(teacherRunId)!;
    const persistentStudent = team.view.getAgentContext(persistentStudentRunId)!;
    const message = "Couldn't give this run its new tools (thread/resume refused). Send your message again to retry, or stop and resume the run.";

    emit(callbacks, 'ERROR', { occurred_at: '2026-11-23T16:55:09.697Z',
      change_sequence: 1,
      agent_run_id: teacherRunId,
      code: 'RUNTIME_SESSION_REOPEN_FAILED',
      message,
      error_scope: null,
      error_effect: null,
      turn_id: null,
    });

    const segments = (teacher.state.conversation.messages.at(-1) as AIMessage | undefined)?.segments ?? [];
    expect(segments).toEqual([expect.objectContaining({ type: 'error', code: 'RUNTIME_SESSION_REOPEN_FAILED', message })]);
    expect(persistentStudent.state.conversation.messages).toHaveLength(0);
  });

  it('applies a content batch per member in item order and continues after its covered range (autobyteus-139)', () => {
    const { callbacks, team } = createHarness();
    admitReady(callbacks, team);
    const teacher = team.view.getAgentContext(teacherRunId)!;
    const taskStudent = team.view.getAgentContext(taskStudentRunId)!;
    const segment = (agentRunId: string) => ({ agent_run_id: agentRunId, segment_id: `${agentRunId}-segment`, turn_id: 'turn-1', segment_type: 'text', occurred_at: '2026-11-23T16:55:09.697Z' });
    emit(callbacks, 'SEGMENT_START', { change_sequence: 1, ...segment(teacherRunId), metadata: null });
    emit(callbacks, 'SEGMENT_START', { change_sequence: 2, ...segment(taskStudentRunId), metadata: null });
    emit(callbacks, 'SEGMENT_CONTENT_BATCH', { change_sequence: 3, change_sequence_through: 8, items: [
      { ...segment(teacherRunId), delta: 'xy' }, { ...segment(taskStudentRunId), delta: '12' },
    ] });
    emit(callbacks, 'SEGMENT_CONTENT_BATCH', { change_sequence: 9, change_sequence_through: 9, items: [{ ...segment(teacherRunId), delta: 'z' }] });

    expect(teacher.state.conversation.messages[0]).toMatchObject({ segments: [{ content: 'xyz' }] });
    expect(taskStudent.state.conversation.messages[0]).toMatchObject({ segments: [{ content: '12' }] });
    expect(team.view.getChangeSequence()).toBe(9);
    expect(team.view.needsStreamRecovery()).toBe(false);
  });

  it('adds a member background task only to that member AgentRun (AC-009)', () => {
    const { callbacks, team } = createHarness();
    admitReady(callbacks, team);
    const backgroundTasks = useAgentBackgroundTaskStore();

    emit(callbacks, 'BACKGROUND_TASK_UPDATED', {
      change_sequence: 1,
      agent_run_id: teacherRunId,
      task_id: 'bg-1',
      kind: 'shell',
      description: 'Wait for the build',
      command: 'sleep 20 && pnpm build',
      status: 'running',
      summary: null,
      end_reason: null,
      exit_code: null,
      started_at: '2026-09-29T16:48:20.000Z',
    });

    expect(backgroundTasks.getTasks(teacherRunId).map((task) => [task.taskId, task.status, task.command]))
      .toEqual([['bg-1', 'running', 'sleep 20 && pnpm build']]);

    // autobyteus-483: a member's task carries why it ended through the team stream.
    emit(callbacks, 'BACKGROUND_TASK_UPDATED', {
      change_sequence: 2,
      agent_run_id: teacherRunId,
      task_id: 'bg-1',
      kind: 'shell',
      description: 'Wait for the build',
      command: 'sleep 20 && pnpm build',
      status: 'stopped',
      summary: 'Background command "Wait for the build" was stopped after reaching its background time limit',
      end_reason: 'time_limit',
      exit_code: null,
      started_at: '2026-09-29T16:48:20.000Z',
    });
    expect(backgroundTasks.getTasks(teacherRunId).map((task) => [task.status, task.endReason, task.exitCode]))
      .toEqual([['stopped', 'time_limit', null]]);
    expect(backgroundTasks.getTasks(persistentStudentRunId)).toEqual([]);
    expect(team.view.getAgentContext(teacherRunId)!.state.currentStatus).not.toBe(AgentStatus.Running);
  });

  it('rejects a legacy identity-less Agent event instead of using the focused AgentRun', () => {
    const { callbacks, team } = createHarness();
    admitReady(callbacks, team);
    const teacher = team.view.getAgentContext(teacherRunId)!;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    emit(callbacks, 'AGENT_STATUS', {
      change_sequence: 1,
      status: 'running',
      trigger: null,
      tool_name: null,
      error_message: null,
      error_details: null, background_tasks_running: 0,
    recoverableBlock: null,
    });

    expect(teacher.state.currentStatus).not.toBe(AgentStatus.Running);
    expect(team.view.getChangeSequence()).toBe(0);
    expect(error).toHaveBeenCalledWith('Rejected invalid Team WebSocket message:', expect.anything());
    error.mockRestore();
  });

  it('routes successful tool execution through the browser owner for the exact AgentRun', () => {
    const { callbacks, team } = createHarness();
    admitReady(callbacks, team);
    emit(callbacks, 'TOOL_EXECUTION_SUCCEEDED', { occurred_at: '2026-11-23T16:55:09.697Z',
      change_sequence: 1,
      agent_run_id: teacherRunId,
      invocation_id: 'call-1',
      tool_name: 'open_tab',
      turn_id: 'turn-1',
      arguments: null,
      result: { tab_id: 'browser-session-1', url: 'https://example.com' },
    });
    expect(handleBrowserToolExecutionSucceededMock).toHaveBeenCalledWith(expect.objectContaining({
      invocation_id: 'call-1',
      tool_name: 'open_tab',
      result: { tab_id: 'browser-session-1', url: 'https://example.com' },
    }));
  });

  it('projects MEMBER_INPUT into the exact AgentRun without substitution', () => {
    const { callbacks, team } = createHarness();
    admitReady(callbacks, team);
    const taskStudent = team.view.getAgentContext(taskStudentRunId)!;
    const persistentStudent = team.view.getAgentContext(persistentStudentRunId)!;
    const teacher = team.view.getAgentContext(teacherRunId)!;

    emit(callbacks, 'MEMBER_INPUT_MESSAGE', {
      change_sequence: 1,
      recipient_agent_run_id: taskStudentRunId,
      message_id: 'member-input-1',
      dedupe_key: 'member-input:1',
      content: 'TASK_SCOPED_PEER_MESSAGE',
      input_origin: 'inter_agent_delivery',
      received_at: '2026-08-11T00:02:00.000Z',
      context_file_paths: [],
      sender_agent_run_id: teacherRunId,
      parent_communication_message_id: 'team-message-1',
    });

    // RD-004: an agent-to-agent delivery shows its sender ("From <Sender>:"), not a user bubble.
    expect(taskStudent.state.conversation.messages.at(-1)).toMatchObject({
      type: 'ai',
      segments: [{ type: 'inter_agent_message', messageId: 'member-input-1', senderAgentRunId: teacherRunId, content: 'TASK_SCOPED_PEER_MESSAGE' }],
    });
    expect(persistentStudent.state.conversation.messages).toHaveLength(0);
    expect(teacher.state.conversation.messages).toHaveLength(0);
  });

  it('rejects removed recipient-address fallback before any AgentRun mutation', () => {
    const { callbacks, team } = createHarness();
    admitReady(callbacks, team);
    const taskStudent = team.view.getAgentContext(taskStudentRunId)!;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    emit(callbacks, 'MEMBER_INPUT_MESSAGE', {
      change_sequence: 1,
      recipient_address: '/Student',
      message_id: 'member-input-legacy',
      dedupe_key: 'member-input:legacy',
      content: 'must not use address fallback',
      input_origin: 'inter_agent_delivery',
      received_at: '2026-08-11T00:03:00.000Z',
      context_file_paths: [],
      sender_agent_run_id: teacherRunId,
      parent_communication_message_id: null,
    });

    expect(taskStudent.state.conversation.messages).toHaveLength(0);
    expect(team.view.getChangeSequence()).toBe(0);
    expect(error).toHaveBeenCalledWith('Rejected invalid Team WebSocket message:', expect.anything());
    error.mockRestore();
  });

  it('adds the exact public Team communication record to the loaded Team-tab lists once (autobyteus-358)', async () => {
    const { callbacks, team } = createHarness();
    admitReady(callbacks, team);
    const owner = useCollaborationParticipantMessagesStore();
    const key = { rootKind: 'agent_team', rootRunId: rootTeamRunId, agentRunId: teacherRunId } as const;
    owner.load(key);
    await new Promise((resolve) => setTimeout(resolve, 0));
    emit(callbacks, 'TEAM_COMMUNICATION_MESSAGE', {
      change_sequence: 1,
      message: {
        message_id: 'team-message-1',
        sender_agent_run_id: teacherRunId,
        receiver_agent_run_id: taskStudentRunId,
        content: 'Coordinate the delegated task.',
        message_type: 'peer_message',
        created_at: '2026-08-11T00:04:00.000Z',
        reference_files: [],
      },
    });

    expect(owner.messagesOf(key)).toEqual([{
      messageId: 'team-message-1',
      senderAgentRunId: teacherRunId,
      receiverAgentRunId: taskStudentRunId,
      content: 'Coordinate the delegated task.',
      messageType: 'peer_message',
      createdAt: '2026-08-11T00:04:00.000Z',
      referenceFiles: [],
    }]);
    expect(team.view.getChangeSequence()).toBe(1);
  });

  it('keeps the Team-tab lists across a snapshot in the same live sequence they saw; another live sequence reloads them (SR-004, SR-005)', async () => {
    const { callbacks, team } = createHarness();
    admitReady(callbacks, team);
    const owner = useCollaborationParticipantMessagesStore();
    const key = { rootKind: 'agent_team', rootRunId: rootTeamRunId, agentRunId: teacherRunId } as const;
    owner.load(key);
    await new Promise((resolve) => setTimeout(resolve, 0));
    emit(callbacks, 'AGENT_STATUS', statusPayload(1, teacherRunId, 'running'));
    expect(owner.statusOf(key).state).toBe('loaded');
    const candidate = (snapshot: Record<string, unknown>) => {
      const candidateCallbacks = new Map<string, (payload?: any) => void>();
      const wsClient = { state: 'connected', connect: vi.fn(), disconnect: vi.fn(), send: vi.fn(), off: vi.fn(),
        on: vi.fn((event: string, callback: (payload?: any) => void) => candidateCallbacks.set(event, callback)) } as any;
      // The rebuilt view holds the same agents (a view that drops one a list names re-fetches that list, autobyteus-469 CR-002).
      const candidateTeam = buildTestTeamContext({ teamRunId: rootTeamRunId, coordinatorAddress: '/Teacher',
        rootChildren: [testAgentNode('/Teacher', { agentRunId: teacherRunId, displayName: 'Teacher' }),
          testAgentNode('/Student', { agentRunId: persistentStudentRunId, displayName: 'Student' }),
          testAgentNode('/Tutor', { agentRunId: taskStudentRunId, displayName: 'Tutor' })] });
      const service = new TeamStreamingService('ws://localhost:8000/ws/agent-team', { wsClient, onStreamRecoveryRequired: vi.fn() });
      void service.connectCandidate(rootTeamRunId, candidateTeam, snapshot.base_change_sequence as number);
      emit(candidateCallbacks, 'CONNECTED', { session_id: 'candidate-session', root_team_run_id: rootTeamRunId });
      emit(candidateCallbacks, 'TEAM_EXECUTION_VIEW_SNAPSHOT', { ...snapshotPayload(candidateTeam), ...snapshot });
    };

    // A recovery whose snapshot is based on an event the lists saw keeps them (no fetch).
    candidate({ base_change_sequence: 1 });
    expect(owner.statusOf(key).state).toBe('loaded');
    // Members' output moved the base, but no message is past what the lists hold (SR-007): kept.
    candidate({ base_change_sequence: 9, last_message_change_sequence: 1 });
    expect(owner.statusOf(key).state).toBe('loaded');
    // A message the lists did not see (sequence 11): they load again.
    candidate({ base_change_sequence: 12, last_message_change_sequence: 11 });
    expect(owner.statusOf(key).state).toBe('loading');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(owner.statusOf(key).state).toBe('loaded');
    // Another publisher (a stop and resume, or a restart) at a base the lists saw: they load again.
    candidate({ base_change_sequence: 1, live_sequence_id: 'live-2', last_message_change_sequence: 0 });
    expect(owner.statusOf(key).state).toBe('loading');
  });

  it('acts on the first rejected gap effect once and cannot revive the failed instance', () => {
    const { callbacks, recoveryRequired, service, team, wsClient } = createHarness();
    admitReady(callbacks, team);

    emit(callbacks, 'AGENT_STATUS', statusPayload(2, teacherRunId, 'running'));

    expect(service.isReady).toBe(false);
    expect(service.isReopenRequired).toBe(true);
    expect(team.view.getChangeSequence()).toBe(0);
    expect(team.view.getAgentContext(teacherRunId)?.state.currentStatus).not.toBe(AgentStatus.Running);
    expect(wsClient.disconnect).toHaveBeenCalledTimes(1);
    expect(recoveryRequired).toHaveBeenCalledTimes(1);
    expect(recoveryRequired).toHaveBeenCalledWith({
      kind: 'team_stream_recovery_required',
      rootTeamRunId,
    });

    emit(callbacks, 'AGENT_STATUS', statusPayload(1, teacherRunId, 'running'));
    expect(recoveryRequired).toHaveBeenCalledTimes(1);
    expect(team.view.getChangeSequence()).toBe(0);
    expect(() => service.connect(rootTeamRunId, team)).toThrow('TEAM_STREAM_REOPEN_REQUIRED');
  });

  it('admits a candidate only after the exact expected snapshot base', async () => {
    const callbacks = new Map<string, (payload?: any) => void>();
    const wsClient = {
      state: 'connected', connect: vi.fn(), disconnect: vi.fn(), send: vi.fn(),
      on: vi.fn((event: string, callback: (payload?: any) => void) => callbacks.set(event, callback)),
      off: vi.fn(),
    } as any;
    const team = buildTestTeamContext({
      teamRunId: rootTeamRunId,
      coordinatorAddress: '/Teacher',
      rootChildren: [testAgentNode('/Teacher', { agentRunId: teacherRunId, displayName: 'Teacher' })],
    });
    const service = new TeamStreamingService('ws://localhost:8000/ws/agent-team', { wsClient, onStreamRecoveryRequired: vi.fn() });
    const readiness = service.connectCandidate(rootTeamRunId, team, 7);

    emit(callbacks, 'CONNECTED', { session_id: 'candidate-session', root_team_run_id: rootTeamRunId });
    emit(callbacks, 'TEAM_EXECUTION_VIEW_SNAPSHOT', snapshotPayload(team, 7));

    await expect(readiness).resolves.toBeUndefined();
    expect(service.isReady).toBe(true);
    expect(team.view.getChangeSequence()).toBe(7);
  });

  it('rejects and stops a candidate whose snapshot base does not match', async () => {
    const callbacks = new Map<string, (payload?: any) => void>();
    const wsClient = {
      state: 'connected', connect: vi.fn(), disconnect: vi.fn(), send: vi.fn(),
      on: vi.fn((event: string, callback: (payload?: any) => void) => callbacks.set(event, callback)),
      off: vi.fn(),
    } as any;
    const team = buildTestTeamContext({
      teamRunId: rootTeamRunId,
      coordinatorAddress: '/Teacher',
      rootChildren: [testAgentNode('/Teacher', { agentRunId: teacherRunId, displayName: 'Teacher' })],
    });
    const service = new TeamStreamingService('ws://localhost:8000/ws/agent-team', { wsClient, onStreamRecoveryRequired: vi.fn() });
    const readiness = service.connectCandidate(rootTeamRunId, team, 7);

    emit(callbacks, 'CONNECTED', { session_id: 'candidate-session', root_team_run_id: rootTeamRunId });
    emit(callbacks, 'TEAM_EXECUTION_VIEW_SNAPSHOT', snapshotPayload(team, 8));

    await expect(readiness).rejects.toThrow('TEAM_STREAM_SNAPSHOT_BASE_MISMATCH');
    expect(service.isReopenRequired).toBe(true);
    expect(wsClient.disconnect).toHaveBeenCalledTimes(1);
    expect(team.view.getChangeSequence()).toBe(0);
  });
});

// autobyteus-654 H3 (R-3, R-10): an invalid in-band snapshot on a ready stream needs recovery, as a gap does; any other
// invalid message is logged and dropped.
describe('TeamStreamingService: an invalid in-band snapshot', () => {
  beforeEach(() => vi.clearAllMocks());

  const readyHarness = () => {
    const harness = createHarness();
    admitReady(harness.callbacks, harness.team);
    expect(harness.service.isReady).toBe(true);
    return harness;
  };
  const expectRecoveryRequired = (harness: ReturnType<typeof createHarness>) => {
    expect(harness.service.isReopenRequired).toBe(true);
    expect(harness.wsClient.disconnect).toHaveBeenCalledTimes(1);
    expect(harness.recoveryRequired).toHaveBeenCalledWith({ kind: 'team_stream_recovery_required', rootTeamRunId });
  };

  it('a snapshot the view rejects (another root) enters reopen_required and asks for recovery', () => {
    const harness = readyHarness();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    emit(harness.callbacks, 'TEAM_EXECUTION_VIEW_SNAPSHOT', { ...snapshotPayload(harness.team), root_team_run_id: 'foreign-root' });
    expectRecoveryRequired(harness);
    expect(error).toHaveBeenCalledWith('Rejected invalid Team snapshot; the Team stream needs recovery:', expect.anything());
    error.mockRestore();
  });

  it('a snapshot that cannot be parsed (its raw type names a snapshot) enters reopen_required', () => {
    const harness = readyHarness();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    emit(harness.callbacks, 'TEAM_EXECUTION_VIEW_SNAPSHOT', { root_team_run_id: rootTeamRunId, base_change_sequence: 'not a number' });
    expectRecoveryRequired(harness);
    error.mockRestore();
  });

  it('a snapshot in a wrong phase (before the connected root) enters reopen_required', () => {
    const harness = createHarness();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    emit(harness.callbacks, 'TEAM_EXECUTION_VIEW_SNAPSHOT', snapshotPayload(harness.team));
    expectRecoveryRequired(harness);
    error.mockRestore();
  });

  it('any other invalid message, or one that is not JSON, is logged and dropped: the stream stays ready', () => {
    const harness = readyHarness();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    emit(harness.callbacks, 'AGENT_STATUS', { change_sequence: 'x' });
    harness.callbacks.get('onMessage')?.('{not json');
    expect(harness.service.isReady).toBe(true);
    expect(harness.service.isReopenRequired).toBe(false);
    expect(harness.recoveryRequired).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith('Rejected invalid Team WebSocket message:', expect.anything());
    error.mockRestore();
  });
});
