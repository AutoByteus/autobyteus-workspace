import { describe, expect, it, vi } from 'vitest';
import type { AgentInputStateDto } from '@autobyteus/agent-presentation-contracts';
import { handleAgentInputState } from '../agentInputStateHandler';
import { handleMemberInputMessage } from '../memberInputMessageHandler';
import { parseServerMessage } from '../../protocol/messageParser';
import { toAgentPresentationProjectionMessage, toAgentProjectionMessage } from '../../teamStreamDtoAdapters';
import { buildConversationFromProjection } from '~/services/runHydration/runProjectionConversation';
import { buildEventMonitorActiveTraceBrowsePresentation } from '~/services/eventMonitor/eventMonitorActiveTraceBrowsePresentation';
import { AgentStatus } from '~/types/agent/AgentStatus';

vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => ({ applyRunNavigationEffect: vi.fn() }) }));

/**
 * autobyteus-677 W-2, S-7: every path a user message reaches the window carries who wrote it. A message another node's
 * owner wrote carries `peerOwnerNode` (the pending entry on `/ws/agent`, the member input on Team and Org streams, a
 * reload, an earlier trace page); the person's own carries none. A delegation's notice keeps its sender on Team and Org
 * streams (W-1's label).
 */
const context = () => ({
  state: { runId: 'run', currentStatus: AgentStatus.Idle, recoverableBlock: null, inputProjection: null,
    conversation: { messages: [], updatedAt: '' }, markEventMonitorPresentationChanged() {} },
  contextFilePaths: [], requestedSkillNames: [], submissionPending: false,
  get conversation() { return this.state.conversation; },
}) as any;
const PEER_TEXT = 'From the owner of node "studio":\n\nstatus?';

