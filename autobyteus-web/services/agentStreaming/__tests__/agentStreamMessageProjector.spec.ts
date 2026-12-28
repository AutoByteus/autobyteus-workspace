import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { applyLiveAgentFrame, foldAgentFrame } from '../agentStreamMessageProjector';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { useRunHistoryStore } from '~/stores/runHistoryStore';

const buildContext = (): AgentContext => {
  const conversation = {
    id: 'member-run-1',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messages: [],
  };
  return new AgentContext({
    agentDefinitionId: 'worker',
    agentDefinitionName: 'Worker',
    llmModelIdentifier: 'model',
    runtimeKind: 'autobyteus',
    workspaceId: null,
    workspaceMetadata: null,
    autoExecuteTools: false,
    isLocked: true,
    llmConfig: null,
  }, new AgentRunState('member-run-1', conversation));
};

describe('agent stream message projector', () => {
  beforeEach(() => setActivePinia(createPinia()));
  afterEach(() => vi.useRealTimers());

  it('commits visible changes once and ignores structural-only protocol traffic', () => {
    const context = buildContext();
    applyLiveAgentFrame({ type: 'CONNECTED', payload: {} } as any, { kind: 'team_member', context, teamRunId: 'team-1', agentRunId: 'member-run-1', memberAddress: '/worker' });
    expect(context.state.eventMonitorPresentationRevision).toBe(0);

    const start = {
      type: 'SEGMENT_START',
      payload: { occurred_at: '2026-11-23T16:55:09.697Z', id: 'segment-1', turn_id: 'turn-1', segment_type: 'text' },
    } as any;
    applyLiveAgentFrame(start, { kind: 'team_member', context, teamRunId: 'team-1', agentRunId: 'member-run-1', memberAddress: '/worker' });
    expect(context.state.eventMonitorPresentationRevision).toBe(1);

    applyLiveAgentFrame(start, { kind: 'team_member', context, teamRunId: 'team-1', agentRunId: 'member-run-1', memberAddress: '/worker' });
    expect(context.state.eventMonitorPresentationRevision).toBe(1);
  });

  it.each(['standalone', 'team_member'] as const)(
    'preserves terminal status presentation plus activity in one %s exact patch',
    (kind) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-08-09T10:15:30.000Z'));
      const context = buildContext();
      context.state.currentStatus = AgentStatus.Running;
      context.conversation.messages.push({
        type: 'ai',
        text: '',
        timestamp: new Date('2026-08-09T10:15:00.000Z'),
        isComplete: false,
        segments: [],
      });
      const store = useRunHistoryStore();
      const patchSpy = vi.spyOn(store, 'applyRunNavigationEffect').mockReturnValue(true);
      const topologySpy = vi.spyOn(store, 'refreshRunNavigationTopology');
      const target = kind === 'standalone'
        ? { kind, context, runId: 'member-run-1' } as const
        : {
            kind,
            context,
            teamRunId: 'team-1',
            agentRunId: 'member-run-1',
            memberAddress: '/worker',
          } as const;

      const effects = applyLiveAgentFrame({
        type: 'AGENT_STATUS',
        payload: { status: 'idle', agent_id: 'member-run-1' },
      } as any, target);

      expect(context.state.currentStatus).toBe(AgentStatus.Idle);
      expect(context.conversation.messages[0]).toMatchObject({ isComplete: true });
      // The conversation's time is its latest row's server time, not the viewer's clock (autobyteus-628 D-3).
      expect(context.conversation.updatedAt).toBe('2026-08-09T10:15:00.000Z');
      // A status moves the row's status; its time is the node's last activity (autobyteus-688 C-8).
      expect(effects.navigation).toEqual({ kind: 'PRESENTATION' });
      expect(patchSpy).toHaveBeenCalledTimes(1);
      expect(patchSpy.mock.calls[0]?.[1]).toEqual(effects.navigation);
      expect(patchSpy.mock.calls[0]?.[0]).toMatchObject({
        kind,
        currentStatus: AgentStatus.Idle,
      });
      expect(topologySpy).not.toHaveBeenCalled();
    },
  );

  describe('the run list\'s time is the node\'s last activity, never a frame\'s (autobyteus-688 C-8)', () => {
    const NODE_TIME = '2026-11-30T19:39:00.000Z';
    const target = (context: AgentContext) => ({ kind: 'standalone', context, runId: 'member-run-1' } as const);
    beforeEach(() => {
      vi.useFakeTimers();
      // The viewer's clock is a day and a half ahead of the node's.
      vi.setSystemTime(new Date('2026-12-02T08:00:00.000Z'));
    });

    it.each([
      ['a timed segment', { type: 'SEGMENT_START', payload: { occurred_at: NODE_TIME, id: 'segment-1', turn_id: 'turn-1', segment_type: 'text' } }],
      ['an input state', { type: 'AGENT_INPUT_STATE', payload: { run_instance_id: 'instance-1', revision: 1, recoverableBlock: null, entries: [{
        sequence: 1, message_id: 'm-1', dedupe_key: 'd-1', turn_id: null, state: 'queued', content: 'Input 1', sender_type: 'user',
        file_attachments: [], accepted_at: NODE_TIME, sender_peer_node: null }] } }],
    ])('%s changes the conversation and leaves the run list\'s row as it is', (_label, frame) => {
      const context = buildContext();
      const patch = vi.spyOn(useRunHistoryStore(), 'applyRunNavigationEffect').mockReturnValue(true);
      const effects = applyLiveAgentFrame(frame as any, target(context));
      expect(effects.conversationChanged).toBe(true);
      expect(effects.navigation).toEqual({ kind: 'NONE' });
      expect(patch).not.toHaveBeenCalled();
    });
  });

  // autobyteus-925 UC-016: a send the node refuses must leave the running turn alone.
  describe('a send the node refuses', () => {
    const NODE_TIME = '2026-12-25T10:00:00.000Z';
    const fold = (context: AgentContext, type: string, payload: object) =>
      foldAgentFrame({ type, payload: { occurred_at: NODE_TIME, ...payload } } as any, context);
    const commandRunning = (status: AgentStatus) => {
      const context = buildContext();
      context.state.currentStatus = status;
      fold(context, 'TOOL_EXECUTION_STARTED', {
        turn_id: 'turn-1', invocation_id: 'call-1', tool_name: 'run_bash', arguments: { command: 'sleep 150' },
      });
      return context;
    };
    const waiting = (context: AgentContext) => context.state.pendingMessages.push({
      type: 'user', messageId: 'm-1', dedupeKey: 'd-1', text: 'hi', contextFilePaths: [], timestamp: null,
    });
    const refuse = (context: AgentContext, code = 'TASK_AGENT_RESOURCES_UNAVAILABLE') => fold(context, 'AGENT_COMMAND_ACK', {
      command_type: 'SEND_MESSAGE', run_id: 'member-run-1', message_id: 'm-1', dedupe_key: 'd-1',
      state: 'rejected', accepted: false, duplicate: false, code, message: 'Input was refused.',
    });
    const shown = (context: AgentContext) => context.conversation.messages.flatMap((message: any) => message.type === 'user'
      ? [`user ${message.text}`]
      : message.segments.map((segment: any) => segment.type === 'error' ? `error ${segment.message}`
        : segment.type === 'text' ? `text ${segment.content}` : `command ${segment.status}`));

    it('the running command keeps its card and ends with its success; the message leaves the tray and stands above its error', () => {
      const context = commandRunning(AgentStatus.Running);
      waiting(context);

      const effects = refuse(context);

      expect(effects.conversationChanged).toBe(true);
      expect(context.state.currentStatus).toBe(AgentStatus.Running);
      expect(context.state.pendingMessages).toEqual([]);
      expect(shown(context)).toEqual(['command executing', 'user hi', 'error Input was refused.']);
      expect(context.conversation.messages.at(-1)).toMatchObject({ isComplete: true, timestamp: new Date(NODE_TIME) });

      fold(context, 'TOOL_EXECUTION_SUCCEEDED', { turn_id: 'turn-1', invocation_id: 'call-1', tool_name: 'run_bash', arguments: {}, result: 'ALL DONE' });
      fold(context, 'SEGMENT_CONTENT', { id: 'segment-2', turn_id: 'turn-1', segment_type: 'text', delta: 'finished' });
      fold(context, 'TURN_COMPLETED', { turn_id: 'turn-1' });
      expect(shown(context)).toEqual(['command success', 'user hi', 'error Input was refused.', 'text finished']);
    });

    it('with no own send in the tray (a held or a peer send) only the error is added', () => {
      const context = commandRunning(AgentStatus.Running);

      refuse(context);

      expect(shown(context)).toEqual(['command executing', 'error Input was refused.']);
    });

    it('for an agent that is not working, the message stands above its error too', () => {
      const context = buildContext();
      context.state.currentStatus = AgentStatus.Idle;
      waiting(context);
      context.submissionPending = true;

      refuse(context, 'ACTIVATION_FAILED');

      expect(context.submissionPending).toBe(false);
      expect(context.state.pendingMessages).toEqual([]);
      expect(shown(context)).toEqual(['user hi', 'error Input was refused.']);
    });

    it('a rejected collaborator add adds nothing: the notice above the box reports it', () => {
      const context = commandRunning(AgentStatus.Running);

      refuse(context, 'COLLABORATOR_ADD_FAILED');

      expect(shown(context)).toEqual(['command executing']);
    });
  });
});
