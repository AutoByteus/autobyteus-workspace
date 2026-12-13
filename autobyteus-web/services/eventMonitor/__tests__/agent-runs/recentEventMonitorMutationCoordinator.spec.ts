import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import type { AIMessage, Conversation } from '~/types/conversation';
import type { AIResponseTextSegment, ToolCallSegment } from '~/types/segments';
import { setStreamSegmentIdentity } from '~/services/agentStreaming/handlers/segmentIdentity';
import {
  commitRecentEventMonitorEffect,
  primeRecentEventMonitorBaseline,
} from '../../recentEventMonitorMutationCoordinator';

const createContext = (conversation: Conversation): AgentContext => new AgentContext(
  {} as any,
  new AgentRunState(conversation.id, conversation),
);

const conversationWith = (messages: Conversation['messages']): Conversation => ({
  id: 'run-1',
  messages,
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
});

const mutableText = (index: number, turnId = 'turn-1'): AIResponseTextSegment => {
  const segment: AIResponseTextSegment = { type: 'text', content: `segment-${index}` };
  setStreamSegmentIdentity(segment, turnId, `${turnId}-segment-${index}`, 'text');
  return segment;
};

/** A turn as the view holds it: its input's row, then the agent's message of `rows` segments. */
const turn = (turnId: string, rows: number): Conversation['messages'] => [
  { type: 'user', text: `input of ${turnId}`, timestamp: new Date(0), messageId: `${turnId}-input`, turnId },
  { type: 'ai', text: '', timestamp: new Date(0), isComplete: true, turnId,
    segments: Array.from({ length: rows }, (_, index) => mutableText(index, turnId)) },
];

const toolSegment = (): ToolCallSegment => ({
  type: 'tool_call', invocationId: 'tool-1', toolName: 'search', arguments: { query: 'weather' },
  status: 'success', approvalTarget: null, logs: [], result: null, error: null,
});

describe('recent Event Monitor mutation coordinator', () => {
  beforeEach(() => setActivePinia(createPinia()));

  // autobyteus-688 C-5: the view keeps its newest whole turns holding at least 100 rows.
  it('trims to the newest whole turns holding 100 rows, and revises once', () => {
    const older = turn('turn-a', 3);
    const newer = turn('turn-b', 100);
    const context = createContext(conversationWith([...older, ...newer]));
    primeRecentEventMonitorBaseline(context);

    context.conversation.messages.push(...turn('turn-c', 1));
    const result = commitRecentEventMonitorEffect(context, 'STRUCTURAL');

    expect(result).toMatchObject({ retentionChanged: true, presentationChanged: true });
    expect(context.state.eventMonitorPresentationRevision).toBe(1);
    expect(context.conversation.messages.map((message) => message.turnId)).toEqual(['turn-b', 'turn-b', 'turn-c', 'turn-c']);
  });

  it('never splits a turn: one turn above 100 rows stays whole', () => {
    const context = createContext(conversationWith(turn('turn-a', 150)));
    const result = commitRecentEventMonitorEffect(context, 'STRUCTURAL');

    expect(result.retentionChanged).toBe(false);
    expect((context.conversation.messages[1] as AIMessage).segments).toHaveLength(150);
  });

  it('does not trim while the view holds earlier pages (DEC-006)', () => {
    const context = createContext(conversationWith([...turn('turn-a', 3), ...turn('turn-b', 100)]));
    context.state.earlierPagesLoaded = true;
    const result = commitRecentEventMonitorEffect(context, 'STRUCTURAL');

    expect(result.retentionChanged).toBe(false);
    expect(context.conversation.messages).toHaveLength(4);
  });

  it('revises once for a retained visible content change', () => {
    const segment = mutableText(0);
    const context = createContext(conversationWith([{
      type: 'ai', text: '', timestamp: new Date(0), isComplete: false, segments: [segment],
    }]));
    primeRecentEventMonitorBaseline(context);

    segment.content = 'visible changed content';
    const result = commitRecentEventMonitorEffect(context, 'PRESENTATION');

    expect(result.presentationChanged).toBe(true);
    expect(context.state.eventMonitorPresentationRevision).toBe(1);
  });

  it('ignores result/log-only mutations and equal derived argument replacement', () => {
    const segment = toolSegment();
    const context = createContext(conversationWith([{
      type: 'ai', text: '', timestamp: new Date(0), isComplete: false, segments: [segment],
    }]));
    primeRecentEventMonitorBaseline(context);

    segment.logs.push('Activity-only log');
    segment.result = { output: 'Activity-only result' };
    segment.arguments = { query: 'weather' };
    const result = commitRecentEventMonitorEffect(context, 'PRESENTATION');

    expect(result.presentationChanged).toBe(false);
    expect(context.state.eventMonitorPresentationRevision).toBe(0);
  });

  it('revises for a true shared tool-card summary change', () => {
    const segment = toolSegment();
    const context = createContext(conversationWith([{
      type: 'ai', text: '', timestamp: new Date(0), isComplete: false, segments: [segment],
    }]));
    primeRecentEventMonitorBaseline(context);

    segment.arguments = { query: 'forecast' };
    const result = commitRecentEventMonitorEffect(context, 'PRESENTATION');

    expect(result.presentationChanged).toBe(true);
    expect(context.state.eventMonitorPresentationRevision).toBe(1);
  });
});
