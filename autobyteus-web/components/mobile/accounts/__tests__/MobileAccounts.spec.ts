// autobyteus-902 (UC-001, 002, 005, 006): the phone's Accounts screen: what each line says of an account, the question
// before a switch, the notes after it, and the states of the screen. The reading and the switch itself are
// `useMobileAccounts`' (its own spec); this stand-in of its return shows one state at a time.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, mount } from '@vue/test-utils';
import { computed, nextTick, reactive, ref } from 'vue';
import MobileAccounts from '../MobileAccounts.vue';
import type { MobileAccountsLink, MobilePendingSwitch, MobileSwitchNote, useMobileAccounts } from '~/composables/mobile/useMobileAccounts';
import type { RuntimeAccountsStatus } from '~/types/agentRuntimes';

enableAutoUnmount(afterEach);

type Account = RuntimeAccountsStatus['accounts'][number];
const account = (id: string, input: Partial<Account> = {}) => ({
  id, active: false, state: 'SIGNED_IN', email: `${id}@example.test`, organization: null, ...input,
}) as Account;
const runtime = (runtimeKind: string, accounts: Account[], input: Partial<RuntimeAccountsStatus> = {}) => ({
  runtimeKind, installed: true, accountsMode: 'SEVERAL', accounts, runningAgentCount: 0, operation: null,
  checkInProgress: false, checkedAt: '2026-12-22T09:00:00.000Z', accountChangeInProgress: false, ...input,
}) as RuntimeAccountsStatus;
const codex = (accounts = [account('ada', { active: true }), account('ben')], input: Partial<RuntimeAccountsStatus> = {}) =>
  runtime('codex_app_server', accounts, input);
const claude = (accounts = [account('cleo', { active: true }), account('dan')], input: Partial<RuntimeAccountsStatus> = {}) =>
  runtime('claude_agent_sdk', accounts, input);

const show = (input: {
  runtimes?: RuntimeAccountsStatus[]; link?: MobileAccountsLink; checking?: boolean; accessOff?: boolean; inPane?: boolean;
  pending?: Record<string, MobilePendingSwitch>; notes?: Record<string, MobileSwitchNote>;
} = {}) => {
  const state = {
    runtimes: ref(input.runtimes ?? [codex(), claude()]), link: ref<MobileAccountsLink>(input.link ?? 'ready'),
    checking: ref(input.checking ?? false), pending: ref(input.pending ?? {}), notes: reactive(input.notes ?? {}),
    check: vi.fn(), switchTo: vi.fn(),
  };
  const wrapper = mount(MobileAccounts, {
    props: {
      accounts: { ...state, runtimes: computed(() => state.runtimes.value) } as unknown as ReturnType<typeof useMobileAccounts>,
      nodeName: 'Office Mac', accessOff: input.accessOff ?? false, inPane: input.inPane ?? false,
    },
    attachTo: document.body,
  });
  return { wrapper, state };
};

const section = (wrapper: ReturnType<typeof show>['wrapper'], kind: string) => wrapper.get(`[data-testid="mobile-accounts-${kind}"]`);
/** What a line reads, its pieces separated: every text node of it. */
const words = (node: Node): string => (node.nodeType === Node.TEXT_NODE ? node.textContent!.trim()
  : [...node.childNodes].map(words).filter(Boolean).join(' '));
const lines = (wrapper: ReturnType<typeof show>['wrapper'], kind: string) => section(wrapper, kind).findAll('li').map((line) => words(line.element));
const switches = (wrapper: ReturnType<typeof show>['wrapper']) => wrapper.findAll('[data-testid="mobile-account-switch"]')
  .map((button) => button.attributes('aria-label'));
const inSheet = (testid: string) => document.querySelector<HTMLElement>(`[data-testid="${testid}"]`);
const sheetText = () => inSheet('mobile-switch-confirm')?.textContent?.replace(/\s+/g, ' ').trim() ?? null;

