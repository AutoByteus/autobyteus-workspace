// Architecture review round 6 (AR-009): what a send that fails shows while the agent's command runs. Uses the app's own fold.
// Run: copy to autobyteus-web/services/runSubmission/__tests__/, then `NUXT_TEST=true npx vitest run <that file>`; delete the copy.
import { beforeEach, describe, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { foldAgentFrame } from '~/services/agentStreaming/agentStreamMessageProjector';
import { beginLocalUserSubmission, failLocalSubmission } from '../localUserSubmission';

const t = '2026-12-25T10:00:00.000Z';
const fold = (c: AgentContext, type: string, payload: object) => foldAgentFrame({ type, payload: { occurred_at: t, ...payload } } as any, c);
const running = () => {
  const c = new AgentContext({} as any, new AgentRunState('run-1', { id: 'run-1', messages: [], createdAt: t, updatedAt: t } as any));
  c.state.currentStatus = AgentStatus.Running;
  fold(c, 'TOOL_EXECUTION_STARTED', { turn_id: 'T', invocation_id: 'c1', tool_name: 'run_bash', arguments: { command: 'sleep 150' } });
  return c;
};
const show = (label: string, c: AgentContext) => console.log(`REV ${label} | status ${c.state.currentStatus} | tray [${c.state.pendingMessages.map(m => m.text)}] | ` +
  c.conversation.messages.map((m: any) => m.type === 'user' ? `user:${m.text}` : `ai(${m.isComplete ? 'done' : 'open'}): ${m.segments.map((s: any) =>
    s.type === 'error' ? `error "${s.message}"` : s.type === 'text' ? `text "${s.content}"` : `command ${s.status}${s.error ? ` "${s.error}"` : ''}`).join(', ')}`).join(' / '));
const finish = (c: AgentContext) => {
  fold(c, 'TOOL_EXECUTION_SUCCEEDED', { turn_id: 'T', invocation_id: 'c1', tool_name: 'run_bash', arguments: {}, result: 'ALL DONE' });
  fold(c, 'SEGMENT_CONTENT', { id: 's2', turn_id: 'T', segment_type: 'text', delta: 'finished' });
  fold(c, 'TURN_COMPLETED', { turn_id: 'T' });
};
const send = (c: AgentContext) => beginLocalUserSubmission(c, { text: 'hi', attachments: [], navigationTarget: null, identity: { messageId: 'm1', dedupeKey: 'd1' } });
const text = 'Input was refused.';

describe('a send that fails while the command runs', () => {
  beforeEach(() => { setActivePinia(createPinia()); });
  it('refused by the node (standalone, peer)', () => {
    const c = running(); send(c);
    fold(c, 'AGENT_COMMAND_ACK', { command_type: 'SEND_MESSAGE', run_id: 'run-1', message_id: 'm1', dedupe_key: 'd1', state: 'rejected', accepted: false, duplicate: false, code: 'TASK_AGENT_RESOURCES_UNAVAILABLE', message: text });
    show('refused, at once', c); finish(c); show('refused, command and turn ended', c);
  });
  it('the same refusal shown as the existing diagnostic error', () => {
    const c = running(); send(c);
    fold(c, 'ERROR', { code: 'X', message: text, error_effect: 'diagnostic', error_scope: null, turn_id: null });
    show('diagnostic, at once', c); finish(c); show('diagnostic, command and turn ended', c);
  });
  it('failed before it left (failLocalSubmission: standalone attachment, Team, Org)', () => {
    const c = running(); failLocalSubmission(send(c), new Error('attachment could not be stored'));
    show('failed locally, at once', c); finish(c); show('failed locally, command and turn ended', c);
  });
});
