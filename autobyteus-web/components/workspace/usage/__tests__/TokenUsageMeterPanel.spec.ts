import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import TokenUsageMeterPanel from '../TokenUsageMeterPanel.vue';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { useAgentContextsStore } from '~/stores/agentContextsStore';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import { useAgentTeamContextsStore } from '~/stores/agentTeamContextsStore';
import { useRunStatusStore } from '~/stores/runStatusStore';
import { useTokenUsageMeterStore } from '~/stores/tokenUsageMeterStore';
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures';
import { codexRowAnswer, localRowAnswer, noUsageAnswer, runSummaryAnswer, unpricedRowAnswer, usageEvent, usageRowAnswer } from '~/test-support/usageFigures';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { getApolloClient } from '~/utils/apolloClient';

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: vi.fn() }));

const buildAgentContext = (runId: string, name: string) => new AgentContext({
  agentDefinitionId: `${name}-definition`, agentDefinitionName: name, runtimeKind: 'autobyteus', llmModelIdentifier: 'gpt-test',
  workspaceId: null, workspaceMetadata: null, autoExecuteTools: false, llmConfig: null, isLocked: true,
} as any, new AgentRunState(runId, { id: runId, messages: [], createdAt: '2026-06-25T00:00:00.000Z', updatedAt: '2026-06-25T00:00:00.000Z',
  agentDefinitionId: `${name}-definition`, agentName: name } as any));

const query = vi.fn();
type Summary = Parameters<typeof runSummaryAnswer>[0];
const rows = (...list: ReturnType<typeof usageRowAnswer>[]) => list as never;

const openRun = async (summary: Summary | null) => {
  useAgentContextsStore().runs.set('run-1', buildAgentContext('run-1', 'Project Task Manager'));
  useAgentSelectionStore().setRunSelection('run-1', 'agent');
  query.mockResolvedValue({ data: { getAgentRunTokenUsageSummary: summary ? runSummaryAnswer(summary) : noUsageAnswer('run-1') } });
  const wrapper = mount(TokenUsageMeterPanel);
  await flushPromises();
  return wrapper;
};
const openTeam = async (answer: { total: ReturnType<typeof runSummaryAnswer>; agents: ReturnType<typeof runSummaryAnswer>[] } | Error) => {
  useAgentTeamContextsStore().teams.set('team-1', buildTestTeamContext({
    teamRunId: 'team-1', teamDefinitionId: 'team-def', teamDefinitionName: 'Delivery Team',
    rootChildren: [testAgentNode('/lead', { displayName: 'Lead', agentRunId: 'lead-run' }), testAgentNode('/reviewer', { displayName: 'Reviewer', agentRunId: 'reviewer-run' })],
    contexts: [{ agentRunId: 'lead-run', context: buildAgentContext('lead-run', 'Lead') }, { agentRunId: 'reviewer-run', context: buildAgentContext('reviewer-run', 'Reviewer') }],
    coordinatorAddress: '/lead', focusedAgentRunId: 'lead-run',
  }));
  useAgentSelectionStore().setRunSelection('team-1', 'team');
  if (answer instanceof Error) query.mockRejectedValue(answer);
  else query.mockResolvedValue({ data: { getTeamRunTokenUsage: answer } });
  const wrapper = mount(TokenUsageMeterPanel);
  await flushPromises();
  return wrapper;
};

beforeEach(async () => {
  setActivePinia(createPinia());
  await localizationRuntime.setPreference('en');
  query.mockReset();
  vi.mocked(getApolloClient).mockReturnValue({ query } as never);
  useRunStatusStore().hold = (() => () => undefined) as never;
});

