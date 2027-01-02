import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { reactive } from 'vue';
import type { TurnFailureSegment } from '~/types/segments';

const active = reactive({
  activeAgentContext: { config: { agentDefinitionId: 'agent-def-1' }, state: { conversation: { messages: [{}, {}] } } } as unknown,
  canContinue: true,
  activeRunRoot: { kind: 'agent_team', runId: 'team-1' } as unknown,
  continueFailedTurnOf: vi.fn(async (_card: TurnFailureSegment, _switchTo: unknown) => undefined),
  canContinueFailedTurn(_runId: string) { return this.canContinue; },
});
vi.mock('~/stores/activeContextStore', () => ({ useActiveContextStore: () => active }));
const identities = vi.hoisted(() => vi.fn(async () => [] as unknown[]));
const lines = [
  { email: 'first@example.test', active: false, identityId: 'default', signedOut: true },
  { email: 'next@example.test', active: true, identityId: 'work-uuid', signedOut: false },
];
vi.mock('~/services/runContinuation/nodeAccountIdentities', async original => ({
  ...await original<typeof import('~/services/runContinuation/nodeAccountIdentities')>(), readAccountIdentities: identities,
}));
const reading = vi.hoisted(() => vi.fn());
vi.mock('~/composables/chat/useChatModelCatalog', async original => ({
  ...await original<typeof import('~/composables/chat/useChatModelCatalog')>(),
  useChatModelCatalog: () => ({ ensureCatalog: vi.fn(), schemaFor: () => null, modelLabel: (_: string, id: string) => id }),
}));
const suggestion = vi.hoisted(() => vi.fn());
vi.mock('~/services/runContinuation/switchProposalReading', () => ({ readSwitchProposal: suggestion }));
vi.mock('~/services/runContinuation/nodeRuntimeReading', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/services/runContinuation/nodeRuntimeReading')>()), readNodeRuntimes: reading,
}));
/** The paired phone (autobyteus-902), in the phone build and in `/mobile` alike. */
const phone = vi.hoisted(() => ({ on: false }));
vi.mock('~/utils/remoteAccess/mobileRuntime', async (original) => ({
  ...await original<typeof import('~/utils/remoteAccess/mobileRuntime')>(), isMobileRemoteAccessRuntime: () => phone.on,
}));

import { createMobileTestRouter } from '~/composables/mobile/__tests__/mobileTestRouter';
import { forgetNodeRuntimeReading } from '~/services/runContinuation/nodeRuntimeReading';
import { applySwitchProposal } from '~/services/runContinuation/switchProposalState';
import TurnFailureSegmentCard from '../TurnFailureSegment.vue';

// A card reads again whenever the node's readings are forgotten, so none may outlive its test.
enableAutoUnmount(afterEach);

const segment = (overrides: Partial<TurnFailureSegment> = {}): TurnFailureSegment => reactive({
  type: 'turn_failure', turnId: 't1', code: 'CODEX_USAGE_LIMIT', message: 'You have hit your usage limit. Try again at 12:50 PM.', errorKind: 'usage_limit',
  runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5', pending: null, refusal: null, continued: false, ...overrides,
}) as TurnFailureSegment;
const mountCard = (card: TurnFailureSegment, messageIndex = 1) => mount(TurnFailureSegmentCard, { props: { segment: card, runId: 'run-1', messageIndex } });
const REPORT = { checkedAt: 'x', agentRuntimes: [
  { runtime: 'codex_app_server', name: 'Codex', limits: 'not reported', models: [{ id: 'gpt-5.5', name: 'GPT', blocked: { until: '2026-12-10T12:50:00.000Z', by: 'Weekly' } }] },
  { runtime: 'claude_agent_sdk', name: 'Claude', limits: 'not reported', models: [{ id: 'sonnet', name: 'Sonnet' }] },
] };

beforeEach(() => {
  phone.on = false;
  active.canContinue = true;
  active.activeAgentContext = { config: { agentDefinitionId: 'agent-def-1' }, state: { conversation: { messages: [{}, {}] } } };
  suggestion.mockReset();
  suggestion.mockResolvedValue({ revision: 0, status: 'ready', askMsLeft: null, proposal: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet', llmConfig: null },
    proposedBy: 'agent_history', reason: null, routerFailure: null });
  active.continueFailedTurnOf.mockClear();
  reading.mockReset();
  reading.mockResolvedValue(REPORT);
});

