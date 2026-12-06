import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { handleSegmentStart } from '../segmentHandler';
import { handleToolExecutionStarted } from '../toolLifecycleHandler';
import { handleSystemTaskNotification } from '../systemTaskNotificationHandler';
import { handleCompactionStatus, handleError } from '../agentStatusHandler';
import type { AgentContext } from '~/types/agent/AgentContext';
import { foldHistory, historyFrame, type HistoryFrame } from '~/test-support/historyFrames';

/**
 * autobyteus-681 S-1 (REQ-003, AC-002): one response is one block across a load. A loaded block is complete and holds
 * its latest turn (its frames' turn id, autobyteus-688 C-1); live output of that turn continues it. Another turn after
 * a notice, or an event without a turn id after a finished block, starts a new block, as before. A block a compaction
 * ended is not continued (autobyteus-60).
 */
const at = (seconds: number) => new Date(Date.UTC(2026, 11, 1, 9, 0, seconds)).toISOString();
const loaded = (frames: HistoryFrame[]): AgentContext => foldHistory('run-1', frames);
const STORED: HistoryFrame[] = [
  historyFrame.turnStarted('turn-T', 1),
  historyFrame.user({ turnId: 'turn-T', messageId: 'u-1', content: 'Build it.', ts: 1 }),
  ...historyFrame.segment({ turnId: 'turn-T', id: 's-1', content: 'Starting.', ts: 2 }),
  ...historyFrame.tool({ turnId: 'turn-T', invocationId: 'call-1', toolName: 'run_bash', arguments: { command: 'ls' }, ts: 3 }),
  historyFrame.turnCompleted('turn-T', 3),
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

  it('a loaded block that a compaction ended is not continued: its turn\'s output opens one new block (autobyteus-60)', () => {
    handleCompactionStatus({ occurred_at: at(10), kind: 'provider_compaction_boundary', provider: 'claude', status: 'compacting',
      source_surface: 'claude.status_compacting', boundary_key: 'b-1', provider_event_id: 'op-1', turn_id: 'turn-T' }, context);
    handleToolExecutionStarted({ occurred_at: at(11), invocation_id: 'call-2', tool_name: 'run_bash', turn_id: 'turn-T', arguments: { command: 'pwd' } }, context);
    segmentStart('call-3', 'turn-T', 12);
    expect(blocks(context).map((block) => block.segments.map((segment: any) => segment.invocationId).filter(Boolean)))
      .toEqual([['call-1'], ['call-2', 'call-3']]);
    expect(blocks(context)[1].turnId).toBe('turn-T');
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

  it('a loaded block keeps the turn of its last agent output, as live: a notice opens its own, and its turn\'s output joins it', () => {
    const conversation = loaded([
      ...STORED,
      historyFrame.turnStarted('turn-U', 4),
      historyFrame.notice({ turnId: 'turn-U', senderId: 'system.background_task_notifier', content: 'Done.', messageId: 'n-1', ts: 4 }),
      ...historyFrame.segment({ turnId: 'turn-U', id: 's-2', type: 'reasoning', content: 'Next.', ts: 5 }),
      historyFrame.turnCompleted('turn-U', 5),
      historyFrame.turnStarted('turn-V', 6),
      historyFrame.user({ turnId: 'turn-V', messageId: 'u-2', content: 'Thanks.', ts: 6 }),
      ...historyFrame.segment({ turnId: 'turn-V', id: 's-3', content: 'Welcome.', ts: 7 }),
    ]).conversation;
    const loadedBlocks = conversation.messages.filter((message) => message.type === 'ai') as any[];
    expect(loadedBlocks.map((block) => block.turnId ?? null)).toEqual(['turn-T', 'turn-U', 'turn-V']);
  });
});