describe("a run's usage", () => {
  it('lists each runtime and model with who paid, and never adds the kinds of money (AC-001, AC-002)', async () => {
    const wrapper = await openRun({
      grossInputTokens: 580_000, outputTokens: 12_000, billedCost: 0.51, unbilledApiPriceCost: 0.2, unpricedTokens: 62_000,
      runtimeModels: rows(usageRowAnswer(), codexRowAnswer(), unpricedRowAnswer()),
    });
    const usage = wrapper.get('[data-testid="run-usage"]');
    const amounts = usage.get('[data-testid="usage-money"]').findAll('[data-kind]').map((figure) => figure.findAll('p').map((line) => line.text()));
    expect(amounts).toEqual([['$0.51', 'API cost'], ['$0.20', 'Subscription, API-equivalent cost']]);
    expect(usage.get('[data-testid="usage-unpriced"]').text()).toBe('62K tokens have no price');
    expect(usage.get('[data-testid="usage-tokens"]').text()).toContain('Input 580K');

    const list = usage.get('[data-testid="usage-runtime-models"]').findAll('li');
    expect(list.map((row) => row.attributes('data-key'))).toEqual(['autobyteus|sonnet|company', 'codex|terra|subscription', 'agy|flash|unknown']);
    expect(list[0]!.text()).toContain('Claude Sonnet 5.5');
    expect(list[0]!.text()).toContain('Billed to “Company”');
    expect(list[0]!.text()).toContain('62.5%');
    expect(list[1]!.text()).toContain('Subscription');
    expect(list[1]!.text()).toContain('$0.20');
    expect(list[2]!.text()).toContain('No price');
    expect(list[2]!.text()).toContain('Billing unknown');
    expect(list[2]!.text()).toContain('Not reported');
    expect(usage.text()).not.toMatch(/mixed/i);

    // A row opens to its parts, each with its price.
    await list[2]!.get('button').trigger('click');
    expect(list[2]!.text()).toContain('No public price');
    await list[0]!.get('button').trigger('click');
    const parts = Object.fromEntries(list[0]!.findAll('[data-part]').map((part) => [part.attributes('data-part'), part.findAll('th, td').map((cell) => cell.text())]));
    expect(parts).toEqual({
      uncachedInput: ['Uncached input', '100,000', '$2.00', '$0.20'], cacheRead: ['Cache hits', '250,000', '$0.20', '$0.05'],
      cacheWrite5m: ['Cache writes, 5 min', '40,000', '$2.50', '$0.10'], cacheWrite1h: ['Cache writes, 1 h', '10,000', '$9.00', '$0.09'],
      output: ['Output', '7,000', '$10.00', '$0.07'], thinking: ['Thinking', '2,000', '', 'in output'],
    });
  });

  describe('an amount for a part of the tokens (AC-002, DEC-030)', () => {
    const partly = (unpricedTokens: number | null) => usageRowAnswer({ priceStatus: 'partly_priced', unpricedTokens });
    const remarks = (wrapper: Awaited<ReturnType<typeof openRun>>) => wrapper.findAll('[data-testid="usage-unpriced"]').map((line) => line.text());

    it.each([[259_000, ['259K tokens have no price']], [null, ['part has no price']], [0, []]])(
      "says it under the amount of a run's only model: %s without a price", async (unpricedTokens, words) => {
        const wrapper = await openRun({ unpricedTokens, runtimeModels: rows(partly(unpricedTokens)) });
        expect(remarks(wrapper)).toEqual(words);
        expect(wrapper.get('[data-testid="usage-money"]').text()).toContain('$0.51');
      });

    it('with several models the row says which one it is, and the total only a known count', async () => {
      const unknown = await openRun({ unpricedTokens: null, runtimeModels: rows(partly(null), codexRowAnswer()) });
      expect(remarks(unknown)).toEqual([]);
      const list = unknown.findAll('[data-testid="usage-runtime-models"] li');
      expect(list.map((row) => row.text().includes('part has no price'))).toEqual([true, false]);
      unknown.unmount();
      setActivePinia(createPinia());
      useRunStatusStore().hold = (() => () => undefined) as never;
      const known = await openRun({ unpricedTokens: 259_000, runtimeModels: rows(partly(259_000), codexRowAnswer()) });
      expect(remarks(known)).toEqual(['259K tokens have no price']);
      expect(known.findAll('[data-testid="usage-runtime-models"] li').map((row) => row.text().includes('part has no price'))).toEqual([true, false]);
    });

    it('without any amount it says only that there is no price, also when the count is not known', async () => {
      const wrapper = await openRun({ billedCost: null, unpricedTokens: null, runtimeModels: rows(localRowAnswer({ unpricedTokens: null })) });
      expect(wrapper.get('[data-testid="usage-money"]').text()).toBe('No price');
    });
  });

  it('shows the parts of the only model at once, and the assumption about its cache writes', async () => {
    const wrapper = await openRun({ hasCacheWriteRateAssumption: true, latestRuntimeKind: 'claude_agent_sdk',
      runtimeModels: rows(usageRowAnswer({ runtimeKind: 'claude_agent_sdk' })) });
    expect(wrapper.find('[data-testid="usage-parts"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Claude’s own helper calls are not included.');
    expect(wrapper.text()).toContain('Some cache writes are priced as 1 h');
  });

  it('says "No bill" for a local model, and names usage that was not split', async () => {
    const local = await openRun({ billedCost: null, cacheReadInputTokenRate: null, cacheState: 'unsupported_or_local', runtimeModels: rows(localRowAnswer()) });
    expect(local.get('[data-testid="usage-money"]').text()).toContain('No bill');
    expect(local.get('[data-testid="run-usage"]').text()).not.toContain('Cache not reported');
    local.unmount();
    setActivePinia(createPinia());
    useRunStatusStore().hold = (() => () => undefined) as never;
    const earlier = await openRun({ billedCost: null, otherCost: 0.4, runtimeModels: rows(usageRowAnswer({
      runtimeModelKey: 'earlier', runtimeKind: null, modelDisplayName: null, billing: 'unknown', organization: null, estimatedApiTotalCost: 0.4 })) });
    expect(earlier.text()).toContain('Earlier usage');
    expect(earlier.text()).toContain('Not split by runtime and model');
  });

  it('says how many delegated runs the figures include (AC-005)', async () => {
    const wrapper = await openRun({ delegatedRunCount: 2 });
    expect(wrapper.get('[data-testid="usage-coverage"]').text()).toBe('Includes 2 delegated runs');
  });

  it('writes numbers in the language of the app (AC-011)', async () => {
    const wrapper = await openRun({ grossInputTokens: 1_250_000, contextWindowUsagePercent: 10 });
    await localizationRuntime.setPreference('zh-CN');
    await nextTick();
    expect(wrapper.get('[data-testid="usage-tokens"]').text()).toContain('125万');
    expect(wrapper.text()).not.toMatch(/usage\.|shell\./);
  });

  it('says why there is nothing to show', async () => {
    const wrapper = await openRun(null);
    expect(wrapper.text()).toContain('No usage yet. It appears after the first model call.');
    expect(wrapper.find('[data-test="throughput-card"]').exists()).toBe(false);
    wrapper.unmount();
    setActivePinia(createPinia());
    expect(mount(TokenUsageMeterPanel).text()).toContain('Open an agent to see its usage.');
  });

  it('says that the usage could not be loaded', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    useAgentContextsStore().runs.set('run-1', buildAgentContext('run-1', 'Agent'));
    useAgentSelectionStore().setRunSelection('run-1', 'agent');
    query.mockRejectedValue(new Error('offline'));
    const wrapper = mount(TokenUsageMeterPanel);
    await nextTick();
    expect(wrapper.text()).toContain('Loading usage…');
    await flushPromises();
    expect(wrapper.text()).toContain('Usage could not be loaded.');
    warned.mockRestore();
  });
});

