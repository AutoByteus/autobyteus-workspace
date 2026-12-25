import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import TokenUsageTaskStatisticsTable from '../TokenUsageTaskStatisticsTable.vue';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { toUsageFigures } from '~/services/agentStreaming/tokenUsageRunSummaryMapper';
import { codexRowAnswer, localRowAnswer, runSummaryAnswer, usageRowAnswer } from '~/test-support/usageFigures';
import type { TokenUsageTaskStatisticsRow } from '~/types/tokenUsageRunStatistics';

const figures = (overrides: Parameters<typeof runSummaryAnswer>[0] = {}) => toUsageFigures(runSummaryAnswer(overrides));
const row = (overrides: Partial<TokenUsageTaskStatisticsRow>): TokenUsageTaskStatisticsRow => ({
  rowId: 'agent:solo', rowKind: 'AGENT_RUN', runId: 'solo-run-12345678', rootTeamRunId: null, displayName: 'Standalone Agent', summary: 'Fix the login',
  createdAt: '2026-06-20T10:00:00.000Z', createdTimeSource: 'RUN_HISTORY', figures: figures(), children: [], ...overrides,
});
const codexOnly = { billedCost: null, unbilledApiPriceCost: 0.2, grossInputTokens: 120_000, outputTokens: 3_000, runtimeModels: [codexRowAnswer()] as never };
const team = row({
  rowId: 'team:t', rowKind: 'TEAM_RUN', runId: null, rootTeamRunId: 'team-run-87654321', displayName: 'Delivery Team', summary: null, createdAt: '2026-06-22T10:00:00.000Z',
  createdTimeSource: 'FIRST_USAGE_OBSERVED', figures: figures({ billedCost: 0.3, unbilledApiPriceCost: 0.2, grossInputTokens: 520_000, outputTokens: 10_000, runtimeModels: [usageRowAnswer(), codexRowAnswer()] as never }),
  children: [row({ rowId: 'member:lead', rowKind: 'MEMBER_RUN', runId: 'lead', displayName: 'lead', summary: null }), row({ rowId: 'member:reviewer', rowKind: 'MEMBER_RUN', runId: 'reviewer', displayName: 'reviewer', summary: null, figures: figures(codexOnly) })],
});
const local = row({ rowId: 'agent:local', runId: 'local', displayName: 'Local Agent', summary: null, createdAt: '2026-06-21T10:00:00.000Z',
  figures: figures({ billedCost: null, grossInputTokens: 60_000, outputTokens: 2_000, runtimeModels: [localRowAnswer()] as never }) });

const names = (wrapper: ReturnType<typeof table>) => wrapper.findAll('tbody tr').map((line) => line.find('.font-medium').text());
const table = () => mount(TokenUsageTaskStatisticsTable, { props: { rows: [row({}), team, local] } });
const sortBy = (wrapper: ReturnType<typeof table>, column: string) => wrapper.findAll('thead button').find((button) => button.text() === column)!.trigger('click');

beforeEach(async () => { await localizationRuntime.setPreference('en'); });

