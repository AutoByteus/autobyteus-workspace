import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { handleUserMessageRow } from '../handlers/userMessageProjection';
import { handleSystemTaskNotification } from '../handlers/systemTaskNotificationHandler';
import { handleInterAgentMessage } from '../handlers/teamHandler';
import { parseServerMessage } from '../protocol/messageParser';
import { historyFrame, reloadedConversation } from '~/test-support/historyFrames';
import FullMessageToggle from '~/components/conversation/FullMessageToggle.vue';
import { fullMessageOf } from '~/utils/conversation/fullMessage';

vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => ({ applyRunNavigationEffect: vi.fn() }) }));

/**
 * autobyteus-83 REQ-011 (AC-016, UC-015): a row whose input carried the platform preface (the runtime hand-over) keeps it,
 * on every path to the window and for each of the four rows it can ride on.
 */
const HANDOVER = '[Platform notice — runtime changed]\n\nYour earlier work is in the journals.';
const NOTICE_TEXT = 'Continue the task where it was left off.';
const at = '2026-12-11T08:00:00.000Z';

const context = () => ({
  state: { runId: 'run', recoverableBlock: null, inputProjection: null, conversation: { messages: [], updatedAt: '' },
    pendingMessages: [], markEventMonitorPresentationChanged() {} },
  contextFilePaths: [], requestedSkillNames: [], submissionPending: false,
  get conversation() { return this.state.conversation; },
}) as any;
const segments = (c: any) => c.conversation.messages.flatMap((message: any) => message.type === 'ai' ? message.segments : []);

describe('the shown preface on the live rows', () => {
  it('a person\'s message keeps it, and one without a preface has none', () => {
    const c = context();
    const row = (messageId: string, preface?: string) => ({ turn_id: 't1', message_id: messageId, dedupe_key: null, content: 'Carry on.',
      context_file_paths: [], image_urls: [], sender_peer_node: null, occurred_at: at, ...(preface ? { preface } : {}) });
    handleUserMessageRow(row('m1', HANDOVER), c);
    handleUserMessageRow(row('m2'), c);
    expect(c.conversation.messages[0]).toMatchObject({ type: 'user', text: 'Carry on.', preface: HANDOVER });
    expect(c.conversation.messages[1]).not.toHaveProperty('preface');
  });

  it('a notice keeps it (the continue row after a switch), and a notice without one has none', () => {
    const c = context();
    handleSystemTaskNotification({ occurred_at: at, sender_id: 'system.failed_turn_continue', content: NOTICE_TEXT, message_id: 'n1', turn_id: 't2', preface: HANDOVER }, c);
    handleSystemTaskNotification({ occurred_at: at, sender_id: 'system.failed_turn_continue', content: NOTICE_TEXT, message_id: 'n2', turn_id: 't3' }, c);
    expect(segments(c)).toMatchObject([{ messageId: 'n1', preface: HANDOVER }, { messageId: 'n2' }]);
    expect(segments(c)[1]).not.toHaveProperty('preface');
  });

  it('an agent\'s message keeps it, also when the same message is seen again with it', () => {
    const c = context();
    const frame = { occurred_at: at, message_id: 'a1', sender_agent_id: 'agent-9', recipient_role_name: '', content: 'Please review.', message_type: 'agent_message' };
    expect(handleInterAgentMessage(frame, c)).toBe(true);
    expect(segments(c)[0]).not.toHaveProperty('preface');
    expect(handleInterAgentMessage({ ...frame, preface: HANDOVER }, c)).toBe(true);
    expect(segments(c)[0]).toMatchObject({ messageId: 'a1', preface: HANDOVER });
    expect(handleInterAgentMessage({ ...frame, preface: HANDOVER }, c)).toBe(false);
  });

  it('keeps opaque notice details beside the preface on both the live row and a reload', () => {
    setActivePinia(createPinia());
    const details = { kind: 'runtime_switch', to: { llmConfig: { reasoning_effort: 'high' } } };
    const notice = historyFrame.notice({ turnId: 't', messageId: 'n', senderId: 'system.usage_limit',
      content: NOTICE_TEXT, preface: HANDOVER, ts: 2 });
    const frame = { ...notice, payload: { ...notice.payload, details } };
    const parsed = parseServerMessage(JSON.stringify(frame));
    if (parsed?.type !== 'SYSTEM_TASK_NOTIFICATION') throw new Error('Expected the notice frame');
    const live = context();
    handleSystemTaskNotification(parsed.payload, live);
    const conversation = reloadedConversation('run', [historyFrame.turnStarted('t', 1), frame]);
    expect(segments(live)).toMatchObject([{ senderId: 'system.usage_limit', preface: HANDOVER, details }]);
    expect(segments({ conversation })).toEqual(segments(live));
  });

  it('the stream parser accepts the three frames with a preface', () => {
    for (const frame of [
      { type: 'USER_MESSAGE', payload: { turn_id: 't', message_id: 'm', dedupe_key: null, content: 'x', context_file_paths: [], image_urls: [], sender_peer_node: null, occurred_at: at, preface: HANDOVER } },
      { type: 'SYSTEM_TASK_NOTIFICATION', payload: { sender_id: 's', content: 'x', message_id: 'n', occurred_at: at, preface: HANDOVER } },
      { type: 'INTER_AGENT_MESSAGE', payload: { sender_agent_id: 'a', recipient_role_name: '', content: 'x', message_type: 'agent_message', occurred_at: at, preface: HANDOVER } },
    ]) expect(parseServerMessage(JSON.stringify(frame))).toEqual(frame);
  });
});

