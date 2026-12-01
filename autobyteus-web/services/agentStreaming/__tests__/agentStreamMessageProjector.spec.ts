import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { dispatchAgentStreamMessage } from '../agentStreamMessageProjector';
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
    dispatchAgentStreamMessage({ type: 'CONNECTED', payload: {} } as any, { kind: 'team_member', context, teamRunId: 'team-1', agentRunId: 'member-run-1', memberAddress: '/worker' });
    expect(context.state.eventMonitorPresentationRevision).toBe(0);

    const start = {
      type: 'SEGMENT_START',
      payload: { occurred_at: '2026-11-23T16:55:09.697Z', id: 'segment-1', turn_id: 'turn-1', segment_type: 'text' },
    } as any;
    dispatchAgentStreamMessage(start, { kind: 'team_member', context, teamRunId: 'team-1', agentRunId: 'member-run-1', memberAddress: '/worker' });
    expect(context.state.eventMonitorPresentationRevision).toBe(1);

    dispatchAgentStreamMessage(start, { kind: 'team_member', context, teamRunId: 'team-1', agentRunId: 'member-run-1', memberAddress: '/worker' });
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

      const effects = dispatchAgentStreamMessage({
        type: 'AGENT_STATUS',
        payload: { status: 'idle', agent_id: 'member-run-1' },
      } as any, target);

      expect(context.state.currentStatus).toBe(AgentStatus.Idle);
      expect(context.conversation.messages[0]).toMatchObject({ isComplete: true });
      // The conversation's time is its latest row's server time, not the viewer's clock (autobyteus-628 D-3).
      expect(context.conversation.updatedAt).toBe('2026-08-09T10:15:00.000Z');
      // The status frame carries no node time: the run list's time stays, the viewer's clock is never used (688 DEC-005).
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

  describe('the run list\'s activity time is the node\'s (autobyteus-688 DEC-005)', () => {
    const NODE_TIME = '2026-11-30T19:39:00.000Z';
    const target = (context: AgentContext) => ({ kind: 'standalone', context, runId: 'member-run-1' } as const);
    const start = (occurredAt: string) => ({ type: 'SEGMENT_START',
      payload: { occurred_at: occurredAt, id: 'segment-1', turn_id: 'turn-1', segment_type: 'text' } } as any);
    beforeEach(() => {
      vi.useFakeTimers();
      // The viewer's clock is a day and a half ahead of the node's.
      vi.setSystemTime(new Date('2026-12-02T08:00:00.000Z'));
    });

    it('a timed frame moves the run list to exactly its occurred_at', () => {
      const context = buildContext();
      const patch = vi.spyOn(useRunHistoryStore(), 'applyRunNavigationEffect').mockReturnValue(true);
      const effects = dispatchAgentStreamMessage(start(NODE_TIME), target(context));
      expect(effects.navigation).toEqual({ kind: 'ACTIVITY', occurredAt: NODE_TIME });
      expect(patch).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ kind: 'standalone', runId: 'member-run-1' }),
        { kind: 'ACTIVITY', occurredAt: NODE_TIME });
    });

    it('a SEGMENT_END (no node time) changes the conversation and leaves the run list\'s time as it is', () => {
      const context = buildContext();
      dispatchAgentStreamMessage(start(NODE_TIME), target(context));
      dispatchAgentStreamMessage({ type: 'SEGMENT_CONTENT', payload: { occurred_at: NODE_TIME, id: 'segment-1', turn_id: 'turn-1',
        segment_type: 'text', delta: 'Summary.' } } as any, target(context));
      const patch = vi.spyOn(useRunHistoryStore(), 'applyRunNavigationEffect').mockReturnValue(true);
      const effects = dispatchAgentStreamMessage({ type: 'SEGMENT_END', payload: { id: 'segment-1', turn_id: 'turn-1',
        metadata: null, interrupted: false, reason: null, failed: false, error: null } } as any, target(context));
      expect(effects.conversationChanged).toBe(true);
      expect(effects.navigation).toEqual({ kind: 'NONE' });
      expect(patch).not.toHaveBeenCalled();
    });

    it('an input state moves the run list to its newest entry\'s accepted_at', () => {
      const context = buildContext();
      const patch = vi.spyOn(useRunHistoryStore(), 'applyRunNavigationEffect').mockReturnValue(true);
      const entry = (sequence: number, acceptedAt: string) => ({ sequence, message_id: `m-${sequence}`, dedupe_key: `d-${sequence}`,
        turn_id: null, state: 'queued', content: `Input ${sequence}`, sender_type: 'user', file_attachments: [], accepted_at: acceptedAt });
      const effects = dispatchAgentStreamMessage({ type: 'AGENT_INPUT_STATE', payload: { run_instance_id: 'instance-1', revision: 1,
        entries: [entry(1, '2026-11-30T19:38:00.000Z'), entry(2, NODE_TIME)], recoverableBlock: null } } as any, target(context));
      expect(effects.navigation).toEqual({ kind: 'ACTIVITY', occurredAt: NODE_TIME });
      expect(patch).toHaveBeenCalledOnce();
    });
  });
});
