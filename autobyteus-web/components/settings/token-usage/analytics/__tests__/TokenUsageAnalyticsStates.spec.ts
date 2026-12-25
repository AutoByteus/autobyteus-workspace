import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick, reactive } from 'vue';
import TokenUsageAnalyticsControls from '../TokenUsageAnalyticsControls.vue';
import TokenUsageAnalyticsView from '../TokenUsageAnalyticsView.vue';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { analyticsResult } from './tokenUsageAnalyticsTestFixtures';

const { storeSlot } = vi.hoisted(() => ({ storeSlot: { store: null as any } }));
vi.mock('~/stores/tokenUsageAnalytics', () => ({ useTokenUsageAnalyticsStore: () => storeSlot.store }));

const createStore = (overrides: Record<string, unknown> = {}) => {
  const store: any = reactive({
    selection: {
      rangePreset: 'THIS_MONTH', startDate: '2026-08-01', endDate: '2026-08-22',
      runtimeKind: null, providerKey: null, modelKey: null,
    },
    result: null,
    loading: false,
    error: null,
    filterOptions: {
      runtimeKinds: ['codex_app_server'],
      providers: [{ key: 'provider-key', displayName: 'OpenAI' }],
      models: [{ key: 'model-key', displayName: 'gpt-5.6-sol' }],
    },
    fetch: vi.fn(async () => undefined),
    setPreset: vi.fn((preset: string) => { store.selection.rangePreset = preset; }),
    clearFilters: vi.fn(() => {
      store.selection.runtimeKind = null;
      store.selection.providerKey = null;
      store.selection.modelKey = null;
    }),
    ...overrides,
  });
  return store;
};

const viewStubs = {
  TokenUsageAnalyticsControls: { template: '<section data-test="controls">controls</section>' },
  TokenUsageTrendChart: { template: '<section data-test="trend">trend</section>' },
  TokenUsageBreakdown: { template: '<section data-test="breakdown">breakdown</section>' },
};

describe('TokenUsageAnalytics controls and coherent states', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await localizationRuntime.setPreference('en');
    storeSlot.store = createStore();
  });

  it('names its controls and validates Custom inline', async () => {
    const wrapper = mount(TokenUsageAnalyticsControls);

    expect(wrapper.get('section').attributes('aria-label')).toBe('Analytics controls');
    expect(wrapper.text()).toContain('UTC range');
    await wrapper.findAll('button')[0]!.trigger('click');
    const custom = wrapper.findAll('button').find((button) => button.text() === 'Custom')!;
    await custom.trigger('click');
    expect(storeSlot.store.setPreset).toHaveBeenCalledWith('CUSTOM');
    storeSlot.store.selection.startDate = '2026-08-23';
    storeSlot.store.selection.endDate = '2026-08-22';
    await nextTick();

    expect(wrapper.get('[role="alert"]').text()).toBe('Choose a start date on or before the end date.');
    const apply = wrapper.findAll('button').find((button) => button.text() === 'Apply')!;
    expect(apply.attributes()).toHaveProperty('disabled');

    storeSlot.store.selection.startDate = '2026-08-01';
    await nextTick();
    await apply.trigger('click');
    expect(storeSlot.store.fetch).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).not.toMatch(/Export CSV/i);
  });

  it('applies disclosed filters as one fetch and returns focus to the named trigger', async () => {
    const wrapper = mount(TokenUsageAnalyticsControls, { attachTo: document.body });
    const filterButton = wrapper.findAll('button').find((button) => button.text().includes('Filters'))!;
    await filterButton.trigger('click');

    expect(filterButton.attributes('aria-expanded')).toBe('true');
    expect(wrapper.text()).toContain('Runtime');
    expect(wrapper.text()).toContain('Provider');
    expect(wrapper.text()).toContain('Model');
    const selects = wrapper.findAll('select');
    await selects[0]!.setValue('codex_app_server');
    await selects[1]!.setValue('provider-key');
    await selects[2]!.setValue('model-key');
    expect(storeSlot.store.fetch).not.toHaveBeenCalled();
    expect(storeSlot.store.selection).toMatchObject({ runtimeKind: null, providerKey: null, modelKey: null });

    await wrapper.findAll('button').find((button) => button.text() === 'Apply filters')!.trigger('click');
    await nextTick();
    expect(storeSlot.store.fetch).toHaveBeenCalledTimes(1);
    expect(storeSlot.store.selection).toMatchObject({
      runtimeKind: 'codex_app_server', providerKey: 'provider-key', modelKey: 'model-key',
    });
    expect(filterButton.attributes('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(filterButton.element);

    await filterButton.trigger('click');
    await wrapper.findAll('button').find((button) => button.text() === 'Clear all')!.trigger('click');
    await wrapper.get('#token-usage-filter-panel').trigger('keydown', { key: 'Escape' });
    await nextTick();
    expect(storeSlot.store.selection).toMatchObject({
      runtimeKind: 'codex_app_server', providerKey: 'provider-key', modelKey: 'model-key',
    });
    expect(filterButton.attributes('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(filterButton.element);
    wrapper.unmount();
  });

  it('hides the figures while loading and says that they could not be loaded, with Retry', async () => {
    storeSlot.store = createStore({ loading: true });
    const loading = mount(TokenUsageAnalyticsView, { global: { stubs: viewStubs } });
    expect(loading.find('[aria-busy="true"]').exists()).toBe(true);
    expect(loading.find('[data-test="trend"]').exists()).toBe(false);

    storeSlot.store = createStore({ error: 'connect ECONNREFUSED 10.0.0.7' });
    const error = mount(TokenUsageAnalyticsView, { global: { stubs: viewStubs } });
    expect(error.get('[role="alert"]').text()).toContain('Usage could not be loaded.');
    expect(error.text()).not.toContain('ECONNREFUSED');
    await error.get('button').trigger('click');
    expect(storeSlot.store.fetch).toHaveBeenCalledTimes(2); // mount retry plus explicit Retry
  });

  it('shows the figures of a period with usage, also when its beginning was not tracked', () => {
    storeSlot.store = createStore({ result: analyticsResult({ coverage: { status: 'PARTIAL', coverageStart: '2026-08-10T12:00:00.000Z' } }) });
    const view = mount(TokenUsageAnalyticsView, { global: { stubs: viewStubs } });
    expect(view.get('[data-testid="coverage"]').text()).toContain('Aug 10, 2026');
    expect(view.find('[data-test="trend"]').exists()).toBe(true);
    expect(view.find('[data-test="breakdown"]').exists()).toBe(true);
  });

  it('tells a period without usage from one that was not tracked', () => {
    const noRows = { figures: { runtimeModels: [] } };
    storeSlot.store = createStore({ result: analyticsResult({ ...noRows, coverage: { status: 'UNAVAILABLE', coverageStart: '2026-08-10T12:00:00.000Z' } }) });
    const untracked = mount(TokenUsageAnalyticsView, { global: { stubs: viewStubs } }).get('[data-testid="analytics-empty"]').text();
    storeSlot.store = createStore({ result: analyticsResult(noRows) });
    const view = mount(TokenUsageAnalyticsView, { global: { stubs: viewStubs } });
    const empty = view.get('[data-testid="analytics-empty"]').text();
    expect(untracked).toContain('Aug 10, 2026');
    expect(empty).not.toContain('2026');
    expect(view.find('[data-test="trend"]').exists()).toBe(false);
  });
});