describe('who wrote a user message, on every path to the window (autobyteus-677)', () => {
  it('S-7: a pending entry from a peer owner (the standalone live path) is that owner\'s message; the person\'s own is not', () => {
    const entry = (messageId: string, content: string, senderPeerNode: string | null): AgentInputStateDto['entries'][number] => ({
      sequence: messageId === 'm-peer' ? 1 : 2, message_id: messageId, dedupe_key: `d-${messageId}`, turn_id: null, content,
      state: 'queued', sender_type: 'user', accepted_at: '2026-11-30T08:00:00.000Z', file_attachments: [], sender_peer_node: senderPeerNode,
    });
    const payload: AgentInputStateDto = { run_instance_id: 'live-1', revision: 1, recoverableBlock: null,
      entries: [entry('m-peer', PEER_TEXT, 'studio'), entry('m-own', 'mine', null)] };
    // The contract admits the field (strict schema).
    expect(parseServerMessage(JSON.stringify({ type: 'AGENT_INPUT_STATE', payload }))).toEqual({ type: 'AGENT_INPUT_STATE', payload });
    const c = context();
    handleAgentInputState(payload, c);
    expect(c.conversation.messages.map((message: any) => [message.messageId, message.peerOwnerNode ?? null]))
      .toEqual([['m-peer', 'studio'], ['m-own', null]]);
  });

  it('W-2: a Team or Org member input from a peer owner is that owner\'s message (both stream adapters pass the node)', () => {
    const memberInput = { message_id: 'm-peer', dedupe_key: 'd-peer', content: PEER_TEXT, input_origin: 'user_message' as const,
      received_at: '2026-11-30T08:00:00.000Z', context_file_paths: [], sender_agent_run_id: null, parent_communication_message_id: null,
      sender_peer_node: 'studio' };
    const team = toAgentProjectionMessage({ type: 'MEMBER_INPUT_MESSAGE', payload: { ...memberInput, change_sequence: 3, recipient_agent_run_id: 'writer-run' } } as any, 'writer-run');
    const org = toAgentPresentationProjectionMessage({ type: 'MEMBER_INPUT_MESSAGE', payload: memberInput } as any, 'writer-run');
    for (const frame of [team, org]) {
      expect(frame).toMatchObject({ type: 'MEMBER_INPUT_MESSAGE', payload: { sender_peer_node: 'studio' } });
      const c = context();
      handleMemberInputMessage(frame.payload as any, c);
      expect(c.conversation.messages).toMatchObject([{ type: 'user', messageId: 'm-peer', peerOwnerNode: 'studio' }]);
    }
    const own = toAgentProjectionMessage({ type: 'MEMBER_INPUT_MESSAGE', payload: { ...memberInput, sender_peer_node: null, change_sequence: 4, recipient_agent_run_id: 'writer-run' } } as any, 'writer-run');
    const c = context();
    handleMemberInputMessage(own.payload as any, c);
    expect(c.conversation.messages[0]).not.toHaveProperty('peerOwnerNode');
  });

  it('W-1: a Team or Org notice keeps its sender id (so the delegation\'s notice is "New task"); one without stays "system"', () => {
    const notice = (sender: Record<string, unknown>) => ({ sender, content: 'the packet', message_id: 'packet-1', occurred_at: '2026-11-30T08:00:00.000Z' });
    expect(toAgentPresentationProjectionMessage({ type: 'SYSTEM_TASK_NOTIFICATION', payload: notice({ kind: 'system', sender_id: 'system.task_delegation' }) } as any, 'writer-run'))
      .toMatchObject({ payload: { sender_id: 'system.task_delegation' } });
    expect(toAgentProjectionMessage({ type: 'SYSTEM_TASK_NOTIFICATION', payload: { ...notice({ kind: 'system', sender_id: 'system.task_delegation' }), change_sequence: 5, agent_run_id: 'writer-run' } } as any, 'writer-run'))
      .toMatchObject({ payload: { sender_id: 'system.task_delegation' } });
    expect(toAgentPresentationProjectionMessage({ type: 'SYSTEM_TASK_NOTIFICATION', payload: notice({ kind: 'system' }) } as any, 'writer-run'))
      .toMatchObject({ payload: { sender_id: 'system' } });
  });

  it('read back: the delegation\'s notice is a notice segment; a peer owner\'s message keeps its node; the person\'s own has none', () => {
    const conversation = buildConversationFromProjection('run-1', [
      { kind: 'system_task_notification', role: null, senderId: 'system.task_delegation', content: 'the packet', messageId: 'packet-1', ts: 1 },
      { kind: 'message', role: 'user', content: PEER_TEXT, messageId: 'm-peer', peerOwnerNode: 'studio', ts: 2 },
      { kind: 'message', role: 'user', content: 'mine', messageId: 'm-own', ts: 3 },
    ], { agentDefinitionId: 'agent-1', agentName: 'Agent', llmModelIdentifier: 'm' });
    expect(conversation.messages.flatMap((message) => message.type === 'ai' ? message.segments : []))
      .toContainEqual({ type: 'system_task_notification', senderId: 'system.task_delegation', content: 'the packet', messageId: 'packet-1' });
    expect(conversation.messages.filter((message) => message.type === 'user').map((message: any) => [message.messageId, message.peerOwnerNode ?? null]))
      .toEqual([['m-peer', 'studio'], ['m-own', null]]);
  });

  it('an earlier trace page: a peer owner\'s message keeps its node; the person\'s own has none', () => {
    const userEvent = (eventId: string, text: string, peerOwnerNode: string | null) => ({
      __typename: 'EventMonitorActiveTracePageEvent', eventId, turnGroupId: `turn:${eventId}`, occurredAtMs: 9,
      visuals: [{ __typename: 'EventMonitorUserVisual', kind: 'user', eventId, visualId: `visual:${eventId}`, kindOrdinal: 0, text, attachments: [], peerOwnerNode }],
    });
    const items = buildEventMonitorActiveTraceBrowsePresentation([userEvent('e1', PEER_TEXT, 'studio'), userEvent('e2', 'mine', null)] as any);
    expect(items.map((item: any) => [item.kind, item.message.peerOwnerNode ?? null])).toEqual([['user', 'studio'], ['user', null]]);
  });
});
