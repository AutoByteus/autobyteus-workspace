import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import TokenUsageTrendChart from '../TokenUsageTrendChart.vue';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { codexRowAnswer } from '~/test-support/usageFigures';
import type { TokenUsageAnalyticsMetric, TokenUsageAnalyticsResult } from '~/types/tokenUsageAnalytics';
import { analyticsResult, analyticsRow, bucket } from './tokenUsageAnalyticsTestFixtures';

const chartOf = (result: TokenUsageAnalyticsResult, metric: TokenUsageAnalyticsMetric = 'TOKENS') => mount(TokenUsageTrendChart, { props: { result, metric } });
const days = [bucket('2026-08-01', '2026-08-02'), bucket('2026-08-02', '2026-08-03', { tokens: 20, billedCost: 0.2 }), bucket('2026-08-03', '2026-08-04', { tokens: 15, billedCost: 0.15 })];

beforeEach(async () => { await localizationRuntime.setPreference('en'); });

describe('TokenUsageTrendChart', () => {
  it('draws a point for each day, with its exact figure in words and in the table', async () => {
    const wrapper = chartOf(analyticsResult({ trendBuckets: days }));
    const chart = wrapper.get('[data-testid="daily-line-chart"]');
    expect(chart.attributes('role')).toBe('img');
    expect(chart.attributes('tabindex')).toBe('0');
    expect(chart.attributes('aria-label')).toContain('Aug 1, 2026: 10; Aug 2, 2026: 20; Aug 3, 2026: 15');
    expect(wrapper.findAll('[data-point-marker]')).toHaveLength(3);
    expect(wrapper.findAll('[data-series="daily"]')).toHaveLength(1);
    expect(wrapper.findAll('[data-guide="midpoint"]')).toHaveLength(1);
    expect(wrapper.findAll('thead th').map((cell) => cell.text())).toEqual(['UTC', 'Tokens', 'API cost']);
    expect(wrapper.findAll('tbody tr').map((row) => row.findAll('td').map((cell) => cell.text()))).toEqual([
      ['Aug 1, 2026', '10', '$0.10'], ['Aug 2, 2026', '20', '$0.20'], ['Aug 3, 2026', '15', '$0.15']]);
    await wrapper.findAll('[role="radio"]')[1]!.trigger('click');
    expect(wrapper.emitted('update:metric')).toEqual([['SPEND']]);
  });

  it('draws only the API cost as money, and gives the other kinds their own column', () => {
    const buckets = [bucket('2026-08-01', '2026-08-02', { unbilledApiPriceCost: 3, unpricedTokens: 5 }), bucket('2026-08-02', '2026-08-03', { billedCost: null })];
    const wrapper = chartOf(analyticsResult({ trendBuckets: buckets, figures: { billedCost: 0.1, unbilledApiPriceCost: 3, unpricedTokens: 5 } }), 'SPEND');
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toContain('Aug 1, 2026: $0.10; Aug 2, 2026: $0.00');
    expect(wrapper.findAll('thead th').map((cell) => cell.text())).toEqual(['UTC', 'Tokens', 'API cost', 'Subscription', 'Tokens without a price']);
    expect(wrapper.findAll('tbody tr')[1]!.findAll('td').map((cell) => cell.text())).toEqual(['Aug 2, 2026', '10', '—', '—', '0']);
  });

  it('gives the tokens without a price their column when only one of the days has some', () => {
    const buckets = [bucket('2026-08-01', '2026-08-02', { billedCost: null, unpricedTokens: 518_000 }), bucket('2026-08-02', '2026-08-03')];
    const wrapper = chartOf(analyticsResult({ trendBuckets: buckets, figures: { unpricedTokens: 518_000 } }));
    expect(wrapper.findAll('thead th').at(-1)!.text()).toBe('Tokens without a price');
    expect(wrapper.findAll('tbody tr').map((row) => row.findAll('td').at(-1)!.text())).toEqual(['518,000', '0']);
  });

  it('starts the line of the cost where it was first recorded who paid', () => {
    const wrapper = chartOf(analyticsResult({ trendBuckets: days, countsFrom: '2026-08-02T00:00:00.000Z' }), 'SPEND');
    expect(wrapper.findAll('[data-point-marker]')).toHaveLength(2);
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toContain('Aug 1, 2026: Not recorded; Aug 2, 2026: $0.20');
    expect(wrapper.findAll('tbody tr')[0]!.text()).toContain('Not recorded');
  });

  it.each([
    ['nothing was billed', { figures: { billedCost: null, unbilledApiPriceCost: 1, runtimeModels: [analyticsRow(codexRowAnswer())] } }, 'No API cost in this period.'],
    ['what was billed has no price', { figures: { billedCost: null } }, 'No price'],
    ['the period ended before it was recorded', { countsFrom: '2026-08-23T00:00:00.000Z', figures: { billedCost: null } }, 'Not recorded'],
  ])('says so instead of a line of zeros when %s', (_case, overrides, words) => {
    const wrapper = chartOf(analyticsResult({ trendBuckets: days, ...overrides }), 'SPEND');
    expect(wrapper.get('[data-testid="trend-nothing"]').text()).toBe(words);
    expect(wrapper.find('[data-testid="daily-line-chart"]').exists()).toBe(false);
    // The tokens of the same days are still drawn.
    expect(chartOf(analyticsResult({ trendBuckets: days, ...overrides })).findAll('[data-point-marker]')).toHaveLength(3);
  });
});
