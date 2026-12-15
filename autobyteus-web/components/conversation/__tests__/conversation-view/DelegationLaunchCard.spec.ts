import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import type { AvailableAgentRuntimesReport } from '~/types/availableAgentRuntimes';
import type { PendingRemoteStart } from '~/services/delegationCard/pendingRemoteStarts';

vi.mock('~/stores/runtimeAvailabilityStore', () => ({ useRuntimeAvailabilityStore: () => ({
  availabilities: [], fetchRuntimeAvailabilities: async () => {}, fetchRuntimeAvailability: async () => {},
  isRuntimeEnabled: () => true, isRuntimePending: () => false,
}) }));
vi.mock('~/stores/llmProviderConfig', () => ({ useLLMProviderConfigStore: () => ({
  fetchProvidersWithModels: async () => {}, ensureMissingDynamicProviders: async () => {},
  catalogSnapshot: (runtimeKind: string) => ({ runtimeKind, state: 'ready' }), providersWithModelsForSelection: () => [],
}) }));
vi.mock('~/composables/chat/useChatModelCatalog', async original => ({
  ...await original<typeof import('~/composables/chat/useChatModelCatalog')>(),
  useChatModelCatalog: () => ({ ensureCatalog: vi.fn(), schemaFor: () => null, modelLabel: (_: string, id: string) => id }),
}));
const mobile = vi.hoisted(() => ({ active: false }));
vi.mock('~/utils/remoteAccess/mobileRuntime', () => ({ isMobileRemoteAccessRuntime: () => mobile.active }));
const service = vi.hoisted(() => ({
  readPendingRemoteStart: vi.fn(), readRemoteLaunchOptions: vi.fn(), startPendingRemoteStart: vi.fn(), cancelPendingRemoteStart: vi.fn(),
}));
vi.mock('~/services/delegationCard/pendingRemoteStarts', () => ({ ...service, PENDING_START_POLL_MS: 5000 }));

import DelegationLaunchCard from '../../DelegationLaunchCard.vue';

