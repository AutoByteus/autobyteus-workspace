import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import type { AvailableAgentRuntimesReport } from '~/types/availableAgentRuntimes';

vi.mock('~/stores/runtimeAvailabilityStore', () => ({ useRuntimeAvailabilityStore: () => ({
  availabilities: [], fetchRuntimeAvailabilities: async () => {}, fetchRuntimeAvailability: async () => {},
  isRuntimeEnabled: () => true, isRuntimePending: () => false,
}) }));
vi.mock('~/stores/llmProviderConfig', () => ({ useLLMProviderConfigStore: () => ({
  fetchProvidersWithModels: async () => {}, ensureMissingDynamicProviders: async () => {},
  catalogSnapshot: (runtimeKind: string) => ({ runtimeKind, state: 'ready' }),
  providersWithModelsForSelection: () => [],
}) }));
const runtimes = vi.hoisted(() => vi.fn());
vi.mock('~/composables/chat/useChatModelCatalog', async original => ({
  ...await original<typeof import('~/composables/chat/useChatModelCatalog')>(),
  useChatModelCatalog: () => ({ ensureCatalog: vi.fn(), schemaFor: (_: string, id: string) => id !== 'sonnet' ? null : {
    reasoning_effort: { type: 'string', enum: ['low', 'high'], default: 'low' },
    service_tier: { type: 'string', enum: ['fast'], title: 'Fast mode' },
  }, modelLabel: (_: string, id: string) => id }),
}));
vi.mock('~/services/runContinuation/nodeRuntimeReading', () => ({ readNodeRuntimes: runtimes }));

import TurnFailureSwitchPicker from '../../TurnFailureSwitchPicker.vue';

const FAILED = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5' };
const REPORT: AvailableAgentRuntimesReport = {
  checkedAt: 'x',
  agentRuntimes: [
    { runtime: 'codex_app_server', name: 'Codex App Server', limits: 'not reported', models: [{ id: 'gpt-5.5', name: 'GPT 5.5' }, { id: 'gpt-5.4', name: 'GPT 5.4' }] },
    { runtime: 'claude_agent_sdk', name: 'Claude Agent SDK', limits: 'not reported', models: [{ id: 'sonnet', name: 'Sonnet' }] },
  ],
};
const mountPicker = (submitting = false) => mount(TurnFailureSwitchPicker, {
  props: { reading: initial, failed: FAILED, submitting },
  attachTo: document.body,
});
/** The node's answer: the history pick by default, ready at once. */
const reading = (launch: { runtimeKind: string; llmModelIdentifier: string; llmConfig?: Record<string, unknown> | null } | null,
  extra: Partial<{ status: 'asking' | 'ready'; proposedBy: string; reason: string | null; revision: number }> = {}) => ({
  revision: 1, status: 'ready' as const, proposal: launch ? { llmConfig: null, ...launch } : null, proposedBy: launch ? 'agent_history' : null,
  reason: null, routerFailure: null, askMsLeft: extra.status === 'asking' ? 500 : null, ...extra,
});