describe('the runs of a period', () => {
  it('shows each run with its runtimes and models, tokens and each kind of money, the newest first', () => {
    const wrapper = table();
    expect(wrapper.findAll('thead th').map((cell) => cell.text())).toEqual(['Task / Run', 'Runtimes and models', 'Input', 'Output', 'Est. cost', 'Created Time']);
    expect(names(wrapper)).toEqual(['Delivery Team', 'Local Agent', 'Standalone Agent']);
    const [first, second, third] = wrapper.findAll('tbody tr');
    expect(first!.get('[data-testid^="run-details-"]').findAll('span.block').map((name) => name.text())).toEqual(['AutoByteus · Claude Sonnet 5.5', 'Codex App Server · GPT-6.1 Terra']);
    expect(first!.findAll('[data-kind]').map((figure) => figure.findAll('p').map((line) => line.text()))).toEqual([['$0.30', 'API cost'], ['$0.20', 'Subscription']]);
    expect(first!.text()).toContain('First usage observed');
    expect(first!.text()).toContain('520K');
    expect(second!.text()).toContain('No bill');
    expect(third!.text()).toContain('“Fix the login”');
    expect(wrapper.text()).not.toMatch(/mixed/i);
  });

  it('opens a Team to its members, which stay under it when the order changes', async () => {
    const wrapper = table();
    await wrapper.get('button[aria-label="Expand team members"]').trigger('click');
    expect(names(wrapper)).toEqual(['Delivery Team', '↳ lead', '↳ reviewer', 'Local Agent', 'Standalone Agent']);
    await sortBy(wrapper, 'Est. cost');
    expect(names(wrapper)).toEqual(['Standalone Agent', 'Delivery Team', '↳ lead', '↳ reviewer', 'Local Agent']);
    await sortBy(wrapper, 'Input');
    expect(names(wrapper)[0]).toBe('Local Agent');
    expect(wrapper.findAll('thead th')[2]!.attributes('aria-sort')).toBe('ascending');
  });

  it.each([[259_000, '$0.51API cost259K without a price'], [null, '$0.51API costpart has no price'], [0, '$0.51API cost']])(
    'says under the amount of a run that a part has no price: %s tokens (AC-002)', (unpricedTokens, words) => {
      const wrapper = mount(TokenUsageTaskStatisticsTable, { props: { rows: [row({ figures: figures({ unpricedTokens }) })] } });
      expect(wrapper.get('tbody [data-testid="usage-money"]').findAll('p').map((line) => line.text()).join('')).toBe(words);
    });

  describe('ordered by cost', () => {
    const money = (name: string, amounts: Partial<Record<'billedCost' | 'unbilledApiPriceCost' | 'otherCost', number>>) => row({
      rowId: `agent:${name}`, runId: name, displayName: name, summary: null, figures: figures({ billedCost: null, unbilledApiPriceCost: null, otherCost: null, ...amounts }),
    });
    /** The names in both directions: the first click has the highest first. */
    const ordered = async (rows: TokenUsageTaskStatisticsRow[]) => {
      const wrapper = mount(TokenUsageTaskStatisticsTable, { props: { rows } });
      await sortBy(wrapper, 'Est. cost');
      const highestFirst = names(wrapper);
      await sortBy(wrapper, 'Est. cost');
      return { highestFirst, lowestFirst: names(wrapper) };
    };

    it.each(['billedCost', 'unbilledApiPriceCost', 'otherCost'] as const)('orders runs that have only %s by that amount', async (kind) => {
      expect(await ordered([money('a-five', { [kind]: 5 }), money('b-ninety', { [kind]: 90 }), money('c-half', { [kind]: 0.5 })]))
        .toEqual({ highestFirst: ['b-ninety', 'a-five', 'c-half'], lowestFirst: ['c-half', 'a-five', 'b-ninety'] });
    });

    it('compares each kind only with itself, in the order they are shown, and adds up nothing', async () => {
      const highestFirst = ['billed-2', 'billed-1-subscription-9', 'billed-1', 'subscription-50', 'subscription-3-unknown-1', 'subscription-3', 'unknown-90', 'zero-unknown', 'no-money'];
      const rows = [
        money('no-money', {}), money('unknown-90', { otherCost: 90 }), money('subscription-3', { unbilledApiPriceCost: 3 }), money('billed-1', { billedCost: 1 }), money('zero-unknown', { otherCost: 0 }),
        money('subscription-50', { unbilledApiPriceCost: 50 }), money('billed-2', { billedCost: 2 }), money('subscription-3-unknown-1', { unbilledApiPriceCost: 3, otherCost: 1 }), money('billed-1-subscription-9', { billedCost: 1, unbilledApiPriceCost: 9 }),
      ];
      expect(await ordered(rows)).toEqual({ highestFirst, lowestFirst: [...highestFirst].reverse() });
    });
  });

  it('opens a run to its parts, or to its rows when it used several runtimes or models', async () => {
    const wrapper = table();
    const details = wrapper.findAll('[data-testid^="run-details-"]');
    await details[0]!.trigger('click');
    expect(details[0]!.attributes('aria-expanded')).toBe('true');
    expect(wrapper.get(`#${details[0]!.attributes('aria-controls')}`).findAll('li')).toHaveLength(2);
    await details[2]!.trigger('click');
    const parts = wrapper.get(`#${details[2]!.attributes('aria-controls')}`);
    expect(parts.findAll('[data-part]').map((part) => part.attributes('data-part'))).toEqual(['uncachedInput', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h', 'output', 'thinking']);
    expect(parts.text()).toContain('Billed to “Company”');
  });
});
