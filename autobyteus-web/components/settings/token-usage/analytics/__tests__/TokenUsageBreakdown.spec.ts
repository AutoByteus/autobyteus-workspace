import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import TokenUsageBreakdown from '../TokenUsageBreakdown.vue';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { codexRowAnswer, unpricedRowAnswer, usageRowAnswer } from '~/test-support/usageFigures';
import type { TokenUsageAnalyticsGrouping } from '~/types/tokenUsageAnalytics';
import { analyticsResult, analyticsRow } from './tokenUsageAnalyticsTestFixtures';

const company = analyticsRow();
const home = analyticsRow(usageRowAnswer({ runtimeModelKey: 'autobyteus|sonnet|home', key: { id: 'key-home', label: 'Home', state: 'named' }, estimatedApiTotalCost: 0.9, grossInputTokens: 100_000 }));
const terra = analyticsRow(codexRowAnswer(), 'OpenAI');
/** The same model and provider as the subscription, but billed per token to a key that was removed. */
const terraKey = analyticsRow(codexRowAnswer({ runtimeModelKey: 'autobyteus|terra|old', runtimeKind: 'autobyteus', billing: 'per_token', key: { id: 'key-old', label: null, state: 'removed' } }), 'OpenAI');
const flash = analyticsRow(unpricedRowAnswer(), 'Google');
const result = analyticsResult({ figures: { runtimeModels: [flash, terra, home, terraKey, company] } });

const list = (grouping: TokenUsageAnalyticsGrouping) => mount(TokenUsageBreakdown, { props: { result, grouping } });
const rows = (wrapper: ReturnType<typeof list>) => wrapper.findAll('.usage-list > ul > li').map((row) => row.get('.font-medium').text());

beforeEach(async () => { await localizationRuntime.setPreference('en'); });

describe('the rows of a period', () => {
  it('lists each runtime and model by its tokens, each with who paid', () => {
    const wrapper = list('RUNTIME_MODEL');
    expect(wrapper.findAll('li').map((row) => row.attributes('data-key'))).toEqual([
      'autobyteus|sonnet|company', 'codex|terra|subscription', 'autobyteus|terra|old', 'autobyteus|sonnet|home', 'agy|flash|unknown']);
    expect(wrapper.text()).toContain('Billed to “Company”');
    expect(wrapper.text()).toContain('Billed to a removed key');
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

  it("orders keys by their provider's cost, and puts what no key paid last (AC-029)", () => {
    expect(rows(list('KEY'))).toEqual(['Anthropic · Home', 'Anthropic · Company', 'OpenAI · removed key', 'Subscription', 'Billing unknown']);
  });

  it('tells which grouping was chosen', async () => {
    const wrapper = list('RUNTIME_MODEL');
    await wrapper.get('select').setValue('KEY');
    expect(wrapper.emitted('update:grouping')).toEqual([['KEY']]);
  });
});