describe('the speed card', () => {
  it('shows the newest TPS of the exact selected run, and is not there without one (AC-006)', async () => {
    const wrapper = await openRun({ revision: 500 });
    expect(wrapper.find('[data-test="throughput-card"]').exists()).toBe(false);
    const meter = useTokenUsageMeterStore();
    meter.applyTokenUsageUpdated(usageEvent({ revision: 1 }, { output_throughput: { method: 'generation', output_tokens: 1200, duration_ms: 10_000, model: 'exact-reported-model' } }));
    meter.applyTokenUsageUpdated(usageEvent({ revision: 2 })); // a 12-token tool call carries no TPS
    await nextTick();
    expect(wrapper.get('[data-test="throughput-value"]').text()).toBe('120.0 tokens/s');
    expect(wrapper.get('[data-test="throughput-model"]').text()).toBe('exact-reported-model');
    useAgentContextsStore().runs.set('new-run', buildAgentContext('new-run', 'Other Agent'));
    useAgentSelectionStore().setRunSelection('new-run', 'agent');
    await flushPromises();
    expect(wrapper.find('[data-test="throughput-card"]').exists()).toBe(false);
  });
});

describe('the latest prompt', () => {
  it('shows it against the context window, with the threshold of the runtime (AC-008)', async () => {
    const wrapper = await openRun({ latestRuntimeKind: 'claude_agent_sdk', latestPromptTokens: 5_659, effectiveContextWindowTokens: 1_000_000,
      contextWindowUsagePercent: 0.5659, contextCompactionThresholdTokens: 967_000 });
    expect(wrapper.get('[data-test="context-percent"]').text()).toBe('0.6%');
    expect(wrapper.get('[data-test="context-tokens"]').text()).toContain('5,659 / 1,000,000');
    expect(wrapper.get('[data-test="context-compaction-label"]').text()).toBe('Auto-compacts at 967,000');
    expect(wrapper.get('[data-test="context-compaction-marker"]').attributes('style')).toContain('left: 96.7%');
    expect(wrapper.find('[data-test="context-over-window"]').exists()).toBe(false);
  });

  it('shows no marker without a threshold, and no share without a known limit', async () => {
    const wrapper = await openRun({ latestPromptTokens: 68_630, effectiveContextWindowTokens: null, contextWindowUsagePercent: null });
    expect(wrapper.find('[data-test="context-compaction-marker"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="context-bar"]').exists()).toBe(false);
    expect(wrapper.get('[data-test="context-limit-unavailable"]').text()).toContain('68,630 · context limit unavailable');
  });

  it("marks a genuine runtime-reported overflow and keeps the bar clamped (REQ-009, P7)", async () => {
    const wrapper = await openRun({ latestRuntimeKind: 'codex_app_server', latestPromptTokens: 259_056, effectiveContextWindowTokens: 258_400, contextWindowUsagePercent: 100.2539 });
    expect(wrapper.get('[data-test="context-percent"]').text()).toBe('100.3%');
    expect(wrapper.get('[data-test="context-percent"]').classes()).toContain('text-amber-700');
    expect(wrapper.get('[data-test="context-over-window"]').text()).toBe("Over the runtime's window");
    expect(wrapper.get('[data-test="context-bar-fill"]').attributes('style')).toContain('width: 100%');
    expect(wrapper.get('[data-test="context-bar-fill"]').classes()).toContain('bg-amber-500');
  });

  it.each(['autobyteus', 'claude_agent_sdk'])('after a compaction keeps the previous %s reading muted, with the note, until its next call (D-13, AC-016)', async (latestRuntimeKind) => {
    const reading = { latestRuntimeKind, latestPromptTokens: 911_000, effectiveContextWindowTokens: 1_000_000, contextWindowUsagePercent: 91.1, contextCompactionThresholdTokens: 967_000 };
    const wrapper = await openRun({ ...reading, revision: 15 });
    const meter = useTokenUsageMeterStore();
    meter.markCompactionCompleted('run-1');
    await nextTick();
    expect(wrapper.get('[data-test="context-compacted-note"]').text()).toBe('Compacted — updates on the next model call');
    expect(wrapper.get('[data-test="context-tokens"]').text()).toContain('911,000 / 1,000,000');
    expect(wrapper.get('[data-test="context-percent"]').classes()).toContain('text-slate-400');
    expect(wrapper.get('[data-test="context-bar-fill"]').classes()).toContain('bg-slate-300');
    // The turn-end remainder after a manual /compact is not a model call.
    meter.applyTokenUsageUpdated(usageEvent({ ...reading, revision: 16 }, { reports_model_call: false }));
    await nextTick();
    expect(wrapper.find('[data-test="context-compacted-note"]').exists()).toBe(true);
    meter.applyTokenUsageUpdated(usageEvent({ ...reading, latestPromptTokens: 42_000, contextWindowUsagePercent: 4.2, revision: 18 }));
    await nextTick();
    expect(wrapper.find('[data-test="context-compacted-note"]').exists()).toBe(false);
    expect(wrapper.get('[data-test="context-tokens"]').text()).toContain('42,000');
    expect(wrapper.get('[data-test="context-bar-fill"]').classes()).toContain('bg-blue-500');
  });

  it.each(['codex_app_server', 'antigravity_cli'])('shows no note for %s, whose new size comes with the compaction', async (latestRuntimeKind) => {
    const wrapper = await openRun({ latestRuntimeKind });
    useTokenUsageMeterStore().markCompactionCompleted('run-1');
    await nextTick();
    expect(wrapper.find('[data-test="context-compacted-note"]').exists()).toBe(false);
  });
});

