import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { handleSegmentStart } from '../segmentHandler';
import { handleToolExecutionStarted } from '../toolLifecycleHandler';
import { handleSystemTaskNotification } from '../systemTaskNotificationHandler';
import { handleError } from '../agentStatusHandler';
import { buildConversationFromProjection, type RunProjectionConversationEntry } from '~/services/runHydration/runProjectionConversation';
import type { AgentContext } from '~/types/agent/AgentContext';

/**
 * autobyteus-681 S-1 (REQ-003, AC-002): one response is one block across a load. A loaded block is complete and holds
 * its latest turn (the projection's `turnId`); live output of that turn continues it. Another turn after a notice, or
 * an event without a turn id after a finished block, starts a new block, as before.
 */
const at = (seconds: number) => new Date(Date.UTC(2026, 11, 1, 9, 0, seconds)).toISOString();
const loaded = (entries: RunProjectionConversationEntry[]): AgentContext => ({
  state: { runId: 'run-1' },
  conversation: buildConversationFromProjection('run-1', entries, { agentDefinitionId: 'agent-1', agentName: 'Agent', llmModelIdentifier: 'm' }),
}) as any;
const STORED: RunProjectionConversationEntry[] = [
  { kind: 'message', role: 'user', content: 'Build it.', ts: 1 },
  { kind: 'message', role: 'assistant', content: 'Starting.', turnId: 'turn-T', ts: 2 },
  { kind: 'tool_call', role: null, invocationId: 'call-1', toolName: 'run_bash', toolArgs: { command: 'ls' }, toolStatus: 'success', turnId: 'turn-T', ts: 3 },
];
const blocks = (context: AgentContext) => context.conversation.messages.filter((message) => message.type === 'ai') as any[];
const segmentStart = (id: string, turnId: string | undefined, seconds: number) => handleSegmentStart({ occurred_at: at(seconds), id, turn_id: turnId as string,
  segment_type: 'tool_call', metadata: { tool_name: 'run_bash', arguments: { command: id } } }, context);
let context: AgentContext;

beforeEach(() => { setActivePinia(createPinia()); context = loaded(STORED); });

describe('a response stays one block across a load (autobyteus-681)', () => {
  it('a loaded block holds the turn of its latest output', () => {
    expect(blocks(context)).toHaveLength(1);
    expect(blocks(context)[0]).toMatchObject({ isComplete: true, turnId: 'turn-T' });
  });

  it('live output of the same turn continues the loaded block (a segment and a tool call)', () => {
    segmentStart('call-2', 'turn-T', 10);
    handleToolExecutionStarted({ occurred_at: at(11), invocation_id: 'call-3', tool_name: 'run_bash', turn_id: 'turn-T', arguments: { command: 'pwd' } }, context);
    expect(blocks(context)).toHaveLength(1);
    expect(blocks(context)[0].segments.map((segment: any) => segment.invocationId).filter(Boolean)).toEqual(['call-1', 'call-2', 'call-3']);
  });

  it('another turn starts a new block; a notice opens its own, and its turn\'s output joins it, as live', () => {
    handleSystemTaskNotification({ sender_id: 'system.background_task_notifier', content: 'Background tasks finished.', message_id: 'n-1', occurred_at: at(20) } as any, context);
    segmentStart('call-u', 'turn-U', 21);
    expect(blocks(context)).toHaveLength(2);
    // A run_bash call draws the terminal card, whichever segment opened it (autobyteus-688 DEC-011).
    expect(blocks(context)[1].segments.map((segment: any) => segment.type)).toEqual(['system_task_notification', 'terminal_command']);
    expect(blocks(context)[1].turnId).toBe('turn-U');
    const other = loaded(STORED);
    context = other;
    segmentStart('call-v', 'turn-V', 22);
    expect(blocks(context)).toHaveLength(2);
  });

  it('an event with no turn id after a finished block starts a new block, as before', () => {
    handleError({ code: 'E', message: 'The runtime stopped.', error_scope: 'runtime', error_effect: 'terminal', turn_id: null, occurred_at: at(30) } as any, context);
    expect(blocks(context)).toHaveLength(2);
  });

  it('a block keeps the turn of its last agent-output entry; a notice or a person\'s message carries none', () => {
    const conversation = buildConversationFromProjection('run-1', [
      ...STORED,
      { kind: 'system_task_notification', role: null, senderId: 'system.background_task_notifier', content: 'Done.', messageId: 'n-1', ts: 4 },
      { kind: 'reasoning', role: null, content: 'Next.', turnId: 'turn-U', ts: 5 },
      { kind: 'message', role: 'user', content: 'Thanks.', ts: 6 },
      { kind: 'message', role: 'assistant', content: 'Without a turn.', ts: 7 },
    ], { agentDefinitionId: 'agent-1', agentName: 'Agent', llmModelIdentifier: 'm' });
    const loadedBlocks = conversation.messages.filter((message) => message.type === 'ai') as any[];
    expect(loadedBlocks.map((block) => block.turnId ?? null)).toEqual(['turn-U', null]);
  });
});