describe('MobileAccounts: the list', () => {
  it('shows each runtime with its accounts; Switch only on a signed-in account that is not in use, as one button', () => {
    const { wrapper } = show({ runtimes: [codex([account('ada', { active: true }), account('ben'), account('eve', { state: 'SIGNED_OUT' }),
      account('fay', { state: 'UNKNOWN' })])] });
    expect(wrapper.get('[data-testid="mobile-screen-title"]').text()).toBe('Accounts');
    expect(wrapper.get('[data-testid="mobile-accounts-node"]').text()).toBe('Office Mac');
    expect(section(wrapper, 'codex_app_server').get('h2').text()).toBe('Codex App Server');
    expect(lines(wrapper, 'codex_app_server')).toEqual([
      'In use: ada@example.test', 'ben@example.test Switch', 'eve@example.test Not signed in', 'fay@example.test Couldn\'t check',
    ]);
    expect(switches(wrapper)).toEqual(['Switch Codex App Server to ben@example.test']);
    const used = section(wrapper, 'codex_app_server').findAll('li')[0]!;
    expect(used.attributes('data-active')).toBe('true');
    expect(used.html()).toContain('text-green-700');
    expect(wrapper.get('[data-testid="mobile-accounts-on-computer"]').text()).toBe('Sign in and add accounts in AutoByteus on your computer.');
  });

  it('tells two accounts with one email apart by organization, and says where an email is unknown', () => {
    const { wrapper } = show({ runtimes: [codex([
      account('one', { active: true, email: 'sam@example.test', organization: 'Northwind' }),
      account('two', { email: 'sam@example.test', organization: 'Contoso' }),
      account('three', { email: null }),
    ])] });
    expect(lines(wrapper, 'codex_app_server')).toEqual([
      'In use: sam@example.test · Northwind', 'sam@example.test · Contoso Switch', 'Email unknown Switch',
    ]);
    expect(switches(wrapper)).toEqual(['Switch Codex App Server to sam@example.test (Contoso)', 'Switch Codex App Server to this account']);
  });

  it('says "Not signed in" alone for a runtime never signed in, and "Signing in…" under an account signing in on the computer', () => {
    const { wrapper } = show({ runtimes: [
      codex([account('own', { active: true, email: null, state: 'SIGNED_OUT' })]),
      claude([account('cleo', { active: true }), account('dan')], { operation: { kind: 'SIGN_IN', state: 'RUNNING', accountId: 'dan' } }),
    ] });
    expect(lines(wrapper, 'codex_app_server')).toEqual(['Not signed in']);
    expect(section(wrapper, 'codex_app_server').html()).not.toContain('amber');
    expect(lines(wrapper, 'claude_agent_sdk')).toEqual(['In use: cleo@example.test', 'dan@example.test Signing in…']);
    expect(switches(wrapper)).toEqual([]);
  });

  it('while the node just started, keeps the known emails, the one in use dark, and says "Checking…" where Switch will stand', () => {
    const unchecked = { installed: false, checkedAt: null };
    const { wrapper } = show({ runtimes: [
      codex([account('ada', { active: true, state: 'NOT_APPLICABLE' }), account('ben', { state: 'NOT_APPLICABLE' })], unchecked),
      claude([account('own', { active: true, email: null, state: 'CHECKING' })]),
    ] });
    expect(lines(wrapper, 'codex_app_server')).toEqual(['In use: ada@example.test', 'ben@example.test Checking…']);
    expect(section(wrapper, 'codex_app_server').html()).not.toContain('text-green-700');
    expect(section(wrapper, 'claude_agent_sdk').get('[role="status"]').text()).toBe('Checking…');
    expect(switches(wrapper)).toEqual([]);
  });

  it('shows one line in the desktop\'s words where a runtime has no account lines; a relayed node has no closing line', () => {
    const own = (state: Account['state']) => [account('default', { active: true, email: null, state })];
    const unreadable = show({ runtimes: [codex([], { accountsMode: 'UNREADABLE' })] }).wrapper;
    expect(section(unreadable, 'codex_app_server').text()).toBe('Codex App ServerCouldn\'t check');
    const none = show({ runtimes: [codex(own('NOT_APPLICABLE'))] }).wrapper;
    expect(section(none, 'codex_app_server').get('.sr-only').text()).toBe('Not applicable');
    expect(section(none, 'codex_app_server').text()).toContain('–');
    const relayed = show({ runtimes: [
      codex(own('SIGNED_IN'), { accountsMode: 'STATE_ONLY' }), claude(own('SIGNED_OUT'), { accountsMode: 'STATE_ONLY' }),
      runtime('grok_build', own('UNKNOWN'), { accountsMode: 'STATE_ONLY' }),
    ] }).wrapper;
    expect(['codex_app_server', 'claude_agent_sdk', 'grok_build'].map((kind) => section(relayed, kind).get('p').text()))
      .toEqual(['Signed in', 'Not signed in', 'Sign-in unknown']);
    expect(relayed.find('[data-testid="mobile-accounts-on-computer"]').exists()).toBe(false);
  });
});