describe('a Team', () => {
  const answer = () => ({
    total: runSummaryAnswer({ runId: 'team-1', revision: 3, delegatedRunCount: 1, grossInputTokens: 520_000, outputTokens: 10_000, billedCost: 0.51,
      unbilledApiPriceCost: 0.2, runtimeModels: rows(usageRowAnswer(), codexRowAnswer()) }),
    agents: [runSummaryAnswer({ runId: 'lead-run' }), runSummaryAnswer({ runId: 'reviewer-run', grossInputTokens: 120_000, outputTokens: 3_000,
      billedCost: null, unbilledApiPriceCost: 0.2, delegatedRunCount: 1, latestPromptTokens: null, runtimeModels: rows(codexRowAnswer()) })],
  });
  const cells = (row: { findAll: (selector: string) => { text: () => string }[] }) => row.findAll('th, td').map((cell) => cell.text());

  it("shows the focused member's own figures, then every member and the Team's total (AC-004)", async () => {
    const wrapper = await openTeam(answer());
    expect(wrapper.get('[data-testid="run-usage"]').text()).toContain('Input 400K');
    const group = wrapper.get('[data-testid="group-usage"]');
    expect(group.get('h3').text()).toBe('Team');
    const members = group.findAll('[data-testid="group-member"]');
    expect(members.map(cells)).toEqual([['Lead', '400K', '7,000', '$0.51API cost'], ['Reviewer', '120K', '3,000', '$0.20Subscription']]);
    expect(members.map((row) => row.attributes('data-focused'))).toEqual(['true', 'false']);
    const total = group.get('[data-testid="group-total"]');
    expect(cells(total)).toEqual(['Team total', '520K', '10K', '$0.51API cost$0.20Subscription']);
    expect(total.attributes('title')).toBe('Includes 1 delegated run');
    await total.get('button').trigger('click');
    expect(group.findAll('[data-testid="runtime-model-usage"] li')).toHaveLength(2);

    useAgentTeamContextsStore().focusMember('team-1', 'reviewer-run');
    await flushPromises();
    expect(wrapper.get('[data-testid="run-usage"]').text()).toContain('Input 120K');
    expect(wrapper.findAll('[data-testid="group-member"]').map((row) => row.attributes('data-focused'))).toEqual(['false', 'true']);
  });

  it('says under the amount of a member and of the Team that a part has no price (AC-002)', async () => {
    const member = (runId: string, unpricedTokens: number | null) => runSummaryAnswer({ runId, unpricedTokens, runtimeModels: rows(usageRowAnswer({ unpricedTokens })) });
    const team = async (lead: number | null, reviewer: number | null, total: number | null) => {
      setActivePinia(createPinia());
      useRunStatusStore().hold = (() => () => undefined) as never;
      const wrapper = await openTeam({ total: runSummaryAnswer({ runId: 'team-1', unpricedTokens: total }), agents: [member('lead-run', lead), member('reviewer-run', reviewer)] });
      return [...wrapper.findAll('[data-testid="group-member"]'), wrapper.get('[data-testid="group-total"]')].map((row) => cells(row).at(-1));
    };
    expect(await team(259_000, 0, 259_000)).toEqual(['$0.51API cost259K without a price', '$0.51API cost', '$0.51API cost259K without a price']);
    expect(await team(null, 259_000, null)).toEqual(['$0.51API costpart has no price', '$0.51API cost259K without a price', '$0.51API costpart has no price']);
  });

  it('says for each member and the total that they could not be loaded', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const wrapper = await openTeam(new Error('offline'));
    const group = wrapper.get('[data-testid="group-usage"]');
    expect(group.findAll('[data-testid="group-member"]').map(cells)).toEqual([['Lead', 'Could not be loaded'], ['Reviewer', 'Could not be loaded']]);
    expect(group.text()).toContain('The total could not be loaded.');
    warned.mockRestore();
  });

  it('says that a member has no usage yet', async () => {
    const { total, agents } = answer();
    const wrapper = await openTeam({ total, agents: [agents[0]!] });
    expect(cells(wrapper.findAll('[data-testid="group-member"]')[1]!)).toEqual(['Reviewer', 'No usage yet']);
  });
});
