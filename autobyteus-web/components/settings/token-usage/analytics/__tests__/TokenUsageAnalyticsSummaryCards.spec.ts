import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import TokenUsageAnalyticsSummaryCards from '../TokenUsageAnalyticsSummaryCards.vue';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { codexRowAnswer, unpricedRowAnswer } from '~/test-support/usageFigures';
import { analyticsResult, analyticsRow } from './tokenUsageAnalyticsTestFixtures';

const summary = (result = analyticsResult()) => mount(TokenUsageAnalyticsSummaryCards, { props: { result } });
const cards = (wrapper: ReturnType<typeof summary>) => Object.fromEntries(wrapper.findAll('[data-summary-id]')
  .map((card) => [card.attributes('data-summary-id'), card.findAll('dt, dd').map((line) => line.text())]));

beforeEach(async () => { await localizationRuntime.setPreference('en'); });

describe('the figures of a period', () => {
  it('keeps the API cost, the subscription and the unknown billing apart, beside the tokens (AC-002)', () => {
    expect(cards(summary(analyticsResult({ figures: { unbilledApiPriceCost: 1.2, otherCost: 0.4, unpricedTokens: 62_000,
      runtimeModels: [analyticsRow(), analyticsRow(codexRowAnswer(), 'OpenAI'), analyticsRow(unpricedRowAnswer(), 'Google')] } })))).toEqual({
      billed: ['API cost', '$0.51', 'Estimated'],
      subscription: ['Subscription', '$1.20', 'API-equivalent cost, not billed'],
      unknown: ['Billing unknown', '$0.40', 'API-equivalent cost'],
      tokens: ['Tokens', '407K', 'Cache hit 62.5%'],
    });
  });

  it('says how many tokens have no price', () => {
    expect(summary().find('[data-testid="summary-unpriced"]').exists()).toBe(false);
    const wrapper = summary(analyticsResult({ figures: { unpricedTokens: 62_000 } }));
    expect(wrapper.get('[data-testid="summary-unpriced"]').text()).toBe('62K tokens have no price');
  });

  it('shows no total of zero where something was billed and has no price', () => {
    const row = analyticsRow(unpricedRowAnswer({ billing: 'per_token' }), 'Google');
    expect(cards(summary(analyticsResult({ figures: { billedCost: null, runtimeModels: [row] } }))).billed).toEqual(['API cost', 'No price', 'Estimated']);
    expect(cards(summary(analyticsResult({ figures: { billedCost: null, runtimeModels: [analyticsRow(codexRowAnswer(), 'OpenAI')] } }))).billed![1]).toBe('$0.00');
  });

  it('says "Not recorded" for a period that ended before it was recorded who paid', () => {
    const unknown = analyticsRow(codexRowAnswer({ billing: 'unknown' }), 'OpenAI');
    const before = summary(analyticsResult({ countsFrom: '2026-08-23T00:00:00.000Z', figures: { billedCost: null, otherCost: 0.2, runtimeModels: [unknown] } }));
    expect(cards(before)).toMatchObject({ billed: ['API cost', 'Not recorded', ''], subscription: ['Subscription', 'Not recorded', ''], unknown: ['Billing unknown', '$0.20', 'API-equivalent cost'] });
  });

  it('says since when it is recorded for a period that starts earlier, only when something is in Billing unknown', () => {
    const unknown = analyticsRow(codexRowAnswer({ billing: 'unknown' }), 'OpenAI');
    const mixed = summary(analyticsResult({ countsFrom: '2026-08-10T00:00:00.000Z', figures: { otherCost: 0.2, runtimeModels: [analyticsRow(), unknown] } }));
    expect(cards(mixed).billed![1]).toBe('$0.51');
    expect(mixed.get('[data-testid="summary-since"]').text()).toContain('Before Aug 10');
    expect(summary(analyticsResult({ countsFrom: '2026-08-10T00:00:00.000Z' })).find('[data-testid="summary-since"]').exists()).toBe(false);
  });

  it('says from when usage was tracked for a period that starts earlier', () => {
    expect(summary().find('[data-testid="coverage"]').exists()).toBe(false);
    const wrapper = summary(analyticsResult({ coverage: { status: 'PARTIAL', coverageStart: '2026-08-10T12:00:00.000Z' } }));
    expect(wrapper.get('[data-testid="coverage"]').text()).toContain('Aug 10, 2026');
    expect(wrapper.get('[data-testid="coverage"]').text()).toContain('12:00 UTC');
  });

  it('writes numbers and words in Chinese (AC-011)', async () => {
    await localizationRuntime.setPreference('zh-CN');
    const wrapper = summary(analyticsResult({ figures: { inputTokens: 19_900_000, unpricedTokens: 19_900_000 } }));
    expect(cards(wrapper).tokens![1]).toBe('1990万');
    expect(wrapper.get('[data-testid="summary-unpriced"]').text()).toContain('1990万个');
    expect(wrapper.text()).not.toMatch(/usage\.|settings\./);
  });
});
