import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import type { AgentInputStateDto } from '@autobyteus/agent-presentation-contracts';
import { handleAgentInputState } from '../agentInputStateHandler';
import { handleSegmentStart } from '../segmentHandler';
import { overlayPendingUserMessages } from '../userMessageProjection';
import { buildConversationFromProjection, type RunProjectionConversationEntry } from '~/services/runHydration/runProjectionConversation';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { Conversation, UserMessage } from '~/types/conversation';

/**
 * autobyteus-681 S-6 (DEC-005, AC-005): a running turn's input is not placed after its output. An input-state entry the
 * rows do not hold is appended as before, except a `forwarded` one whose node time is before every row's: it lies before
 * the shown window (a mid-turn load, or the live window's eviction), so the stored history keeps it.
 */
const at = (seconds: number) => new Date(Date.UTC(2026, 11, 1, 9, 0, seconds)).toISOString();
/** A stored window that starts mid-turn: only the turn's output, from 100 s. */
const MID_TURN: RunProjectionConversationEntry[] = [
  { kind: 'message', role: 'assistant', content: 'Batch 5 of 13.', turnId: 'turn-T', ts: Date.UTC(2026, 11, 1, 9, 1, 40) / 1000 },
  { kind: 'tool_call', role: null, invocationId: 'call-41', toolName: 'read_file', toolArgs: { path: '/notes/41' }, toolStatus: 'success', turnId: 'turn-T', ts: Date.UTC(2026, 11, 1, 9, 1, 41) / 1000 },
];
const contextOf = (conversation: Conversation): AgentContext => ({
  state: { runId: 'run-1', currentStatus: AgentStatus.Running, recoverableBlock: null, inputProjection: null, conversation, markEventMonitorPresentationChanged() {} },
  get conversation() { return this.state.conversation; },
}) as any;
const loaded = (entries: RunProjectionConversationEntry[]) =>
  contextOf(buildConversationFromProjection('run-1', entries, { agentDefinitionId: 'agent-1', agentName: 'Agent', llmModelIdentifier: 'm' }));
type EntryState = AgentInputStateDto['entries'][number]['state'];
const entry = (id: string, state: EntryState, acceptedAt: string): AgentInputStateDto['entries'][number] => ({
  sequence: 1, message_id: id, dedupe_key: `input:${id}`, turn_id: state === 'queued' ? null : 'turn-T', content: `input ${id}`,
  state, sender_type: 'user', accepted_at: acceptedAt, file_attachments: [],
});
const inputState = (revision: number, entries: AgentInputStateDto['entries']): AgentInputStateDto =>
  ({ run_instance_id: 'live-1', revision, entries, recoverableBlock: null });
const users = (context: AgentContext) => context.conversation.messages.filter((m) => m.type === 'user') as UserMessage[];
const kinds = (context: AgentContext) => context.conversation.messages.map((m) => m.type);
let context: AgentContext;

beforeEach(() => { setActivePinia(createPinia()); context = loaded(MID_TURN); });

describe('a running turn\'s input is not placed after its output (autobyteus-681 S-6)', () => {
  it('DI-001: a forwarded input older than the mid-turn window adds no row, and the turn\'s next output joins its block', () => {
    handleAgentInputState(inputState(1, [entry('A', 'forwarded', at(10))]), context);
    expect(kinds(context)).toEqual(['ai']);
    handleSegmentStart({ occurred_at: at(120), id: 'call-131', turn_id: 'turn-T', segment_type: 'tool_call',
      metadata: { tool_name: 'read_file', arguments: { path: '/notes/131' } } }, context);
    expect(kinds(context)).toEqual(['ai']);
    expect((context.conversation.messages[0] as any).segments.filter((s: any) => s.invocationId).map((s: any) => s.invocationId)).toEqual(['call-41', 'call-131']);
  });

  it('a forwarded input newer than the window\'s first row is appended, as before', () => {
    handleAgentInputState(inputState(1, [entry('B', 'forwarded', at(150))]), context);
    expect(kinds(context)).toEqual(['ai', 'user']);
    expect(users(context)[0]).toMatchObject({ messageId: 'B', pendingInput: { state: 'forwarded' } });
  });

  it.each(['held', 'queued'] as const)('a %s input is appended even when older than the window', (state) => {
    handleAgentInputState(inputState(1, [entry('C', state, at(10))]), context);
    expect(kinds(context)).toEqual(['ai', 'user']);
    expect(users(context)[0]).toMatchObject({ messageId: 'C', pendingInput: { state } });
  });

  it('a forwarded input with no node time is appended, as before', () => {
    const source = { ...context.conversation, messages: [{ type: 'user', text: 'own send', timestamp: null, messageId: 'D', dedupeKey: 'input:D',
      contextFilePaths: [], pendingInput: { runInstanceId: 'live-1', state: 'forwarded' } }] } as Conversation;
    overlayPendingUserMessages(context.conversation, source);
    expect(kinds(context)).toEqual(['ai', 'user']);
  });

  it('a found input is updated in place, never moved or dropped', () => {
    context = loaded([{ kind: 'message', role: 'user', content: 'input A', messageId: 'A', dedupeKey: 'input:A', ts: Date.UTC(2026, 11, 1, 9, 0, 10) / 1000 } as any, ...MID_TURN]);
    handleAgentInputState(inputState(1, [entry('A', 'forwarded', at(10))]), context);
    expect(kinds(context)).toEqual(['user', 'ai']);
    expect(users(context)[0]).toMatchObject({ messageId: 'A', pendingInput: { state: 'forwarded' } });
  });

  it('the live window evicts the input; a repeated input state does not add it again after the output', () => {
    context = loaded([{ kind: 'message', role: 'user', content: 'input A', messageId: 'A', dedupeKey: 'input:A', ts: Date.UTC(2026, 11, 1, 9, 0, 10) / 1000 } as any, ...MID_TURN]);
    handleAgentInputState(inputState(1, [entry('A', 'forwarded', at(10))]), context);
    context.conversation.messages.shift();
    handleAgentInputState(inputState(2, [entry('A', 'forwarded', at(10))]), context);
    expect(kinds(context)).toEqual(['ai']);
  });

  it('an empty conversation has no window: a forwarded input is appended', () => {
    context = contextOf({ id: 'run-1', createdAt: '', updatedAt: '', messages: [] } as Conversation);
    handleAgentInputState(inputState(1, [entry('E', 'forwarded', at(10))]), context);
    expect(kinds(context)).toEqual(['user']);
  });
});
