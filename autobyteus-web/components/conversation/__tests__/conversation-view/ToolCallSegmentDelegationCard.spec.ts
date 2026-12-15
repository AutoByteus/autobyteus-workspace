import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ToolCallSegment from '~/components/conversation/segments/ToolCallSegment.vue';
import type { ToolCallSegment as ToolCallSegmentType } from '~/types/segments';

const segment = (overrides: Partial<ToolCallSegmentType>): ToolCallSegmentType => ({
  type: 'tool_call', invocationId: 'call-1', toolName: 'delegate_task', arguments: { recipient_address: '/review_team', node: 'docker' },
  status: 'success', logs: [], result: null, error: null, ...overrides,
});
const PENDING = { delegated: false, pending_start_id: 'ps_1', node: 'docker', message: 'Waiting for the person to choose a runtime…' };
const mountSegment = (value: ToolCallSegmentType) => mount(ToolCallSegment, {
  props: { segment: value, conversationId: 'pm-run' },
  global: { stubs: { ToolCallIndicator: true, DelegationLaunchCard: { props: ['pendingStartId', 'node', 'agentRunId'], template: '<div data-testid="card-stub">{{ pendingStartId }} {{ node }} {{ agentRunId }}</div>' } } },
});

describe('ToolCallSegment: the delegation card under a held delegate_task (autobyteus-771 UC-007)', () => {
  it('a delegate_task held for the person\'s launch choice gets its card, for the delegating agent\'s run', () => {
    expect(mountSegment(segment({ result: PENDING })).get('[data-testid="card-stub"]').text()).toBe('ps_1 docker pm-run');
  });

  it('from an Agent Tools MCP result as well (the server gives the canonical tool name)', () => {
    expect(mountSegment(segment({ result: { structuredContent: PENDING } }))
      .find('[data-testid="card-stub"]').exists()).toBe(true);
  });

  it('no card for a started delegation, a refusal, another tool or a call still running', () => {
    expect(mountSegment(segment({ result: { delegated: true, target_kind: 'agent', target_agent_run_id: 'r1' } })).find('[data-testid="card-stub"]').exists()).toBe(false);
    expect(mountSegment(segment({ result: { delegated: false, message: 'Refused.' } })).find('[data-testid="card-stub"]').exists()).toBe(false);
    expect(mountSegment(segment({ toolName: 'send_message_to', result: PENDING })).find('[data-testid="card-stub"]').exists()).toBe(false);
    expect(mountSegment(segment({ status: 'executing', result: PENDING })).find('[data-testid="card-stub"]').exists()).toBe(false);
  });
});