describe('MobileAccounts: a switch', () => {
  const ask = async (running: number) => {
    const shown = show({ runtimes: [codex(undefined, { runningAgentCount: running })] });
    await shown.wrapper.get('[data-testid="mobile-account-switch"]').trigger('click');
    await nextTick();
    return shown;
  };

  it('asks first, naming the node and how many running agents will stop, with Cancel focused', async () => {
    const { state } = await ask(2);
    expect(sheetText()).toBe('Switch Codex App Server to ben@example.test?All its agents on Office Mac will use it.'
      + '2 running agents will stop. Those that are working or reached the usage limit continue by themselves.CancelSwitch');
    expect(document.activeElement).toBe(inSheet('mobile-switch-cancel'));
    expect(state.switchTo).not.toHaveBeenCalled();
  });

  it.each([[1, '1 running agent will stop. If it is working or reached the usage limit, it continues by itself.'], [0, null]])('says the right thing for %i running', async (running, line) => {
    await ask(running);
    expect(inSheet('mobile-switch-running')?.textContent?.trim() ?? null).toBe(line);
  });

  it('switches on Switch only; Cancel, Escape and a tap outside change nothing', async () => {
    const { wrapper, state } = await ask(0);
    const reopen = async () => { await wrapper.get('[data-testid="mobile-account-switch"]').trigger('click'); await nextTick(); };
    inSheet('mobile-switch-cancel')!.click();
    await nextTick();
    expect(sheetText()).toBeNull();
    await reopen();
    inSheet('mobile-switch-cancel')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    expect(sheetText()).toBeNull();
    await reopen();
    inSheet('mobile-switch-confirm')!.click();
    await nextTick();
    expect(sheetText()).toBeNull();
    expect(state.switchTo).not.toHaveBeenCalled();
    await reopen();
    inSheet('mobile-switch-yes')!.click();
    await nextTick();
    expect(sheetText()).toBeNull();
    expect(state.switchTo.mock.calls).toEqual([['codex_app_server', 'ben']]);
  });

  it('the question goes away when the node can no longer be reached', async () => {
    const { state } = await ask(0);
    state.link.value = 'unreachable';
    await nextTick();
    expect(sheetText()).toBeNull();
    state.link.value = 'ready';
    await nextTick();
    expect(sheetText()).toBeNull();
  });

  it('shows "Switching…" on the chosen line, without Switch on that runtime only', () => {
    const { wrapper } = show({ pending: { codex_app_server: { accountId: 'ben', who: { email: 'ben@example.test', organization: null }, lost: false } } });
    expect(lines(wrapper, 'codex_app_server')).toEqual(['In use: ada@example.test', 'ben@example.test Switching…']);
    expect(switches(wrapper)).toEqual(['Switch Claude Agent SDK to dan@example.test']);
  });

  it('after a lost answer, turns the runtime\'s lines neutral and claims nothing', () => {
    const { wrapper } = show({ runtimes: [codex()], pending: { codex_app_server: { accountId: 'ben', who: { email: 'ben@example.test', organization: null }, lost: true } } });
    expect(lines(wrapper, 'codex_app_server')).toEqual(['ada@example.test', 'ben@example.test']);
    expect(section(wrapper, 'codex_app_server').html()).not.toContain('green');
    expect(wrapper.get('[data-testid="mobile-accounts-note-codex_app_server"]').text()).toBe('The connection was lost. Checking which account is in use…');
    expect(switches(wrapper)).toEqual([]);
  });

  const who = (email: string) => ({ email, organization: null });
  const [ada, ben] = [who('ada@example.test'), who('ben@example.test')];
  const switched = 'Agents now use ben@example.test. Those that were working or had reached the usage limit continue by themselves.';
  it.each<[string, MobileSwitchNote, string[]]>([
    ['switched', { kind: 'switched', who: ben, from: ada, notStopped: 0 }, [switched]],
    ['one not stopped', { kind: 'switched', who: ben, from: ada, notStopped: 1 }, [switched, '1 agent could not be stopped and still uses ada@example.test. Stop it, then continue.']],
    ['two not stopped', { kind: 'switched', who: ben, from: ada, notStopped: 2 }, [switched, '2 agents could not be stopped and still use ada@example.test. Stop them, then continue.']],
    ['a lost answer, another in use', { kind: 'answerLost', active: ada }, ['The connection was lost. Agents use ada@example.test now.']],
    ['signed out', { kind: 'ended', who: ben }, ['ben@example.test was signed out. Sign in on your computer to use it.']],
    ['not checked', { kind: 'unread', who: ben, active: ada }, ['Couldn\'t check ben@example.test. Agents still use ada@example.test.']],
    ['busy', { kind: 'busy' }, ['Codex App Server is busy with another account change. Try again in a moment.']],
    ['any other failure', { kind: 'failed' }, ['That didn\'t work. Try again.']],
  ])('says what happened: %s', (_name, note, expected) => {
    const { wrapper } = show({ runtimes: [codex()], notes: { codex_app_server: note } });
    expect(wrapper.findAll('[data-testid="mobile-accounts-note-codex_app_server"] p').map((line) => line.text())).toEqual(expected);
  });

  it('adds the MCP sentence after a Claude Agent SDK switch', () => {
    const { wrapper } = show({ runtimes: [claude()], notes: { claude_agent_sdk: { kind: 'switched', who: ben, from: ada, notStopped: 0 } } });
    expect(wrapper.findAll('[data-testid="mobile-accounts-note-claude_agent_sdk"] p').map((line) => line.text())).toEqual([
      'Agents now use ben@example.test. Those that were working or had reached the usage limit continue by themselves.',
      'MCP servers you added in Claude Code stay with ada@example.test.',
    ]);
  });
});