it('names the organization when its key was removed and offers re-entry', () => {
  const wrapper = mountCard(segment({
    errorKind: null, code: 'LLM_PROVIDER_ERROR',
    keyProblem: { problem: 'KEY_REMOVED', keyring: 'provider.openai.api-key', label: 'Work', vault: null },
  }));
  expect(wrapper.text()).toContain('The key of OpenAI “Work” was removed');
  expect(wrapper.text()).toContain('Enter a new key or choose another one in the Key Vault');
});

it('names the refused key, its provider and its vault and offers the way to repair it', () => {
  const wrapper = mountCard(segment({
    errorKind: null, code: 'LLM_PROVIDER_ERROR', message: 'Key rejected',
    keyProblem: { problem: 'KEY_REJECTED_BY_PROVIDER', keyring: 'provider.openai.api-key', label: 'Work', vault: null },
  }));
  expect(wrapper.text()).toContain('OpenAI refused the key of “Work”');
  expect(wrapper.get('[data-testid="turn-failure-open-vault"]').text()).toBe('Open Key Vault');
  expect(wrapper.get('details').text()).toContain('Key rejected');
});

describe('the one proposal read per open failure (DS-009)', () => {
  it('keeps the in-flight Team read through equivalent target refreshes, then uses the stored state', async () => {
    const card = segment();
    let finish!: (value: TurnFailureSegment['switchProposal']) => void;
    suggestion.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    const wrapper = mountCard(card);
    active.activeRunRoot = { kind: 'agent_team', runId: 'team-1' };
    await flushPromises();
    expect(suggestion).toHaveBeenCalledExactlyOnceWith(active.activeRunRoot, 'run-1', 't1');
    finish({ status: 'asking', revision: 1, askMsLeft: 60_000, proposal: null, proposedBy: null, reason: null, routerFailure: null });
    await flushPromises();
    expect(wrapper.text()).toContain('Router is choosing a model…');
    active.activeRunRoot = { kind: 'agent_team', runId: 'team-1' };
    await flushPromises();
    expect(suggestion).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('does not read on mount or remount when the stream already populated the card', async () => {
    const card = segment();
    applySwitchProposal(card, { status: 'asking', revision: 1, askMsLeft: 60_000, proposal: null, proposedBy: null, reason: null, routerFailure: null });
    mountCard(card).unmount();
    const wrapper = mountCard(card);
    await flushPromises();
    expect(wrapper.text()).toContain('Router is choosing a model…');
    expect(suggestion).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('reads when an open error is classified as a usage limit, not before', async () => {
    const card = segment({ errorKind: null });
    const wrapper = mountCard(card);
    await flushPromises();
    expect(suggestion).not.toHaveBeenCalled();
    card.errorKind = 'usage_limit';
    await flushPromises();
    expect(suggestion).toHaveBeenCalledExactlyOnceWith(active.activeRunRoot, 'run-1', 't1');
    wrapper.unmount();
  });

  it('keeps the history pick for other errors, fetching it only on opening Switch model (UC-012)', async () => {
    const card = segment({ errorKind: null });
    const wrapper = mountCard(card);
    await flushPromises();
    expect(suggestion).not.toHaveBeenCalled();
    await wrapper.get('[data-testid="turn-failure-switch"]').trigger('click');
    await flushPromises();
    expect(suggestion).toHaveBeenCalledExactlyOnceWith(active.activeRunRoot, 'run-1', 't1');
    expect(card.switchProposal?.proposedBy).toBe('agent_history');
    expect(wrapper.find('[data-testid="turn-failure-router"]').exists()).toBe(false);
    await wrapper.get('[data-testid="turn-failure-picker-submit"]').trigger('click');
    expect(active.continueFailedTurnOf).toHaveBeenCalledWith(card, { llmConfig: null, runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet' });
    wrapper.unmount();
  });
});

describe('one settling read if the final stream update is missing (AC-030)', () => {
  const asking = { status: 'asking' as const, askMsLeft: 500, revision: 1, proposal: null,
    proposedBy: null, reason: null, routerFailure: null };
  const ready = { ...asking, status: 'ready' as const, askMsLeft: null, revision: 2 };
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('settles an early snapshot with history on a revision tie, without showing a clock', async () => {
    suggestion.mockResolvedValueOnce({ ...asking, revision: 0 });
    const card = segment();
    const wrapper = mountCard(card);
    await vi.advanceTimersByTimeAsync(3499);
    expect(suggestion).toHaveBeenCalledTimes(1);
    expect(wrapper.get('[data-testid="turn-failure-router"]').text()).toBe('Router is choosing a model…');
    await vi.advanceTimersByTimeAsync(1);
    expect(suggestion).toHaveBeenCalledTimes(2);
    expect(card.switchProposal).toMatchObject({ status: 'ready', proposedBy: 'agent_history' });
    expect(wrapper.find('[data-testid="turn-failure-router"]').exists()).toBe(false);
    expect(applySwitchProposal(card, { ...asking, revision: 0 })).toBe(false);
    wrapper.unmount();
  });

  it('recovers a lost event after a restart through a single read, even across a remount', async () => {
    const card = segment();
    const base = 1_765_800_000_000_000;
    applySwitchProposal(card, { ...asking, revision: base + 1 });
    suggestion.mockResolvedValueOnce({ ...ready, revision: base + 500_000 });
    const first = mountCard(card);
    await vi.advanceTimersByTimeAsync(2500);
    first.unmount();
    const wrapper = mountCard(card);
    await vi.advanceTimersByTimeAsync(1000);
    expect(suggestion).toHaveBeenCalledExactlyOnceWith(active.activeRunRoot, 'run-1', 't1');
    expect(card.switchProposal?.status).toBe('ready');
    wrapper.unmount();
  });

  it('cancels the timer on ready, a snapshot replacement, continuation or teardown', async () => {
    const cards = Array.from({ length: 4 }, () => segment({ switchProposal: asking }));
    const wrappers = cards.map(card => mountCard(card));
    applySwitchProposal(cards[0]!, ready);
    await wrappers[1]!.setProps({ segment: segment({ switchProposal: ready }) });
    cards[2]!.continued = true;
    wrappers[3]!.unmount();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(suggestion).not.toHaveBeenCalled();
    wrappers.slice(0, 3).forEach(wrapper => wrapper.unmount());
  });

  it('replaces an early timer on a newer asking event and never polls a still-asking answer', async () => {
    const card = segment({ switchProposal: asking });
    suggestion.mockResolvedValueOnce({ ...asking, revision: 3, askMsLeft: 0 });
    const wrapper = mountCard(card);
    await vi.advanceTimersByTimeAsync(2000);
    applySwitchProposal(card, { ...asking, revision: 2 });
    await vi.advanceTimersByTimeAsync(3499);
    expect(suggestion).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(card.switchProposal?.revision).toBe(3);
    wrapper.unmount();
    const again = mountCard(card);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(suggestion).toHaveBeenCalledTimes(1);
    again.unmount();
  });
});

describe('TurnFailureSegment (autobyteus-83 UI spec)', () => {
  it('a usage limit: the runtime\'s name in the title, the reset time when the node\'s reading knows it, the guidance, the runtime\'s message behind a disclosure', async () => {
    const wrapper = mountCard(segment());
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-title"]').text()).toBe('Codex App Server usage limit reached');
    expect(wrapper.get('[data-testid="turn-failure-reset"]').text()).toMatch(/^Resets at /);
    expect(wrapper.get('[data-testid="turn-failure-guidance"]').text()).toBe('Switch the model, or continue after the reset.');
    expect(wrapper.find('[data-testid="turn-failure-message"]').exists()).toBe(false);
    expect(wrapper.get('details summary').text()).toBe('Show the runtime’s message');
    expect(wrapper.get('details code').text()).toContain('You have hit your usage limit');
  });

  it('a usage limit the node cannot date: no reset line, and "continue later"', async () => {
    reading.mockResolvedValue(null);
    const wrapper = mountCard(segment());
    await flushPromises();
    expect(wrapper.find('[data-testid="turn-failure-reset"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="turn-failure-guidance"]').text()).toBe('Switch the model, or continue later.');
  });

  it('any other failure: "An Error Occurred", the runtime\'s message, and its own guidance; the node is not asked', async () => {
    const wrapper = mountCard(segment({ errorKind: null, message: 'The provider rejected the request.' }));
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-title"]').text()).toBe('An Error Occurred');
    expect(wrapper.get('[data-testid="turn-failure-message"]').text()).toBe('The provider rejected the request.');
    expect(wrapper.get('[data-testid="turn-failure-guidance"]').text()).toBe('Continue to try again, or switch the model.');
    expect(wrapper.find('details').exists()).toBe(false);
    expect(reading).not.toHaveBeenCalled();
  });

  it('the latest failed turn offers Continue, as a real button with its own name; one click asks the shown run', async () => {
    const card = segment();
    const wrapper = mountCard(card);
    const button = wrapper.get('[data-testid="turn-failure-continue"]');
    expect(button.text()).toBe('Continue');
    expect(button.attributes('aria-label')).toBe('Continue the failed turn');
    await button.trigger('click');
    expect(active.continueFailedTurnOf).toHaveBeenCalledExactlyOnceWith(card, null);
  });

  it('an older card keeps its text and has no buttons; so does a card whose continue was taken, and a run that takes no Continue', () => {
    expect(mountCard(segment(), 0).find('[data-testid="turn-failure-actions"]').exists()).toBe(false);
    expect(mountCard(segment({ continued: true })).find('[data-testid="turn-failure-actions"]').exists()).toBe(false);
    active.canContinue = false;
    const wrapper = mountCard(segment());
    expect(wrapper.find('[data-testid="turn-failure-actions"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="turn-failure-title"]').text()).toContain('usage limit reached');
  });

  it('while a Continue is pending the button is disabled, busy, and reads "Continuing…"', () => {
    const wrapper = mountCard(segment({ pending: 'continue' }));
    const button = wrapper.get('[data-testid="turn-failure-continue"]');
    expect(button.attributes('disabled')).toBeDefined();
    expect(button.attributes('aria-busy')).toBe('true');
    expect(button.text()).toBe('Continuing…');
  });

  it.each([
    ['already_continued', null, 'Already continued.'],
    ['not_continuable', null, 'This turn can no longer be continued.'],
    ['already_switched', null, 'The run was switched to another model in the meantime. Nothing changed.'],
    ['switch_refused', 'gpt-x is not available.', 'Couldn’t switch: gpt-x is not available. Nothing changed.'],
    ['switched_not_continued', null, 'The run was switched, but it could not be continued. Use Continue.'],
    ['not_accepted', null, 'Couldn’t continue. Nothing changed; try again.'],
  ] as const)('a refusal (%s) is one line on the card, announced politely', (outcome, reason, text) => {
    const wrapper = mountCard(segment({ refusal: { outcome, reason } }));
    const line = wrapper.get('[data-testid="turn-failure-refusal"]');
    expect(line.text()).toBe(text);
    expect(line.attributes('role')).toBe('status');
  });

  it('the latest failed turn offers Switch model beside Continue, as a real button with its own name; the form is closed until it is clicked', () => {
    const wrapper = mountCard(segment());
    const button = wrapper.get('[data-testid="turn-failure-switch"]');
    expect(button.text()).toBe('Switch model');
    expect(button.attributes('aria-label')).toBe('Switch model and continue');
    expect(button.attributes('aria-expanded')).toBe('false');
    expect(wrapper.find('[data-testid="turn-failure-picker"]').exists()).toBe(false);
    expect(wrapper.findAll('[data-testid="turn-failure-actions"] button').map((item) => item.text())).toEqual(['Continue', 'Switch model']);
  });

  it('Switch model opens the form under the buttons (the conversation\'s root, the run and the turn are what the node is asked about); a second click closes it', async () => {
    const wrapper = mountCard(segment());
    await wrapper.get('[data-testid="turn-failure-switch"]').trigger('click');
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-switch"]').attributes('aria-expanded')).toBe('true');
    expect(wrapper.find('[data-testid="turn-failure-picker"]').exists()).toBe(true);
    expect(suggestion).toHaveBeenCalledExactlyOnceWith({ kind: 'agent_team', runId: 'team-1' }, 'run-1', 't1');
    await wrapper.get('[data-testid="turn-failure-switch"]').trigger('click');
    expect(wrapper.find('[data-testid="turn-failure-picker"]').exists()).toBe(false);
  });

  it('Switch and continue sends the picked model once, through the shown run; Cancel closes the form and sends nothing', async () => {
    const card = segment();
    const wrapper = mountCard(card);
    await wrapper.get('[data-testid="turn-failure-switch"]').trigger('click');
    await flushPromises();
    await wrapper.get('[data-testid="turn-failure-picker-cancel"]').trigger('click');
    expect(wrapper.find('[data-testid="turn-failure-picker"]').exists()).toBe(false);
    expect(active.continueFailedTurnOf).not.toHaveBeenCalled();
    await wrapper.get('[data-testid="turn-failure-switch"]').trigger('click');
    await flushPromises();
    await wrapper.get('[data-testid="turn-failure-picker-submit"]').trigger('click');
    expect(active.continueFailedTurnOf).toHaveBeenCalledExactlyOnceWith(card, { llmConfig: null, runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet' });
  });

  it('while a switch is pending both buttons are disabled and the form says "Switching…"; a refusal is one line on the card and the form stays open (TR-008)', async () => {
    const card = segment();
    const wrapper = mountCard(card);
    await wrapper.get('[data-testid="turn-failure-switch"]').trigger('click');
    await flushPromises();
    card.pending = 'switch';
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-continue"]').attributes('disabled')).toBeDefined();
    expect(wrapper.get('[data-testid="turn-failure-switch"]').attributes('disabled')).toBeDefined();
    expect(wrapper.get('[data-testid="turn-failure-picker-submit"]').text()).toBe('Switching…');
    card.pending = null;
    card.refusal = { outcome: 'switch_refused', reason: 'the model is not available.' };
    await flushPromises();
    expect(wrapper.find('[data-testid="turn-failure-picker"]').exists()).toBe(true);
    expect(wrapper.get('[data-testid="turn-failure-refusal"]').text()).toBe('Couldn’t switch: the model is not available. Nothing changed.');
    // the user can pick another model, Cancel, or Continue: both card buttons are enabled again, and the form's submit says what it does
    expect(wrapper.get('[data-testid="turn-failure-continue"]').attributes('disabled')).toBeUndefined();
    expect(wrapper.get('[data-testid="turn-failure-switch"]').attributes('disabled')).toBeUndefined();
    expect(wrapper.get('[data-testid="turn-failure-picker-submit"]').text()).not.toBe('Switching…');
    await wrapper.get('[data-testid="turn-failure-picker-submit"]').trigger('click');
    expect(active.continueFailedTurnOf).toHaveBeenCalledOnce();
  });

  it('a refused switch keeps the form until Cancel, and an accepted one closes it with the buttons', async () => {
    const card = segment();
    const wrapper = mountCard(card);
    await wrapper.get('[data-testid="turn-failure-switch"]').trigger('click');
    await flushPromises();
    card.pending = 'switch';
    await flushPromises();
    card.pending = null;
    card.refusal = { outcome: 'switch_refused', reason: 'the model is not available.' };
    await flushPromises();
    await wrapper.get('[data-testid="turn-failure-picker-cancel"]').trigger('click');
    expect(wrapper.find('[data-testid="turn-failure-picker"]').exists()).toBe(false);
    await wrapper.get('[data-testid="turn-failure-switch"]').trigger('click');
    await flushPromises();
    card.pending = 'switch';
    await flushPromises();
    card.pending = null;
    card.refusal = null;
    card.continued = true;
    await flushPromises();
    expect(wrapper.find('[data-testid="turn-failure-picker"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="turn-failure-actions"]').exists()).toBe(false);
  });

  it('the form goes with the buttons: once the failure is continued (here or elsewhere) it is closed', async () => {
    const card = segment();
    const wrapper = mountCard(card);
    await wrapper.get('[data-testid="turn-failure-switch"]').trigger('click');
    await flushPromises();
    card.continued = true;
    await flushPromises();
    expect(wrapper.find('[data-testid="turn-failure-picker"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="turn-failure-actions"]').exists()).toBe(false);
  });

  it('the card is a group named by its title', () => {
    const wrapper = mountCard(segment());
    const group = wrapper.get('[data-testid="turn-failure-card"]');
    expect(group.attributes('role')).toBe('group');
    expect(group.attributes('aria-labelledby')).toBe(wrapper.get('[data-testid="turn-failure-title"]').attributes('id'));
  });
});

it('keeps the highest revision on the open card despite a late snapshot and removes the line on continue', async () => {
  const card = segment();
  const wrapper = mountCard(card);
  const interim = { status: 'asking' as const, revision: 1, askMsLeft: 60_000, proposal: null, proposedBy: null, reason: null, routerFailure: null };
  applySwitchProposal(card, interim);
  await flushPromises();
  expect(wrapper.text()).toContain('Router is choosing a model…');
  expect(suggestion).toHaveBeenCalledExactlyOnceWith(active.activeRunRoot, 'run-1', 't1');
  applySwitchProposal(card, { ...interim, revision: 2, status: 'ready', askMsLeft: null, proposedBy: 'model_router',
    proposal: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet', llmConfig: null }, reason: 'Great for writing.' });
  expect(applySwitchProposal(card, interim)).toBe(false);
  await flushPromises();
  expect(wrapper.text()).toContain('Great for writing.');
  card.continued = true;
  await flushPromises();
  expect(wrapper.text()).not.toContain('Router suggests');
  wrapper.unmount();
});

describe('account-aware failure card', () => {
  beforeEach(() => { identities.mockResolvedValue(lines); });
  it('distinguishes the failed and active organizations when both use the same email', async () => {
    identities.mockResolvedValueOnce([
      { ...lines[0], organization: 'North' },
      { ...lines[1], email: 'first@example.test', organization: 'South' },
    ]);
    const wrapper = mountCard(segment({ errorKind: null, code: 'RUNTIME_NOT_SIGNED_IN', accountIdentityId: 'default' }));
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-account"]').text()).toBe('first@example.test · North');
    expect(wrapper.get('[data-testid="turn-failure-guidance"]').text()).toBe('Agents now use first@example.test · South. Continue to use it.');
  });

  it('names the signed-out identity and guides Continue to the active one', async () => {
    const wrapper = mountCard(segment({ errorKind: null, code: 'RUNTIME_NOT_SIGNED_IN', accountIdentityId: 'default' }));
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-account"]').text()).toBe('first@example.test');
    expect(wrapper.get('[data-testid="turn-failure-guidance"]').text()).toBe('Agents now use next@example.test. Continue to use it.');
    expect(wrapper.get('[data-testid="turn-failure-open-runtimes"]').text()).toBe('Open Agent Runtimes');
    expect(reading).not.toHaveBeenCalled();
  });

  const report = (accountIdentityId: string) => ({ ...REPORT, agentRuntimes: [{ ...REPORT.agentRuntimes[0], accountIdentityId }] });
  it('does not show Work’s reset for a Default failure after Use', async () => {
    reading.mockResolvedValue(report('work'));
    const wrapper = mountCard(segment({ accountIdentityId: 'default' }));
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-reset"]').text()).toBe('first@example.test');
    expect(wrapper.get('[data-testid="turn-failure-guidance"]').text()).toBe('Agents now use next@example.test. Continue to use it.');
    expect(reading).toHaveBeenCalledTimes(2);
  });

  it('retries once for a Work failure after a cached Default reading, never displaying its id', async () => {
    reading.mockResolvedValueOnce(report('default')).mockResolvedValue(report('work-uuid'));
    const wrapper = mountCard(segment({ accountIdentityId: 'work-uuid' }));
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-reset"]').text()).toMatch(/^next@example.test · Resets at /);
    expect(wrapper.text()).not.toContain('work-uuid');
  });
});

// autobyteus-902 (UC-004, UC-007): once another account is in use, Continue uses it; and the phone's way to switch.
describe('the card and another account in use (autobyteus-902)', () => {
  const signedOut = (overrides: Partial<TurnFailureSegment> = {}) =>
    segment({ errorKind: null, code: 'RUNTIME_NOT_SIGNED_IN', accountIdentityId: 'default', ...overrides });
  /** The failed account is still the one in use. */
  const unswitched = [{ ...lines[0]!, active: true }, { ...lines[1]!, active: false }];
  const guidanceOf = (wrapper: ReturnType<typeof mountCard>) => {
    const line = wrapper.find('[data-testid="turn-failure-guidance"]');
    return line.exists() ? line.text() : null;
  };
  beforeEach(() => { identities.mockReset().mockResolvedValue(lines); });

  it.each([['a usage limit', {}], ['a signed-out account', { errorKind: null, code: 'RUNTIME_NOT_SIGNED_IN' }]] as const)(
    '%s: a card with Continue says which account Continue uses; one without says nothing', async (_name, failure) => {
      const card = () => segment({ accountIdentityId: 'default', ...failure });
      const latest = mountCard(card());
      const older = mountCard(card(), 0);
      await flushPromises();
      expect(guidanceOf(latest)).toBe('Agents now use next@example.test. Continue to use it.');
      expect(guidanceOf(older)).toBeNull();
    });

  it('says "another account" where its email is not known', async () => {
    identities.mockResolvedValue([lines[0]!, { ...lines[1]!, email: null }]);
    const wrapper = mountCard(signedOut());
    await flushPromises();
    expect(guidanceOf(wrapper)).toBe('Agents now use another account. Continue to use it.');
  });

  const mountOnPhone = async (card: TurnFailureSegment, messageIndex = 1) => {
    phone.on = true;
    const router = await createMobileTestRouter({ row: 'agent:run-1', screen: 'run' });
    const wrapper = mount(TurnFailureSegmentCard, { props: { segment: card, runId: 'run-1', messageIndex }, global: { plugins: [router] } });
    await flushPromises();
    return { router, wrapper };
  };

  it('on the phone, a signed-out card says where to sign in and opens Accounts over the chat', async () => {
    identities.mockResolvedValue(unswitched);
    const { wrapper, router } = await mountOnPhone(signedOut());
    expect(guidanceOf(wrapper)).toBe('Sign in again on your computer, then continue.');
    expect(wrapper.findAll('[data-testid="turn-failure-actions"] button').map((button) => button.text()))
      .toEqual(['Continue', 'Switch model', 'Open Accounts']);
    await wrapper.get('[data-testid="turn-failure-open-accounts"]').trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ row: 'agent:run-1', screen: 'accounts' });
  });

  it('on the phone, Open Accounts is gone once another account is in use, and on an older card', async () => {
    const switched = await mountOnPhone(signedOut());
    expect(guidanceOf(switched.wrapper)).toBe('Agents now use next@example.test. Continue to use it.');
    expect(switched.wrapper.find('[data-testid="turn-failure-open-accounts"]').exists()).toBe(false);
    identities.mockResolvedValue(unswitched);
    const older = await mountOnPhone(signedOut(), 0);
    expect(guidanceOf(older.wrapper)).toBe('Sign in again on your computer, then continue.');
    expect(older.wrapper.find('[data-testid="turn-failure-open-accounts"]').exists()).toBe(false);
  });

  it('never offers Accounts on a usage-limit card, nor on the desktop', async () => {
    identities.mockResolvedValue(unswitched);
    const limit = await mountOnPhone(segment({ accountIdentityId: 'default' }));
    expect(limit.wrapper.find('[data-testid="turn-failure-open-accounts"]').exists()).toBe(false);
    phone.on = false;
    const desktop = mountCard(signedOut());
    await flushPromises();
    expect(desktop.find('[data-testid="turn-failure-open-accounts"]').exists()).toBe(false);
    expect(desktop.find('[data-testid="turn-failure-open-runtimes"]').exists()).toBe(true);
  });

  it('reads again when the node\'s readings are forgotten, keeping its text until then, also when that reading fails', async () => {
    identities.mockReset().mockResolvedValueOnce(unswitched);
    const wrapper = mountCard(signedOut());
    await flushPromises();
    expect(guidanceOf(wrapper)).toBe('Sign in again, then continue.');
    let answer!: (value: unknown[]) => void;
    identities.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    forgetNodeRuntimeReading();
    await flushPromises();
    expect(wrapper.get('[data-testid="turn-failure-account"]').text()).toBe('first@example.test');
    expect(guidanceOf(wrapper)).toBe('Sign in again, then continue.');
    answer(lines);
    await flushPromises();
    expect(guidanceOf(wrapper)).toBe('Agents now use next@example.test. Continue to use it.');
    identities.mockResolvedValueOnce(null as never);
    forgetNodeRuntimeReading();
    await flushPromises();
    expect(identities).toHaveBeenCalledTimes(3);
    expect(wrapper.get('[data-testid="turn-failure-account"]').text()).toBe('first@example.test');
    expect(guidanceOf(wrapper)).toBe('Agents now use next@example.test. Continue to use it.');
  });

  it('keeps a limit\'s reset time when the node cannot be read again', async () => {
    identities.mockResolvedValue([]);
    const wrapper = mountCard(segment());
    await flushPromises();
    const shown = wrapper.get('[data-testid="turn-failure-reset"]').text();
    expect(shown).toMatch(/^Resets at /);
    reading.mockResolvedValue(null);
    forgetNodeRuntimeReading();
    await flushPromises();
    expect(reading).toHaveBeenCalledTimes(2);
    expect(wrapper.get('[data-testid="turn-failure-reset"]').text()).toBe(shown);
  });
});
