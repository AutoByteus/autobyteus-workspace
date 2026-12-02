import { describe, expect, it } from 'vitest';
import { handleAgentInputState } from '~/services/agentStreaming/handlers/agentInputStateHandler';
import { hydrateContextAttachment } from '~/utils/contextFiles/contextAttachmentModel';
import type { Conversation, UserMessage } from '~/types/conversation';

// A stored input's row as the view holds it after its history frames are folded (autobyteus-688 C-1).
const storedRow = (input: { messageId: string; dedupeKey?: string; files?: Array<{ locator: string; type: string; displayName: string | null }> }): UserMessage => ({
  type: 'user', text: 'identical', timestamp: new Date(123000), messageId: input.messageId,
  ...(input.dedupeKey ? { dedupeKey: input.dedupeKey } : {}),
  contextFilePaths: (input.files ?? []).map((file) => hydrateContextAttachment(file)),
});
const build = (rows: UserMessage[]): Conversation => ({
  id: 'recipient', messages: rows, createdAt: '', updatedAt: '', agentDefinitionId: 'definition', agentName: 'recipient',
});

describe('named pending overlay, not accepted-echo attachment replacement', () => {
  it('preserves history media, timestamp, provenance and richer names, and remains local to the recipient', () => {
    const conversation = build([storedRow({ messageId: 'A', dedupeKey: 'old', files: [
      { locator: '/image.png', type: 'image', displayName: null },
      { locator: '/a/report.txt', type: 'text', displayName: 'Rich original name' },
      { locator: '/fill.txt', type: 'text', displayName: null },
    ] })]);
    const message = conversation.messages[0] as UserMessage;
    message.mentionNames = ['peer'];
    const context = { state: {}, conversation } as any;
    const other = { state: {}, conversation: build([storedRow({ messageId: 'A' })]) } as any;
    const payload = { run_instance_id: 'native', revision: 1, recoverableBlock: null, entries: [{
      sequence: 1, message_id: ' A ', dedupe_key: 'new', turn_id: 'turn', state: 'held' as const,
      content: 'original pending text', sender_type: 'user' as const, accepted_at: '2026-11-23T16:55:09.000Z', file_attachments: [
        { uri: '/a/report.txt', file_type: 'text', file_name: null },
        { uri: '/b/report.txt', file_type: 'text', file_name: 'Rich original name' },
        { uri: '/fill.txt', file_type: 'text', file_name: 'Explicit filled name' },
        { uri: '/a/report.txt', file_type: 'pdf', file_name: 'PDF view' },
      ],
    }] };
    handleAgentInputState(payload, context);
    expect(context.conversation.messages).toHaveLength(1);
    expect(context.conversation.messages[0]).toMatchObject({ messageId: 'A', dedupeKey: 'new', mentionNames: ['peer'],
      text: 'original pending text', timestamp: new Date(123000), pendingInput: { state: 'held' } });
    expect(context.conversation.messages[0].contextFilePaths).toHaveLength(5);
    expect(context.conversation.messages[0].contextFilePaths).toContainEqual(hydrateContextAttachment({ locator: '/a/report.txt', type: 'text', displayName: 'Rich original name' }));
    expect(context.conversation.messages[0].contextFilePaths).toContainEqual(hydrateContextAttachment({ locator: '/fill.txt', type: 'text', displayName: 'Explicit filled name' }));
    handleAgentInputState({ ...payload, revision: 2, entries: [{ ...payload.entries[0], dedupe_key: null, file_attachments: [] }] }, context);
    expect(context.conversation.messages[0].dedupeKey).toBe('new');
    expect(context.conversation.messages[0].contextFilePaths).toHaveLength(5);
    expect(other.conversation.messages[0]).not.toHaveProperty('pendingInput');
    handleAgentInputState({ ...payload, revision: 3, entries: [{ ...payload.entries[0], message_id: 'B' }] }, context);
    expect(context.conversation.messages).toHaveLength(2);
    for (const sender_type of ['agent', 'system'] as const) {
      handleAgentInputState({ ...payload, revision: sender_type === 'agent' ? 4 : 5, entries: [{ ...payload.entries[0], sender_type }] }, context);
      expect(context.conversation.messages).toHaveLength(2);
      expect(context.conversation.messages.every((m: UserMessage) => !m.pendingInput)).toBe(true);
    }
  });
});
