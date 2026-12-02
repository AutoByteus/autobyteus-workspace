import { describe, expect, it, vi } from 'vitest';
import type { AgentInputStateDto } from '@autobyteus/agent-presentation-contracts';
import { handleAgentInputState } from '../agentInputStateHandler';
import { handleUserMessageRow } from '../userMessageProjection';
import { parseServerMessage } from '../../protocol/messageParser';
import { createPinia, setActivePinia } from 'pinia';
import { applyEarlierHistoryPage } from '~/services/agentStreaming/earlierHistory';
import { foldHistory, historyFrame, reloadedConversation } from '~/test-support/historyFrames';
import { AgentStatus } from '~/types/agent/AgentStatus';

vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => ({ applyRunNavigationEffect: vi.fn() }) }));

/**
 * autobyteus-677 W-2, S-7: every path a user message reaches the window carries who wrote it. A message another node's
 * owner wrote carries `peerOwnerNode` (the pending entry on `/ws/agent`, the user row on an agent's own stream, a
 * member's too, a reload, an earlier trace page); the person's own carries none.
 */
const context = () => ({
  state: { runId: 'run', currentStatus: AgentStatus.Idle, recoverableBlock: null, inputProjection: null,
    conversation: { messages: [], updatedAt: '' }, pendingMessages: [], markEventMonitorPresentationChanged() {} },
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
    // The pending tray (autobyteus-688 C-3).
    expect(c.state.pendingMessages.map((message: any) => [message.messageId, message.peerOwnerNode ?? null]))
      .toEqual([['m-peer', 'studio'], ['m-own', null]]);
  });

  it('W-2: a member\'s input from a peer owner, on its own stream (autobyteus-688 C-6), is that owner\'s message; the person\'s own is not', () => {
    const row = (messageId: string, senderPeerNode: string | null) => ({ turn_id: 't1', message_id: messageId, dedupe_key: `d-${messageId}`,
      content: senderPeerNode ? PEER_TEXT : 'mine', context_file_paths: [], image_urls: [], sender_peer_node: senderPeerNode,
      occurred_at: '2026-11-30T08:00:00.000Z' });
    const c = context();
    handleUserMessageRow(row('m-peer', 'studio'), c);
    handleUserMessageRow(row('m-own', null), c);
    expect(c.conversation.messages).toMatchObject([{ type: 'user', messageId: 'm-peer', peerOwnerNode: 'studio' }, { type: 'user', messageId: 'm-own' }]);
    expect(c.conversation.messages[1]).not.toHaveProperty('peerOwnerNode');
  });

  // A reopened view and an earlier page fold the same history frames (autobyteus-688 C-1, C-4).
  const stored = [
    historyFrame.turnStarted('t1', 1),
    historyFrame.notice({ turnId: 't1', senderId: 'system.task_delegation', content: 'the packet', messageId: 'packet-1', ts: 1 }),
    historyFrame.turnStarted('t2', 2),
    historyFrame.user({ turnId: 't2', content: PEER_TEXT, messageId: 'm-peer', senderPeerNode: 'studio', ts: 2 }),
    historyFrame.turnStarted('t3', 3),
    historyFrame.user({ turnId: 't3', content: 'mine', messageId: 'm-own', ts: 3 }),
  ];
  const owners = (messages: any[]) => messages.filter((message) => message.type === 'user')
    .map((message) => [message.messageId, message.peerOwnerNode ?? null]);

  it('read back: the delegation\'s notice is a notice segment; a peer owner\'s message keeps its node; the person\'s own has none', () => {
    setActivePinia(createPinia());
    const conversation = reloadedConversation('run-1', stored);
    expect(conversation.messages.flatMap((message) => message.type === 'ai' ? message.segments : []))
      .toContainEqual(expect.objectContaining({ type: 'system_task_notification', senderId: 'system.task_delegation', content: 'the packet', messageId: 'packet-1' }));
    expect(owners(conversation.messages)).toEqual([['m-peer', 'studio'], ['m-own', null]]);
  });

  it('an earlier page: a peer owner\'s message keeps its node; the person\'s own has none', () => {
    setActivePinia(createPinia());
    const view = foldHistory('run-1', [historyFrame.turnStarted('t4', 4), historyFrame.user({ turnId: 't4', content: 'latest', messageId: 'm-4', ts: 4 })]);
    applyEarlierHistoryPage(view, { frames: stored, earlier: null });
    expect(owners(view.state.conversation.messages)).toEqual([['m-peer', 'studio'], ['m-own', null], ['m-4', null]]);
  });
});