describe('the shown preface on a reopened view and an earlier page', () => {
  it('each of the three rows keeps it from the stored history frames', () => {
    setActivePinia(createPinia());
    const conversation = reloadedConversation('run-1', [
      historyFrame.turnStarted('t1', 1), historyFrame.user({ turnId: 't1', messageId: 'm1', content: 'Carry on.', preface: HANDOVER, ts: 1 }),
      historyFrame.turnStarted('t2', 2), historyFrame.notice({ turnId: 't2', messageId: 'n1', senderId: 'system.failed_turn_continue', content: NOTICE_TEXT, preface: HANDOVER, ts: 2 }),
      historyFrame.turnStarted('t3', 3), historyFrame.interAgent({ turnId: 't3', messageId: 'a1', senderAgentId: 'agent-9', content: 'Please review.', preface: HANDOVER, ts: 3 }),
      historyFrame.turnStarted('t4', 4), historyFrame.user({ turnId: 't4', messageId: 'm4', content: 'Plain.', ts: 4 }),
    ]);
    const users = conversation.messages.filter((message) => message.type === 'user') as any[];
    expect(users.map((message) => [message.messageId, message.preface ?? null])).toEqual([['m1', HANDOVER], ['m4', null]]);
    const rows = conversation.messages.flatMap((message) => message.type === 'ai' ? message.segments : []) as any[];
    expect(rows.find((segment) => segment.type === 'system_task_notification')).toMatchObject({ messageId: 'n1', preface: HANDOVER });
    expect(rows.find((segment) => segment.type === 'inter_agent_message')).toMatchObject({ messageId: 'a1', preface: HANDOVER });
  });
});

describe('Show the full message', () => {
  it('assembles the preface, a blank line, then the row\'s own text; no preface, nothing to show', () => {
    expect(fullMessageOf(HANDOVER, NOTICE_TEXT)).toBe(`${HANDOVER}\n\n${NOTICE_TEXT}`);
    expect(fullMessageOf(undefined, NOTICE_TEXT)).toBe('');
    expect(fullMessageOf('  ', NOTICE_TEXT)).toBe('');
  });

  it('is collapsed with its label until opened, and shows the assembled text', async () => {
    const wrapper = mount(FullMessageToggle, { props: { preface: HANDOVER, text: NOTICE_TEXT } });
    const details = wrapper.get('[data-testid="full-message"]');
    expect(details.attributes('open')).toBeUndefined();
    expect(wrapper.get('[data-testid="full-message-toggle"]').text()).toBe('Show the full message');
    expect(wrapper.get('[data-testid="full-message-text"]').text()).toBe(`${HANDOVER}\n\n${NOTICE_TEXT}`);
  });

  it('is not rendered for a row with no preface', () => {
    expect(mount(FullMessageToggle, { props: { text: NOTICE_TEXT } }).find('[data-testid="full-message"]').exists()).toBe(false);
  });
});
