// Code review round 4 (CRR-004). Copy to autobyteus-web/services/agentStreaming/__tests__/ and run it there:
// NUXT_TEST=true pnpm exec vitest run services/agentStreaming/__tests__/review-refused-mid-text.spec.ts
import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { foldAgentFrame } from '../agentStreamMessageProjector';
import { applyInputStateToTray } from '../pendingTray';

describe('review probe: a refusal while the answer is being written', () => {
  beforeEach(() => setActivePinia(createPinia()));
  it('keeps the open text whole, and a late input state does not show the refused message again', () => {
    const conversation: any = { id: 'r', messages: [], createdAt: 'x', updatedAt: 'x', agentDefinitionId: 'd', agentName: 'A' };
    const context = new AgentContext({} as any, new AgentRunState('r', conversation));
    context.state.currentStatus = AgentStatus.Running;
    const fold = (type: string, payload: object) => foldAgentFrame({ type, payload: { occurred_at: '2026-12-25T10:00:00.000Z', ...payload } } as any, context);
    const seg = { id: 's1', turn_id: 't1', segment_type: 'text' };
    const entry = () => ({ type: 'user', messageId: 'm', dedupeKey: 'd', text: 'hi', contextFilePaths: [], timestamp: null, pendingInput: { runInstanceId: 'i', state: 'queued' } }) as any;
    fold('SEGMENT_START', seg);
    fold('SEGMENT_CONTENT', { ...seg, delta: 'Hello ' });
    context.state.pendingMessages.push(entry());
    fold('AGENT_COMMAND_ACK', { command_type: 'SEND_MESSAGE', message_id: 'm', dedupe_key: 'd', accepted: false, code: 'X', message: 'no' });
    fold('SEGMENT_CONTENT', { ...seg, delta: 'world' });
    fold('SEGMENT_END', { ...seg });
    fold('TURN_COMPLETED', { turn_id: 't1' });
    applyInputStateToTray(context.state, [entry()]);
    expect(context.conversation.messages.map((m: any) => m.type)).toEqual(['ai', 'user', 'ai']);
    expect((context.conversation.messages[0] as any).segments[0].content).toBe('Hello world');
    expect(context.state.pendingMessages).toEqual([]);
  });
});
