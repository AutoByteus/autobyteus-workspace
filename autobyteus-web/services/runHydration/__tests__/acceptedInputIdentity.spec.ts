import { describe, expect, it } from 'vitest';
import { handleAgentInputState } from '~/services/agentStreaming/handlers/agentInputStateHandler';
import { showOwnSend } from '~/services/agentStreaming/pendingTray';
import { hydrateContextAttachment } from '~/utils/contextFiles/contextAttachmentModel';
import type { Conversation, UserMessage } from '~/types/conversation';

// A stored input's row as the view holds it after its history frames are folded (autobyteus-688 C-1).
const storedRow = (input: { messageId: string; dedupeKey?: string }): UserMessage => ({
  type: 'user', text: 'identical', timestamp: new Date(123000), messageId: input.messageId,
  ...(input.dedupeKey ? { dedupeKey: input.dedupeKey } : {}), contextFilePaths: [],
});
const build = (rows: UserMessage[]): Conversation => ({
  id: 'recipient', messages: rows, createdAt: '', updatedAt: '', agentDefinitionId: 'definition', agentName: 'recipient',
});
const contextOf = (rows: UserMessage[]) => {
  const state = { conversation: build(rows), pendingMessages: [] as UserMessage[], inputProjection: null, recoverableBlock: null };
  return { state, get conversation() { return state.conversation; } } as any;
};
const ACCEPTED = '2026-11-23T16:55:09.000Z';
const payload = { run_instance_id: 'native', revision: 1, recoverableBlock: null, entries: [{
  sequence: 1, message_id: ' A ', dedupe_key: 'new', turn_id: 'turn', state: 'held' as const,
  content: 'original pending text', sender_type: 'user' as const, accepted_at: ACCEPTED, file_attachments: [
    { uri: '/a/report.txt', file_type: 'text', file_name: null },
    { uri: '/b/report.txt', file_type: 'text', file_name: 'Rich original name' },
    { uri: '/fill.txt', file_type: 'text', file_name: 'Explicit filled name' },
    { uri: '/a/report.txt', file_type: 'pdf', file_name: 'PDF view' },
  ],
}] };

/**
 * autobyteus-688 C-3: an input's entry is the pending tray's, never a row's. An input the rows hold is in its turn: its
 * entry is not shown again. This page's own send merges into its entry by identity, keeping what only the page knew.
 */
describe('an input\'s entry and its identity', () => {
  it('an input whose row is shown is not in the tray, and its row is not touched', () => {
    const context = contextOf([storedRow({ messageId: 'A', dedupeKey: 'old' })]);
    handleAgentInputState(payload, context);
    expect(context.state.pendingMessages).toEqual([]);
    expect(context.conversation.messages).toEqual([storedRow({ messageId: 'A', dedupeKey: 'old' })]);
  });

  it('an own send merges into its entry: richer names, its mentions, the node\'s time; a later revision keeps them', () => {
    const context = contextOf([]);
    const own: UserMessage = { type: 'user', text: 'identical', timestamp: null, messageId: 'A', mentionNames: ['peer'], contextFilePaths: [
      hydrateContextAttachment({ locator: '/image.png', type: 'image', displayName: null }),
      hydrateContextAttachment({ locator: '/a/report.txt', type: 'text', displayName: 'Rich original name' }),
      hydrateContextAttachment({ locator: '/fill.txt', type: 'text', displayName: null }),
    ] };
    showOwnSend(context.state, own);
    handleAgentInputState(payload, context);
    expect(context.state.pendingMessages).toHaveLength(1);
    const [entry] = context.state.pendingMessages;
    expect(entry).toMatchObject({ messageId: 'A', dedupeKey: 'new', mentionNames: ['peer'], text: 'original pending text',
      timestamp: new Date(ACCEPTED), pendingInput: { state: 'held' } });
    expect(entry.contextFilePaths).toHaveLength(5);
    expect(entry.contextFilePaths).toContainEqual(hydrateContextAttachment({ locator: '/a/report.txt', type: 'text', displayName: 'Rich original name' }));
    expect(entry.contextFilePaths).toContainEqual(hydrateContextAttachment({ locator: '/fill.txt', type: 'text', displayName: 'Explicit filled name' }));
    handleAgentInputState({ ...payload, revision: 2, entries: [{ ...payload.entries[0], dedupe_key: null, file_attachments: [],
      accepted_at: '2026-11-23T17:00:00.000Z' }] }, context);
    expect(context.state.pendingMessages[0].dedupeKey).toBe('new');
    expect(context.state.pendingMessages[0].contextFilePaths).toHaveLength(5);
    expect(context.state.pendingMessages[0].timestamp).toEqual(new Date(ACCEPTED));
    expect(context.conversation.messages).toEqual([]);
  });

  it('the input state is the tray\'s: an entry it no longer holds leaves; an input no person wrote never enters', () => {
    const context = contextOf([]);
    handleAgentInputState(payload, context);
    handleAgentInputState({ ...payload, revision: 2, entries: [{ ...payload.entries[0], message_id: 'B' }] }, context);
    expect(context.state.pendingMessages.map((message: UserMessage) => message.messageId)).toEqual(['B']);
    for (const sender_type of ['agent', 'system'] as const) {
      handleAgentInputState({ ...payload, revision: sender_type === 'agent' ? 3 : 4, entries: [{ ...payload.entries[0], sender_type }] }, context);
      expect(context.state.pendingMessages).toEqual([]);
      expect(context.conversation.messages).toEqual([]);
    }
  });
});
