import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { reactive } from 'vue';
import TokenUsageRunDetailsView from '../../token-usage/TokenUsageRunDetailsView.vue';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';

const { storeSlot } = vi.hoisted(() => ({ storeSlot: { store: null as any } }));
vi.mock('~/stores/tokenUsageRunStatistics', () => ({ useTokenUsageRunStatisticsStore: () => storeSlot.store }));

const openPage = async (state: Record<string, unknown> = {}) => {
  storeSlot.store = reactive({ taskRows: [{ rowId: 'a' }, { rowId: 'b' }], countsFrom: null, loading: false, error: null, fetchStatistics: vi.fn(async () => undefined), ...state });
  const wrapper = mount(TokenUsageRunDetailsView, { global: { stubs: {
    TokenUsageTaskStatisticsTable: { props: ['rows'], template: '<section data-test="task-table">{{ rows.length }} runs</section>' } } } });
  await flushPromises();
  return wrapper;
};

describe('Run details', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-29T12:00:00.000Z'));
    await localizationRuntime.setPreference('en');
  });
  afterEach(() => { vi.useRealTimers(); });

  it('lists the runs with usage in the last week at first, and says that the figures are of the whole run (AC-009)', async () => {
    const wrapper = await openPage();
    expect(storeSlot.store.fetchStatistics.mock.calls).toEqual([['2026-06-22', '2026-06-29']]);
    expect(wrapper.get('[data-testid="runs-with-usage"]').text()).toBe('Runs with usage (UTC days)');
    expect(wrapper.get('[data-testid="run-details-meaning"]').text()).toBe('The figures cover each run’s whole life, not only these days.');
    expect(wrapper.get('[data-test="task-table"]').text()).toBe('2 runs');
    const inputs = wrapper.findAll('input[type="date"]');
    expect(inputs.map((input) => input.attributes('aria-label'))).toEqual(['Start date', 'End date']);
    await inputs[0]!.setValue('2026-06-21');
    await wrapper.get('button').trigger('click');
    expect(storeSlot.store.fetchStatistics).toHaveBeenLastCalledWith('2026-06-21', '2026-06-29');
  });

  it('says of earlier days that a run is listed on every day between its first and last use', async () => {
    expect((await openPage()).get('[data-testid="runs-with-usage"]').attributes('title')).toBeUndefined();
    const wrapper = await openPage({ countsFrom: '2026-06-24T00:00:00.000Z' });
    expect(wrapper.get('[data-testid="runs-with-usage"]').attributes('title')).toContain('Before Jun 24, a run is listed on every day');
  });

  it('says that no run had usage on these days', async () => {
    const wrapper = await openPage({ taskRows: [] });
    expect(wrapper.text()).toContain('No run had usage on these days.');
    expect(wrapper.find('[data-test="task-table"]').exists()).toBe(false);
  });

  it('says what to do when the stored history is not ready, and hides technical errors', async () => {
    const migration = (await openPage({ error: 'TOKEN_USAGE_HISTORY_MIGRATION_REQUIRED: Migration status is FAILED.' })).get('[role="alert"]').text();
    expect(migration).toContain('Stored token history is temporarily unavailable');
    expect(migration).not.toContain('TOKEN_USAGE_HISTORY_MIGRATION_REQUIRED');
    expect((await openPage({ error: 'connect ECONNREFUSED' })).get('[role="alert"]').text()).toBe('Usage could not be loaded.');
  });

  it('refuses days in the wrong order before it asks', async () => {
    const wrapper = await openPage();
    const [start, end] = wrapper.findAll('input[type="date"]');
    storeSlot.store.fetchStatistics.mockClear();
    await start!.setValue('2026-06-29');
    end!.element.removeAttribute('min');
    await end!.setValue('2026-06-28');
    await wrapper.get('button').trigger('click');
    expect(wrapper.get('[role="alert"]').text()).toBe('Choose a start date on or before the end date.');
    expect(storeSlot.store.fetchStatistics).not.toHaveBeenCalled();
  });
});