/** Node B ("docker") can run Codex GPT 5.4 and Claude Sonnet now; GPT 5.5 is blocked there. */
const REPORT: AvailableAgentRuntimesReport = { checkedAt: 'x', agentRuntimes: [
  { runtime: 'codex_app_server', name: 'Codex App Server', limits: 'not reported', models: [
    { id: 'gpt-5.5', name: 'GPT 5.5', blocked: { by: 'Weekly' } }, { id: 'gpt-5.4', name: 'GPT 5.4' }] },
  { runtime: 'claude_agent_sdk', name: 'Claude Agent SDK', limits: 'not reported', models: [{ id: 'sonnet', name: 'Sonnet', settings: [{ name: 'reasoning_effort', type: 'string', values: ['low', 'high'] }] }] },
] } as AvailableAgentRuntimesReport;
const waiting = (overrides: Partial<PendingRemoteStart> = {}): PendingRemoteStart => ({
  id: 'ps_1', at: '2026-12-15T10:00:00.000Z', node: 'docker', address: '/review_team', target: 'review_team', status: 'WAITING',
  needsLaunch: [
    { address: '/review_team/reviewer', name: 'reviewer', why: 'auto_approve_off', detail: '',
      suggestion: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet', llmConfig: { reasoning_effort: 'high' }, proposedBy: 'model_router', reason: 'Sonnet reviews well.' } },
    { address: '/review_team/writer', name: 'writer', why: 'no_usable_default', detail: 'gpt-5.5 is blocked.',
      suggestion: { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5', llmConfig: null, proposedBy: 'agent_history', reason: null } },
  ],
  startedRunId: null, lastError: null, noticeUndelivered: null, ...overrides,
});

let wrapper: VueWrapper | null = null;
const mountCard = async () => {
  wrapper = mount(DelegationLaunchCard, { props: { pendingStartId: 'ps_1', node: 'docker', agentRunId: 'pm-run' }, attachTo: document.body });
  await flushPromises();
  return wrapper;
};
const get = (id: string) => wrapper!.get(`[data-testid="${id}"]`);
const rows = () => wrapper!.findAll('[data-testid="delegation-launch-row"]');

beforeEach(() => {
  mobile.active = false;
  Object.values(service).forEach((fn) => fn.mockReset());
  service.readPendingRemoteStart.mockResolvedValue(waiting());
  service.readRemoteLaunchOptions.mockResolvedValue({ report: REPORT, error: null });
});
afterEach(() => { wrapper?.unmount(); wrapper = null; vi.useRealTimers(); });

describe('DelegationLaunchCard (autobyteus-771 UC-007, contract § 5 "The delegation card")', () => {
  it('reads its held delegation for the delegating agent and the other node\'s runtimes now; one row per agent with why and the proposal', async () => {
    await mountCard();
    expect(service.readPendingRemoteStart).toHaveBeenCalledWith('pm-run', 'ps_1');
    expect(service.readRemoteLaunchOptions.mock.calls).toEqual([['ps_1'], ['ps_1', 'claude_agent_sdk']]);
    expect(get('delegation-launch-card').attributes('data-status')).toBe('WAITING');
    expect(get('delegation-launch-title').text()).toBe('Choose a runtime for review_team on node docker');
    expect(rows().map((row) => row.attributes('data-address'))).toEqual(['/review_team/reviewer', '/review_team/writer']);
    expect(rows()[0]!.get('[data-testid="delegation-launch-why"]').text()).toBe('Auto-approve is off on docker. Review the suggestion before starting.');
    expect(rows()[0]!.get('[data-testid="delegation-launch-suggestion"]').text()).toBe('Proposed by docker’s Model Router: Sonnet reviews well.');
    expect(rows()[1]!.get('[data-testid="delegation-launch-why"]').text()).toBe('No usable default on docker. gpt-5.5 is blocked.');
    expect(rows()[1]!.get('[data-testid="delegation-launch-suggestion"]').text()).toBe('The model this agent last ran on docker.');
  });

  it('uses the focused peer schema and sends the edited settings, not the original proposal', async () => {
    service.readPendingRemoteStart.mockResolvedValue(waiting({ needsLaunch: [waiting().needsLaunch[0]!] }));
    service.startPendingRemoteStart.mockResolvedValue({ refusal: 'Retry', pendingStart: null });
    await mountCard();
    const card = rows()[0]!.getComponent({ name: 'RunSettingsCard' });
    expect(card.props('peerSchema')).toEqual({ reasoning_effort: { type: 'string', enum: ['low', 'high'] } });
    card.vm.$emit('change', { field: 'thinking', llmConfig: { reasoning_effort: 'low' } });
    await flushPromises();
    await get('delegation-launch-start').trigger('click');
    expect(service.startPendingRemoteStart).toHaveBeenCalledWith('ps_1', [expect.objectContaining({ llmConfig: { reasoning_effort: 'low' } })]);
  });

  it('on a phone shows peer-only models and settings even with no local catalog', async () => {
    mobile.active = true;
    await mountCard();
    const row = rows()[0]!;
    const sheets = row.findAllComponents({ name: 'MobileChoiceSheet' });
    expect(sheets[0]!.props('items').map((item: { id: string }) => item.id)).toEqual(['codex_app_server', 'claude_agent_sdk']);
    expect(sheets[1]!.props('items')).toMatchObject([{ id: 'sonnet' }]);
    expect(row.getComponent({ name: 'MobileModelSettingRows' }).props('schema').reasoning_effort.enum).toEqual(['low', 'high']);
  });

  it('keeps a phone runtime selected while the person is still choosing a model across a poll', async () => {
    vi.useFakeTimers();
    mobile.active = true;
    await mountCard();
    const sheets = rows()[0]!.findAllComponents({ name: 'MobileChoiceSheet' });
    sheets[0]!.vm.$emit('update:modelValue', 'codex_app_server');
    await vi.advanceTimersByTimeAsync(5000);
    await flushPromises();
    expect(sheets[0]!.props('modelValue')).toBe('codex_app_server');
    expect(sheets[1]!.props('items')).toMatchObject([{ id: 'gpt-5.4' }]);
  });

  it('preselects each proposal the other node can run now (never a blocked one); Start waits until every agent has a launch', async () => {
    await mountCard();
    expect(rows()[0]!.get('[data-test="chat-model-trigger"]').text()).toContain('sonnet');
    expect(rows()[1]!.get('[data-test="chat-model-trigger"]').text()).toMatch(/^Choose/);
    expect(get('delegation-launch-start').attributes('disabled')).toBeDefined();
  });

  it('Start sends every chosen launch, the router\'s settings with its kept model; the card shows the run it started', async () => {
    service.startPendingRemoteStart.mockResolvedValue({ refusal: null, pendingStart: waiting({ status: 'STARTED', startedRunId: 'team-run-9' }) });
    await mountCard();
    rows()[1]!.getComponent({ name: 'RunSettingsCard' }).vm.$emit('change', { field: 'model', choice: { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.4' } });
    await flushPromises();
    service.readPendingRemoteStart.mockResolvedValue(waiting({ status: 'STARTED', startedRunId: 'team-run-9' }));
    await get('delegation-launch-start').trigger('click');
    await flushPromises();
    expect(service.startPendingRemoteStart).toHaveBeenCalledExactlyOnceWith('ps_1', [
      { address: '/review_team/reviewer', runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet', llmConfig: { reasoning_effort: 'high' } },
      { address: '/review_team/writer', runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.4', llmConfig: null },
    ]);
    expect(get('delegation-launch-card').attributes('data-status')).toBe('STARTED');
    expect(get('delegation-launch-title').text()).toBe('review_team started on node docker: run team-run-9');
    expect(wrapper!.find('[data-testid="delegation-launch-start"]').exists()).toBe(false);
  });

  it('refreshes peer options after refusal and drops a now-unavailable model before retrying', async () => {
    const initial = waiting({ needsLaunch: [waiting().needsLaunch[0]!] });
    service.readPendingRemoteStart.mockResolvedValue(initial);
    await mountCard();
    const refused = { ...initial, lastError: 'Sonnet is blocked.' };
    service.startPendingRemoteStart.mockResolvedValue({ refusal: null, pendingStart: refused });
    service.readPendingRemoteStart.mockResolvedValue(refused);
    service.readRemoteLaunchOptions.mockResolvedValue({ report: { ...REPORT, agentRuntimes: [REPORT.agentRuntimes[0]] }, error: null });
    await get('delegation-launch-start').trigger('click');
    await flushPromises();
    expect(get('delegation-launch-error').text()).toBe('Sonnet is blocked.');
    expect(rows()[0]!.get('[data-test="chat-model-trigger"]').text()).toMatch(/^Choose/);
    expect(get('delegation-launch-start').attributes('disabled')).toBeDefined();
    expect(service.readRemoteLaunchOptions.mock.calls.filter(call => call.length === 1)).toHaveLength(2);
  });

  it('a refused Start keeps the card waiting with the other node\'s words; a second screen\'s action is said, nothing changes', async () => {
    service.readPendingRemoteStart.mockResolvedValue(waiting({ needsLaunch: [waiting().needsLaunch[0]!] }));
    service.startPendingRemoteStart.mockResolvedValueOnce({ refusal: null, pendingStart: waiting({ needsLaunch: [waiting().needsLaunch[0]!],
      lastError: 'Node "docker" refused: sonnet is blocked until 12:00.' }) });
    await mountCard();
    await get('delegation-launch-start').trigger('click');
    await flushPromises();
    expect(get('delegation-launch-card').attributes('data-status')).toBe('WAITING');
    service.startPendingRemoteStart.mockResolvedValueOnce({ refusal: 'It is already starting.', pendingStart: null });
    await get('delegation-launch-start').trigger('click');
    await flushPromises();
    expect(get('delegation-launch-refusal').text()).toBe('It is already starting.');
  });

  it('Cancel ends it: nothing starts; a notice that could not reach the delegating agent is said on the card', async () => {
    const cancelled = waiting({ status: 'CANCELLED', noticeUndelivered: 'the delegating run no longer exists' });
    service.cancelPendingRemoteStart.mockResolvedValue({ refusal: null, pendingStart: cancelled });
    await mountCard();
    service.readPendingRemoteStart.mockResolvedValue(cancelled);
    await get('delegation-launch-cancel').trigger('click');
    await flushPromises();
    expect(service.cancelPendingRemoteStart).toHaveBeenCalledExactlyOnceWith('ps_1');
    expect(get('delegation-launch-title').text()).toBe('Delegation of review_team to node docker cancelled');
    expect(get('delegation-launch-notice-undelivered').text()).toBe('The delegating agent could not be told: the delegating run no longer exists');
    expect(rows()).toHaveLength(0);
  });

  it('the other node\'s runtimes cannot be read: its words, and Start stays unavailable', async () => {
    service.readRemoteLaunchOptions.mockResolvedValue({ report: null, error: 'Node "docker" did not answer in time.' });
    await mountCard();
    expect(get('delegation-launch-options-error').text()).toBe('What docker can run could not be read: Node "docker" did not answer in time.');
    expect(get('delegation-launch-start').attributes('disabled')).toBeDefined();
  });

  it('a waiting card reads again every 5 s (another screen may act first) and stops once it ended', async () => {
    vi.useFakeTimers();
    await mountCard();
    expect(service.readPendingRemoteStart).toHaveBeenCalledTimes(1);
    service.readPendingRemoteStart.mockResolvedValue(waiting({ status: 'STARTED', startedRunId: 'team-run-9' }));
    await vi.advanceTimersByTimeAsync(5000);
    await flushPromises();
    expect(get('delegation-launch-card').attributes('data-status')).toBe('STARTED');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(service.readPendingRemoteStart).toHaveBeenCalledTimes(2);
  });

  it('a held start this node no longer has: says so', async () => {
    service.readPendingRemoteStart.mockResolvedValue(null);
    await mountCard();
    expect(get('delegation-launch-gone').text()).toBe('This delegation is no longer waiting.');
  });
});