let initial: ReturnType<typeof reading>;
beforeEach(() => {
  runtimes.mockReset();
  runtimes.mockResolvedValue(REPORT);
  initial = reading({ runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet' });
});
afterEach(() => { vi.useRealTimers(); });

describe('TurnFailureSwitchPicker (autobyteus-83 REQ-009, REQ-010, UI spec UXJ-003/004)', () => {
  it('reads the node\'s runtimes fresh and the switch proposal for the root, run and turn; says so while it looks', async () => {
    const wrapper = mountPicker();
    expect(wrapper.get('[data-testid="turn-failure-picker-loading"]').text()).toBe('Looking for models that can run now…');
    await flushPromises();
    expect(runtimes).toHaveBeenCalledExactlyOnceWith({ force: true });
    expect(wrapper.find('[data-testid="turn-failure-picker-loading"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('shows the Model row with the suggestion preselected and the "Suggested" pill; Switch and continue is ready', async () => {
    const wrapper = mountPicker();
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-model-row"]').text()).toContain('Model');
    // Claude Agent SDK models are named by their identifier (the product's label policy).
    expect(wrapper.get('[data-test="chat-model-trigger"]').text()).toContain('sonnet');
    expect(wrapper.get('[data-testid="turn-failure-suggested-chip"]').text()).toBe('Suggested');
    expect(wrapper.find('[data-test="run-setting-thinking"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="run-setting-workspace"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="run-setting-approval"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="turn-failure-picker-submit"]').attributes('disabled')).toBeUndefined();
    wrapper.unmount();
  });

  it('applies the selected model settings', async () => {
    const wrapper = mountPicker();
    await flushPromises();
    await wrapper.get('[data-test="chat-thinking-trigger"]').trigger('click');
    await flushPromises();
    await wrapper.get('[data-test$="-high"]').trigger('click');
    await wrapper.get('[data-test="chat-model-option-service_tier"]').trigger('click');
    await wrapper.get('[data-testid="turn-failure-picker-submit"]').trigger('click');
    expect(wrapper.emitted('submit')).toEqual([[{
      runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet',
      llmConfig: { reasoning_effort: 'high', service_tier: 'fast' },
    }]]);
    wrapper.unmount();
  });

  it('Switch and continue sends the preselected model once; Cancel closes without sending', async () => {
    const wrapper = mountPicker();
    await flushPromises();
    await wrapper.get('[data-testid="turn-failure-picker-submit"]').trigger('click');
    expect(wrapper.emitted('submit')).toEqual([[{ llmConfig: null, runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet' }]]);
    await wrapper.get('[data-testid="turn-failure-picker-cancel"]').trigger('click');
    expect(wrapper.emitted('cancel')).toHaveLength(1);
    wrapper.unmount();
  });

  it('with no suggestion the trigger asks to choose a model and Switch and continue stays disabled until a pick', async () => {
    initial = reading(null);
    const wrapper = mountPicker();
    await flushPromises();
    expect(wrapper.get('[data-test="chat-model-trigger"]').text()).toMatch(/^Choose/);
    expect(wrapper.find('[data-testid="turn-failure-suggested-chip"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="turn-failure-picker-submit"]').attributes('disabled')).toBeDefined();
    wrapper.unmount();
  });

  it('uses the phone rows on the mobile route and submits settings for an allowed model only', async () => {
    const path = location.pathname;
    history.replaceState(null, '', '/mobile');
    const wrapper = mountPicker();
    try {
      await flushPromises();
      expect(wrapper.find('[data-testid="mobile-run-runtime-model"]').exists()).toBe(true);
      expect(wrapper.find('[data-test="run-settings-card"]').exists()).toBe(false);
      expect(wrapper.text()).toContain('Suggested');
      const rows = wrapper.getComponent({ name: 'MobileRuntimeModelRows' });
      rows.vm.$emit('update:llmConfig', { reasoning_effort: 'high' });
      await wrapper.get('[data-testid="turn-failure-picker-submit"]').trigger('click');
      expect(wrapper.emitted('submit')).toEqual([[{
        runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet', llmConfig: { reasoning_effort: 'high' },
      }]]);
      rows.vm.$emit('update:runtimeKind', FAILED.runtimeKind);
      rows.vm.$emit('update:llmModelIdentifier', FAILED.llmModelIdentifier);
      await flushPromises();
      expect(wrapper.get('[data-testid="turn-failure-picker-submit"]').attributes('disabled')).toBeDefined();
    } finally {
      wrapper.unmount();
      history.replaceState(null, '', path);
    }
  });

  it('a suggestion that is not among the models that can run now is not preselected (never the failed or a blocked model)', async () => {
    initial = reading(FAILED);
    const wrapper = mountPicker();
    await flushPromises();
    expect(wrapper.get('[data-test="chat-model-trigger"]').text()).toMatch(/^Choose/);
    expect(wrapper.get('[data-testid="turn-failure-picker-submit"]').attributes('disabled')).toBeDefined();
    wrapper.unmount();
  });

  it('a pick from the menu is what Switch and continue sends; the pill shows only on the suggested model', async () => {
    const wrapper = mountPicker();
    await flushPromises();
    await wrapper.get('[data-test="chat-model-option-service_tier"]').trigger('click');
    await wrapper.get('[data-test="chat-model-trigger"]').trigger('click');
    await flushPromises();
    await wrapper.get('[data-test="chat-runtime-codex_app_server"]').trigger('click');
    await flushPromises();
    const rows = wrapper.findAll('[role="menuitemradio"]');
    expect(rows).toHaveLength(1);
    await rows[0]!.trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="turn-failure-suggested-chip"]').exists()).toBe(false);
    await wrapper.get('[data-testid="turn-failure-picker-submit"]').trigger('click');
    expect(wrapper.emitted('submit')).toEqual([[{ llmConfig: null, runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.4' }]]);
    wrapper.unmount();
  });

  it('nothing can run now: the empty text in place of the Model row, only Cancel remains', async () => {
    runtimes.mockResolvedValue({ checkedAt: 'x', agentRuntimes: [{ ...REPORT.agentRuntimes[0]!, models: [{ id: 'gpt-5.5', name: 'GPT 5.5' }] }] });
    initial = reading(null);
    const wrapper = mountPicker();
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-picker-empty"]').text()).toBe('No other model can run now; continue after the reset.');
    expect(wrapper.find('[data-testid="turn-failure-model-row"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="turn-failure-picker-submit"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="turn-failure-picker-cancel"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('a node that cannot answer is the empty state too (nothing is offered that is not known to run)', async () => {
    runtimes.mockResolvedValue(null);
    const wrapper = mountPicker();
    await flushPromises();
    expect(wrapper.find('[data-testid="turn-failure-picker-empty"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('while the switch is sent: "Switching…", busy, and neither button can be used', async () => {
    const wrapper = mountPicker(true);
    await flushPromises();
    const submit = wrapper.get('[data-testid="turn-failure-picker-submit"]');
    expect(submit.text()).toBe('Switching…');
    expect(submit.attributes('aria-busy')).toBe('true');
    expect(submit.attributes('disabled')).toBeDefined();
    expect(wrapper.get('[data-testid="turn-failure-picker-cancel"]').attributes('disabled')).toBeDefined();
    wrapper.unmount();
  });

  it('is a group named "Switch model and continue"', async () => {
    const wrapper = mountPicker();
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-picker"]').attributes('role')).toBe('group');
    expect(wrapper.get('[data-testid="turn-failure-picker"]').attributes('aria-label')).toBe('Switch model and continue');
    wrapper.unmount();
  });

  // autobyteus-771 DS-B: the Model Router's proposal (contract § 5).
  describe('the switch proposal', () => {
    const ROUTER = { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet', llmConfig: { reasoning_effort: 'high' } };
    const HISTORY = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.4' };

    it.each([false, true])('follows changes until a person picks (edited: %s)', async edited => {
      initial = reading(HISTORY, { status: 'asking' });
      const wrapper = mountPicker();
      await flushPromises();
      if (edited) {
        wrapper.getComponent({ name: 'RunSettingsCard' }).vm.$emit('change', { field: 'model', choice: { ...ROUTER, llmConfig: null } });
      }
      await wrapper.setProps({ reading: reading(ROUTER, { revision: 2, proposedBy: 'model_router' }) });
      await wrapper.get('[data-testid="turn-failure-picker-submit"]').trigger('click');
      expect(wrapper.emitted('submit')).toEqual([[{ ...ROUTER, llmConfig: edited ? null : ROUTER.llmConfig }]]);
      wrapper.unmount();
    });
  });
});
