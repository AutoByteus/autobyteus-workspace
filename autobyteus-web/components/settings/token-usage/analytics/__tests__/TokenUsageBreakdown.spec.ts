import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import TokenUsageBreakdown from '../TokenUsageBreakdown.vue';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { codexRowAnswer, unpricedRowAnswer, usageRowAnswer } from '~/test-support/usageFigures';
import type { TokenUsageAnalyticsGrouping } from '~/types/tokenUsageAnalytics';
import { analyticsResult, analyticsRow } from './tokenUsageAnalyticsTestFixtures';

const company = analyticsRow();
const home = analyticsRow(usageRowAnswer({ runtimeModelKey: 'autobyteus|sonnet|home', organization: { id: 'key-home', label: 'Home', state: 'named' }, estimatedApiTotalCost: 0.9, grossInputTokens: 100_000 }));
const terra = analyticsRow(codexRowAnswer(), 'OpenAI');
/** The same model and provider as the subscription, but billed per token to an organization that was removed. */
const terraOrganization = analyticsRow(codexRowAnswer({ runtimeModelKey: 'autobyteus|terra|old', runtimeKind: 'autobyteus', billing: 'per_token', organization: { id: 'key-old', label: null, state: 'removed' } }), 'OpenAI');
const flash = analyticsRow(unpricedRowAnswer(), 'Google');
const result = analyticsResult({ figures: { runtimeModels: [flash, terra, home, terraOrganization, company] } });

const list = (grouping: TokenUsageAnalyticsGrouping) => mount(TokenUsageBreakdown, { props: { result, grouping } });
const rows = (wrapper: ReturnType<typeof list>) => wrapper.findAll('.usage-list > ul > li').map((row) => row.get('.font-medium').text());

beforeEach(async () => { await localizationRuntime.setPreference('en'); });

describe('the rows of a period', () => {
  it('lists each runtime and model by its tokens, each with who paid', () => {
    const wrapper = list('RUNTIME_MODEL');
    expect(wrapper.findAll('li').map((row) => row.attributes('data-key'))).toEqual([
      'autobyteus|sonnet|company', 'codex|terra|subscription', 'autobyteus|terra|old', 'autobyteus|sonnet|home', 'agy|flash|unknown']);
    expect(wrapper.text()).toContain('Billed to “Company”');
    expect(wrapper.text()).toContain('Billed to a removed organization');
  });

  it.each([
    ['RUNTIME', ['AutoByteus', 'Codex', 'Antigravity']],
    ['PROVIDER', ['Anthropic', 'OpenAI', 'Google']],
    ['MODEL', ['Claude Sonnet 5.5', 'GPT-6.1 Terra', 'Gemini 3.7 Flash']],
  ] as const)('adds the rows of one answer by %s', (grouping, names) => {
    const found = rows(list(grouping));
    expect(found).toHaveLength(names.length);
    names.forEach((name, index) => expect(found[index]).toContain(name));
  });

  it('never adds what was billed to what was not, and opens to its rows', async () => {
    const wrapper = list('PROVIDER');
    const openai = wrapper.findAll('.usage-list > ul > li')[1]!;
    expect(openai.findAll('[data-kind]').map((figure) => [figure.attributes('data-kind'), figure.get('p').text()])).toEqual([['billed', '$0.20'], ['subscription', '$0.20']]);
    await openai.get('button').trigger('click');
    expect(openai.findAll('li').map((row) => row.attributes('data-key'))).toEqual(['codex|terra|subscription', 'autobyteus|terra|old']);
  });

  it.each([[259_000, '321K without a price', 'part has no price'], [null, 'part has no price', 'part has no price'], [0, '62K without a price', '']])(
    'a group adds the counts of its rows, a row says it under its amount: %s of its tokens (AC-002)', (unpricedTokens, words, ofRow) => {
      const row = analyticsRow(usageRowAnswer({ runtimeModelKey: 'agy|flash|part', runtimeKind: 'antigravity_cli', priceStatus: 'partly_priced', unpricedTokens }));
      const props = { result: analyticsResult({ figures: { runtimeModels: [row, flash] } }) };
      const group = mount(TokenUsageBreakdown, { props: { ...props, grouping: 'RUNTIME' } });
      expect(group.findAll('.usage-list > ul > li')).toHaveLength(1);
      expect(group.get('[data-testid="usage-unpriced"]').text()).toBe(words);
      const single = mount(TokenUsageBreakdown, { props: { ...props, grouping: 'RUNTIME_MODEL' } });
      expect(single.get('[data-key="agy|flash|part"]').text().includes('part has no price')).toBe(ofRow !== '');
    });

  it("orders organizations by their provider's cost, and puts what no organization paid last (AC-029)", () => {
    expect(rows(list('ORGANIZATION'))).toEqual(['Anthropic · Home', 'Anthropic · Company', 'OpenAI · removed organization', 'Subscription', 'Billing unknown']);
  });

  it('tells which grouping was chosen', async () => {
    const wrapper = list('RUNTIME_MODEL');
    await wrapper.get('select').setValue('ORGANIZATION');
    expect(wrapper.emitted('update:grouping')).toEqual([['ORGANIZATION']]);
  });
});