describe('MobileAccounts: the screen', () => {
  it('shows grey bars while loading, without a list or Check again', () => {
    const { wrapper } = show({ link: 'loading', runtimes: [] });
    expect(wrapper.get('[data-testid="mobile-accounts-loading"]').attributes('aria-label')).toBe('Loading accounts');
    expect(wrapper.find('[data-testid="mobile-accounts-list"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="mobile-accounts-check"]').exists()).toBe(false);
  });

  it('checks again on the bar\'s button, which turns while a check runs', async () => {
    const { wrapper, state } = show();
    const button = wrapper.get('[data-testid="mobile-accounts-check"]');
    expect(button.attributes('aria-label')).toBe('Check again');
    await button.trigger('click');
    expect(state.check).toHaveBeenCalledTimes(1);
    state.checking.value = true;
    await nextTick();
    expect(button.attributes('aria-label')).toBe('Checking…');
    expect(button.html()).toContain('animate-spin');
  });

  it('says that the node can\'t be reached, what isn\'t known yet, and tries again on Retry', async () => {
    const { wrapper, state } = show({ link: 'unreachable', runtimes: [codex()], pending: { codex_app_server: { accountId: 'ben', who: { email: 'ben@example.test', organization: null }, lost: true } } });
    const panel = wrapper.get('[data-testid="mobile-accounts-unreachable"]');
    expect(panel.findAll('p').map((line) => line.text())).toEqual([
      'Can’t reach Office Mac.', 'It isn’t known yet whether Codex App Server switched to ben@example.test. You’ll see it here when Office Mac answers.',
    ]);
    expect(wrapper.find('[data-testid="mobile-accounts-list"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="mobile-accounts-check"]').exists()).toBe(false);
    await wrapper.get('[data-testid="mobile-accounts-retry"]').trigger('click');
    expect(state.check).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('retry')).toHaveLength(1);
    state.checking.value = true;
    await nextTick();
    expect(wrapper.get('[data-testid="mobile-accounts-retry"]').text()).toBe('Checking…');
    expect(wrapper.get('[data-testid="mobile-accounts-retry"]').attributes('disabled')).toBeDefined();
  });

  it('says that Phone access is off where that is the reason', () => {
    const { wrapper } = show({ link: 'unreachable', accessOff: true });
    expect(wrapper.get('[data-testid="mobile-accounts-unreachable"] p').text()).toBe('Office Mac is reachable, but Phone access is off.');
  });

  it('goes back with ←; in the tablet\'s right pane there is none', async () => {
    const phone = show().wrapper;
    await phone.get('[data-testid="mobile-screen-back"]').trigger('click');
    expect(phone.emitted('back')).toHaveLength(1);
    expect(show({ inPane: true }).wrapper.find('[data-testid="mobile-screen-back"]').exists()).toBe(false);
  });
});
