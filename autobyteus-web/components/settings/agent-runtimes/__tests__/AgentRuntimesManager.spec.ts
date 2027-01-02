import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub, type VueWrapper } from '@vue/test-utils'

const io = vi.hoisted(() => ({ query: vi.fn(), mutate: vi.fn() }))
const authIo = vi.hoisted(() => ({ update: vi.fn(), read: vi.fn() }))
vi.mock('~/stores/serverSettings', () => ({ useServerSettingsStore: () => ({ updateServerSetting: authIo.update }) }))
vi.mock('~/services/keyVaultApi', () => ({ keyVaultApi: () => ({ read: authIo.read }) }))
const node = vi.hoisted(() => ({ isEmbeddedWindow: true, entryId: 'embedded-local', bindingRevision: 0 }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io }))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ ...node, lastReadyError: null, waitForBoundBackendReady: async () => true }),
}))
vi.mock('~/stores/nodeStore', () => ({
  useNodeStore: () => ({ getEntryById: (id: string) => ({ name: id === 'embedded-local' ? 'Embedded Node' : 'Docker Node' }) }),
}))

import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import AgentRuntimesManager from '../AgentRuntimesManager.vue'
import { BUSY_POLL_MS, IDLE_POLL_MS } from '~/composables/settings/useAgentRuntimes'
import type { AgentRuntime } from '~/types/agentRuntimes'

const updates = (state: AgentRuntime['updates']['state'], latestVersion: string | null): AgentRuntime['updates'] =>
  ({ state, latestVersion, channel: null, newerChannel: null })

const stable: AgentRuntime['updates'] = {
  state: 'UP_TO_DATE', latestVersion: '1.0.116', channel: 'stable',
  newerChannel: {
    channel: 'unified', version: '2.0.25', switchCommand: 'grok update --channel unified',
  },
}

const accounts = (state: AgentRuntime['accounts'][number]['state']): AgentRuntime['accounts'] => [{
  id: 'default', own: true, active: true, state, email: null, organization: null,
}]
const runtime = (runtimeKind: string, overrides: Partial<AgentRuntime> = {}): AgentRuntime => ({
  runtimeKind,
  installed: true,
  installedVersion: '1.0.0',
  updates: updates('UP_TO_DATE', '1.0.0'),
  skippedVersion: null,
  accountsMode: 'STATE_ONLY', accounts: accounts('SIGNED_IN'),
  signInRoute: runtimeKind === 'codex_app_server' || runtimeKind === 'grok_build' ? 'BROWSER' : 'COMMAND_LINE',
  installInstructionsUrl: `https://install.example/${runtimeKind}`,
  runningAgentCount: 0,
  operation: null,
  checkInProgress: false,
  checkedAt: new Date().toISOString(),
  ...overrides,
})

/** One of each state: Codex signed out, Claude behind, Antigravity check failed, Grok not installed. */
const baseline = (): AgentRuntime[] => [
  runtime('codex_app_server', { installedVersion: '0.163.0', updates: updates('UP_TO_DATE', '0.163.0'), accounts: accounts('SIGNED_OUT') }),
  runtime('claude_agent_sdk', { installedVersion: '2.1.302', updates: updates('UPDATE_AVAILABLE', '2.1.304') }),
  runtime('antigravity_cli', { installedVersion: '1.4.3', updates: updates('CHECK_FAILED', null), accounts: accounts('UNKNOWN') }),
  runtime('grok_build', { installed: false, installedVersion: null, updates: updates('NOT_CHECKED', null), accounts: accounts('NOT_APPLICABLE'), checkedAt: null }),
]

let current: AgentRuntime[]
/** The node's answer to "can its runtimes' logins open a browser on its own desktop". */
let browserAvailable: boolean
/** Who installs the node's agent runtimes: the user (USER) or the node itself (NODE, autobyteus-344). */
let installMode: 'USER' | 'NODE'
const respond = () => structuredClone({
  data: { agentRuntimes: current, agentRuntimeSignInBrowserAvailable: browserAvailable, agentRuntimeInstallMode: installMode },
})
const set = (runtimeKind: string, change: Partial<AgentRuntime>) => {
  current = current.map((entry) => (entry.runtimeKind === runtimeKind ? { ...entry, ...change } : entry))
}
const mutations = () => io.mutate.mock.calls.map(([options]) => ({ name: options.mutation.definitions[0].name.value, variables: options.variables }))
/** Visible text with the separator dot spaced as rendered (the dot is its own element). */
const textOf = (element: { text: () => string }) => element.text().replace(/\s*·\s*/g, ' · ').replace(/\s+/g, ' ').trim()

let wrapper: VueWrapper | null = null
const mountPage = async () => {
  wrapper = mount(AgentRuntimesManager, { attachTo: document.body, global: { stubs: { NuxtLink: RouterLinkStub, AgentRuntimeSignIn: { template: `<button data-testid="close-login" @click="$emit('end')" />` } } } })
  await flushPromises()
  return wrapper
}
const get = (testId: string) => wrapper!.get(`[data-testid="${testId}"]`)
const has = (testId: string) => wrapper!.find(`[data-testid="${testId}"]`).exists()
const poll = async (ms = IDLE_POLL_MS) => { await vi.advanceTimersByTimeAsync(ms); await flushPromises() }

describe('AgentRuntimesManager', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    Object.assign(node, { isEmbeddedWindow: true, entryId: 'embedded-local', bindingRevision: 0 })
    current = baseline()
    browserAvailable = true
    installMode = 'USER'
    io.query.mockImplementation(async () => respond())
    io.mutate.mockResolvedValue({ data: {} })
  })
  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  it('checks the node on open behind a skeleton, then shows one row per runtime', async () => {
    let finishCheck!: () => void
    io.mutate.mockImplementationOnce(() => new Promise((done) => { finishCheck = () => done({ data: {} }) }))
    wrapper = mount(AgentRuntimesManager, { attachTo: document.body })
    await flushPromises()
    expect(get('agent-runtimes-loading').attributes('aria-busy')).toBe('true')
    expect(io.query).not.toHaveBeenCalled()
    finishCheck()
    await flushPromises()

    expect(mutations()).toEqual([{ name: 'CheckAgentRuntimes', variables: undefined }])
    expect(textOf(get('agent-runtimes-node'))).toBe('Embedded Node · This computer')
    expect(has('agent-runtimes-remote-note')).toBe(false)
    expect(wrapper!.findAll('li').map((item) => item.get('h4').text())).toEqual(['Codex App Server', 'Claude Agent SDK', 'Antigravity CLI', 'Grok Build'])
    expect(textOf(get('runtime-claude_agent_sdk-status'))).toBe('Update available (version 2.1.304)')
    expect(textOf(get('runtime-codex_app_server-status'))).toBe('Up to date')
    expect(textOf(get('runtime-antigravity_cli-check-failed-note'))).toBe("Couldn't reach the update source. Antigravity CLI still works.")
    expect(get('runtime-antigravity_cli-installed').find('.sr-only').text()).toBe('Version')
    expect(textOf(get('runtime-antigravity_cli-installed'))).toContain('Version 1.4.3')
    expect(textOf(get('runtime-antigravity_cli-signin'))).toBe('Sign-in unknown')
    expect(textOf(get('agent-runtimes-checked'))).toBe('Checked just now')
  })

  it('names the current channel and offers a one-click switch only while the result is current', async () => {
    current = [runtime('grok_build', { installedVersion: '1.0.116', updates: stable })]
    await mountPage()
    const status = () => textOf(get('runtime-grok_build-status'))
    const note = 'runtime-grok_build-newer-channel'
    expect(status()).toBe('Up to date on the stable channel')
    expect(get(note).text()).toBe('Version 2.0.25 is on the unified channel.')
    expect(get(note).find('a, code').exists()).toBe(false)
    expect(get('runtime-grok_build-switch').text()).toBe('Switch to 2.0.25')
    expect(has('runtime-grok_build-update')).toBe(false)

    set('grok_build', { checkInProgress: true, updates: { ...stable, state: 'CHECKING' } })
    await poll()
    expect(status()).toBe('Checking for updates…')
    expect(has(note)).toBe(false)
    expect(has('runtime-grok_build-switch')).toBe(false)
    set('grok_build', { checkInProgress: false, updates: { ...stable, newerChannel: null } })
    await poll(BUSY_POLL_MS)
    expect(status()).toBe('Up to date on the stable channel')
    expect(has(note)).toBe(false)
    expect(has('runtime-grok_build-switch')).toBe(false)
    set('grok_build', { updates: updates('CHECK_FAILED', null) })
    await poll()
    expect(status()).toBe('Check failed')
    expect(has(note)).toBe(false)
    expect(has('runtime-grok_build-switch')).toBe(false)
    set('grok_build', { installedVersion: '2.0.25', updates: updates('UP_TO_DATE', '2.0.25') })
    await poll()
    expect(status()).toBe('Up to date')
    expect(has(note)).toBe(false)
    expect(has('runtime-grok_build-switch')).toBe(false)
  })

  it('offers the ordinary update first and does not switch when Update is pressed', async () => {
    current = [runtime('grok_build', { updates: { ...stable, state: 'UPDATE_AVAILABLE' } })]
    await mountPage()
    expect(textOf(get('runtime-grok_build-status'))).toBe('Update available (version 1.0.116)')
    expect(get('runtime-grok_build-newer-channel').text()).toContain('2.0.25')
    expect(get('runtime-grok_build-actions').findAll('button').map(button => button.text())).toEqual(['Update', 'Switch to 2.0.25'])
    io.mutate.mockClear()
    await get('runtime-grok_build-update').trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'UpdateAgentRuntime', variables: { runtimeKind: 'grok_build' } }])
  })

  it('keeps the command only on a remote window, with no switch action', async () => {
    Object.assign(node, { isEmbeddedWindow: false, entryId: 'docker-1' })
    current = [runtime('grok_build', { installedVersion: '1.0.116', updates: stable })]
    await mountPage()
    const note = get('runtime-grok_build-newer-channel')
    expect(note.get('p').text()).toBe("Version 2.0.25 is on the unified channel. To switch, run this in a terminal on that node's computer:")
    expect(note.get('code').text()).toBe('grok update --channel unified')
    expect(has('runtime-grok_build-switch')).toBe(false)
    const prior = localizationRuntime.preferenceMode.value
    try {
      await localizationRuntime.setPreference('zh-CN')
      await flushPromises()
      expect(note.get('p').text()).toBe('版本 2.0.25 在 unified 渠道上提供。如需切换，请在该节点的计算机终端中运行：')
      expect(note.get('code').text()).toBe('grok update --channel unified')
    } finally {
      await localizationRuntime.setPreference(prior)
    }
  })

  it.each(['en', 'zh-CN'] as const)('switches on one click, shows refusal, retries and announces the result (%s)', async (locale) => {
    const zh = locale === 'zh-CN'
    const prior = localizationRuntime.preferenceMode.value
    const action = 'runtime-grok_build-switch'
    const running: AgentRuntime['operation'] = {
      accountId: null, kind: 'SWITCH_CHANNEL', state: 'RUNNING', command: 'grok update --channel unified',
      step: 'Downloading', fromVersion: '1.0.116', toVersion: null, error: null,
    }
    current = [runtime('grok_build', { installedVersion: '1.0.116', updates: stable, accounts: accounts('SIGNED_OUT') })]
    try {
      await localizationRuntime.setPreference(locale)
      await mountPage()
      expect(textOf(get('runtime-grok_build-status'))).toBe(zh ? '已是 stable 渠道的最新版本' : 'Up to date on the stable channel')
      expect(get('runtime-grok_build-newer-channel').text()).toBe(zh ? 'unified 渠道上有版本 2.0.25。' : 'Version 2.0.25 is on the unified channel.')
      expect(get(action).text()).toBe(zh ? '切换到 2.0.25' : 'Switch to 2.0.25')
      io.mutate.mockClear()
      // The vendor can refuse before the first poll sees progress.
      set('grok_build', { operation: { ...running, state: 'FAILED', step: null, error: 'Sign in first.' } })
      await get(action).trigger('click')
      await flushPromises()
      expect(mutations()).toEqual([{ name: 'SwitchAgentRuntimeChannel', variables: { runtimeKind: 'grok_build' } }])
      expect(get('runtime-grok_build-update-failed').text()).toContain(zh
        ? '切换失败。版本 1.0.116 未改变。' : "Couldn't switch. Version 1.0.116 is unchanged.")
      expect(get('runtime-grok_build-update-error').text()).toBe('Sign in first.')
      expect(get('agent-runtimes-announce').text()).toBe(zh ? 'Grok Build 切换失败。' : 'Grok Build could not switch.')
      set('grok_build', { operation: running })
      await get(action).trigger('click')
      await flushPromises()
      expect(mutations()).toHaveLength(2)
      expect(has(action)).toBe(false)
      expect(get('runtime-grok_build-switching').text()).toBe(zh ? '正在切换…' : 'Switching…')
      expect(get('runtime-grok_build-switching').attributes('disabled')).toBeDefined()
      expect(textOf(get('runtime-grok_build-progress'))).toBe('grok update --channel unified · Downloading')
      set('grok_build', {
        installedVersion: '2.0.25', updates: updates('UP_TO_DATE', '2.0.25'),
        operation: { ...running, state: 'SUCCEEDED', step: null, toVersion: '2.0.25' },
      })
      await poll(BUSY_POLL_MS)
      expect(get('runtime-grok_build-updated').text()).toBe(zh ? '已从 1.0.116 切换到 2.0.25。' : 'Switched from 1.0.116 to 2.0.25.')
      expect(get('agent-runtimes-announce').text()).toBe(zh ? 'Grok Build 已切换到 2.0.25。' : 'Grok Build switched to 2.0.25.')
      expect(has(action)).toBe(false)
      expect(has('runtime-grok_build-newer-channel')).toBe(false)
    } finally {
      await localizationRuntime.setPreference(prior)
    }
  })

  it('blocks switching for running agents, sign-in or another version change', async () => {
    current = [runtime('grok_build', { updates: stable, runningAgentCount: 1 })]
    await mountPage()
    io.mutate.mockClear()
    const action = 'runtime-grok_build-switch'
    expect(get(action).attributes('aria-disabled')).toBe('true')
    expect(get(action).attributes('aria-describedby')).toBe('runtime-grok_build-switch-blocked')
    expect(get('runtime-grok_build-switch-blocked').text()).toBe('Switch unavailable while 1 agent is running.')
    await get(action).trigger('click')
    set('grok_build', { runningAgentCount: 3 })
    await poll()
    expect(get('runtime-grok_build-switch-blocked').text()).toBe('Switch unavailable while 3 agents are running.')
    const operation = { state: 'RUNNING', command: null, step: null, fromVersion: null, toVersion: null, error: null } as const
    set('grok_build', { runningAgentCount: 0, operation: { ...operation, accountId: 'default', kind: 'SIGN_IN' } })
    await poll()
    expect(get(action).attributes('disabled')).toBeDefined()
    await get(action).trigger('click')
    set('grok_build', { operation: { ...operation, accountId: null, kind: 'UPDATE', command: 'grok update' } })
    await poll(BUSY_POLL_MS)
    expect(has(action)).toBe(false)
    expect(mutations()).toEqual([])
  })

  it('points a missing runtime to its install page and says to restart AutoByteus, with no action', async () => {
    await mountPage()
    const link = get('runtime-grok_build-install-link')
    expect(link.attributes()).toMatchObject({ href: 'https://install.example/grok_build', target: '_blank', rel: 'noopener noreferrer' })
    expect(textOf(link)).toBe('Install instructions (opens in your browser)')
    expect(textOf(get('runtime-grok_build-restart-hint'))).toBe('After installing, restart AutoByteus.')
    expect(textOf(get('runtime-grok_build-not-installed'))).toBe('Not installed')
    expect(get('runtime-grok_build-signin').get('[aria-hidden="true"]').text()).toBe('–')
    expect(get('runtime-grok_build-signin').get('.sr-only').text()).toBe('Not applicable')
    expect(get('runtime-grok_build-actions').findAll('button')).toHaveLength(0)
  })

  it('offers the same in-app action for all four runtimes, not a copied command', async () => {
    current = current.map(row => ({ ...row, installed: true, accountsMode: 'SEVERAL', accounts: accounts('SIGNED_OUT') }))
    await mountPage()
    expect(wrapper!.findAll('[data-testid="account-sign-in"]')).toHaveLength(4)
    expect(wrapper!.findAll('[data-testid="account-add"]')).toHaveLength(0)
    expect(wrapper!.text()).not.toContain('command line')
  })

  it('shows only sign-in status for the four runtimes, without reading the vault', async () => {
    await mountPage()
    for (const [index, state] of ['Not signed in', 'Signed in', 'Sign-in unknown', '–Not applicable'].entries()) {
      const id = current[index]!.runtimeKind
      expect(textOf(get(`runtime-${id}-signin`))).toBe(state)
      expect(get(`runtime-${id}-account`).find('button, [aria-pressed], a').exists()).toBe(false)
    }
    expect(wrapper!.text()).not.toContain('billed')
    expect(authIo.update).not.toHaveBeenCalled()
    expect(authIo.read).not.toHaveBeenCalled()
    const { print } = await import('graphql')
    const query = print(io.query.mock.calls[0]![0].query)
    expect(query).toContain('key {')
    expect(query).not.toContain('auth {')
  })

  it('names the DeepSeek key from the runtime, without a second request or a sign-in action', async () => {
    current.push(runtime('deepseek_harness', { signInRoute: 'API_KEY_SETTING', key: { label: 'Work', problem: null } }))
    await mountPage()
    expect(textOf(get('runtime-deepseek_harness-signin'))).toBe('DeepSeek · Work')
    expect(has('runtime-deepseek_harness-signin-button')).toBe(false)
    expect(authIo.read).not.toHaveBeenCalled()
  })

  it.each([
    ['NO_KEY_IN_USE', 'No DeepSeek key in use'],
    ['VAULT_NOT_REACHABLE', "Can't reach Studio"],
    ['ACCESS_KEY_REFUSED', 'Studio refused the access key'],
    ['SHARING_OFF', 'Sharing is off on Studio'],
  ])('shows the reason and the vault action for %s', async (problem, reason) => {
    current.push(runtime('deepseek_harness', { signInRoute: 'API_KEY_SETTING',
      key: { label: null, problem: { problem, keyring: 'provider.deepseek.api-key', vaultName: 'Studio' } },
    }))
    await mountPage()
    expect(textOf(get('runtime-deepseek_harness-signin'))).toContain(reason)
    expect(get('runtime-deepseek_harness-open-vault').text()).toBe('Open Key Vault')
    expect(wrapper!.getComponent(RouterLinkStub).props('to')).toBe('/settings?section=vault&provider=DEEPSEEK')
  })

  it('names the organization whose key was removed', async () => {
    current.push(runtime('deepseek_harness', {
      signInRoute: 'API_KEY_SETTING',
      key: { label: null, problem: { problem: 'KEY_REMOVED', keyring: 'provider.deepseek.api-key', label: 'Work' } },
    }))
    await mountPage()
    expect(textOf(get('runtime-deepseek_harness-signin'))).toContain('DeepSeek · Work · No key')
  })

  it('shows only account state for relayed DeepSeek', async () => {
    current.push(runtime('deepseek_harness', { signInRoute: 'API_KEY_SETTING', key: null }))
    await mountPage()
    expect(authIo.read).not.toHaveBeenCalled()
    expect(textOf(get('runtime-deepseek_harness-signin'))).toBe('Signed in')
  })

  it('starts on the selected line, shows the running terminal, ends it and offers retry after didNotFinish', async () => {
    set('codex_app_server', { accountsMode: 'SEVERAL' })
    await mountPage()
    io.mutate.mockClear()
    await get('account-sign-in').trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'StartAgentRuntimeSignIn', variables: { accountId: 'default', runtimeKind: 'codex_app_server' } }])
    const login = { accountId: 'default', kind: 'SIGN_IN', state: 'RUNNING', command: null, step: null, fromVersion: null, toVersion: null, error: null } as const
    set('codex_app_server', { operation: login })
    await poll()
    expect(get('account-none').text()).toBe('Signing in…')
    io.mutate.mockClear()
    await get('close-login').trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'EndAgentRuntimeSignIn', variables: { runtimeKind: 'codex_app_server' } }])
    set('codex_app_server', { operation: { ...login, state: 'DID_NOT_FINISH' } })
    await poll(BUSY_POLL_MS)
    expect(has('close-login')).toBe(true)
    expect(get('account-sign-in').text()).toBe('Sign in')
    set('codex_app_server', { operation: { ...login, state: 'FINISHED', outcome: 'alreadyListedSignedOut', outcomeAccountId: 'default' } })
    await poll()
    expect(has('close-login')).toBe(false)
    expect(get('account-note').text()).toContain('Sign in on its line to use it.')
  })

  it.each(['en', 'zh-CN'] as const)('switches by id, saying what happens to the agents, with a separate note about Claude (%s)', async locale => {
    const prior = localizationRuntime.preferenceMode.value
    await localizationRuntime.setPreference(locale)
    try {
      const first = { ...accounts('SIGNED_IN')[0]!, email: 'alex@example.test', organization: 'Home' }
      const second = { ...first, id: 'work', own: false, active: false, organization: 'Studio' }
      set('claude_agent_sdk', { accountsMode: 'SEVERAL', accounts: [first, second] })
      await mountPage()
      expect(wrapper!.findAll('[data-testid="account-organization"]')).toHaveLength(2)
      expect(wrapper!.findAll('[data-testid="account-remove"]')).toHaveLength(1)
      io.mutate.mockResolvedValueOnce({ data: { useAgentRuntimeAccount: { code: null, agentsNotStopped: 0 } } })
      await get('account-switch').trigger('click')
      await flushPromises()
      expect(mutations().at(-1)).toEqual({ name: 'UseAgentRuntimeAccount', variables: { runtimeKind: 'claude_agent_sdk', accountId: 'work' } })
      expect(get('account-note').findAll('p').map(line => line.text())).toEqual(locale === 'en' ? [
        'Agents now use alex@example.test (Studio). Those that were working or had reached the usage limit continue by themselves.',
        'MCP servers you added in Claude Code stay with alex@example.test (Home).',
      ] : [
        '智能体现在使用 alex@example.test (Studio)。正在工作或已达到用量上限的智能体会自动继续。',
        '你在 Claude Code 中添加的 MCP 服务器仍属于 alex@example.test (Home)。',
      ])
    } finally { await localizationRuntime.setPreference(prior) }
  })

  it.each([
    ['en', 0, null],
    ['en', 1, '1 agent could not be stopped and still uses first@example.test. Stop it, then continue.'],
    ['en', 3, '3 agents could not be stopped and still use first@example.test. Stop them, then continue.'],
    ['zh-CN', 1, '1 个智能体未能停止，仍在使用 first@example.test。请先停止它们，再继续。'],
    ['zh-CN', 3, '3 个智能体未能停止，仍在使用 first@example.test。请先停止它们，再继续。'],
  ] as const)('after a Switch says which agents still run on the old account (%s, %i not stopped)', async (locale, agentsNotStopped, second) => {
    const prior = localizationRuntime.preferenceMode.value
    await localizationRuntime.setPreference(locale)
    try {
      const first = { ...accounts('SIGNED_IN')[0]!, email: 'first@example.test' }
      set('codex_app_server', { accountsMode: 'SEVERAL', accounts: [first, { ...first, id: 'work', email: 'next@example.test', own: false, active: false }] })
      await mountPage()
      io.mutate.mockResolvedValueOnce({ data: { useAgentRuntimeAccount: { code: null, agentsNotStopped } } })
      await get('account-switch').trigger('click')
      await flushPromises()
      expect(get('account-note').findAll('p').map(line => line.text()).slice(1)).toEqual(second ? [second] : [])
    } finally { await localizationRuntime.setPreference(prior) }
  })

  it.each([
    ['en', 'An agent still runs on it and could not be stopped. Stop it, then remove the account.', 'Your conversations stay.'],
    ['zh-CN', '仍有智能体在此账号上运行且未能停止。请先停止它，再移除账号。', '你的对话会保留。'],
  ] as const)('keeps the question open with the reason when Remove is refused because an agent could not be stopped (%s)', async (locale, refusal, keeps) => {
    const prior = localizationRuntime.preferenceMode.value
    await localizationRuntime.setPreference(locale)
    try {
      const first = { ...accounts('SIGNED_IN')[0]!, email: 'first@example.test' }
      set('codex_app_server', { accountsMode: 'SEVERAL', accounts: [first, { ...first, id: 'work', email: 'next@example.test', own: false, active: false }] })
      await mountPage()
      await get('account-remove').trigger('click')
      io.mutate.mockResolvedValueOnce({ data: { removeAgentRuntimeAccount: { code: 'ACCOUNT_AGENTS_NOT_STOPPED', accountId: null } } })
      await get('account-remove-yes').trigger('click')
      await flushPromises()
      expect(get('account-refusal').text()).toBe(refusal)
      expect(get('account-remove-confirm').text()).toContain(keeps)
      expect(get('account-remove-yes').attributes('disabled')).toBeUndefined()
    } finally { await localizationRuntime.setPreference(prior) }
  })

  it('keeps known lines and Switch during a check and shows Checking for a first reading', async () => {
    const own = { ...accounts('SIGNED_IN')[0]!, email: 'first@example.test' }
    const other = { ...own, id: 'other', email: 'next@example.test', own: false, active: false }
    set('codex_app_server', { accountsMode: 'SEVERAL', accounts: accounts('CHECKING') })
    set('claude_agent_sdk', { accountsMode: 'SEVERAL', accounts: [own, other], checkInProgress: true, updates: updates('CHECKING', null) })
    await mountPage()
    expect(get('runtime-codex_app_server-accounts').text()).toBe('Checking…')
    const cell = get('runtime-claude_agent_sdk-accounts')
    expect(cell.text()).toContain('first@example.test')
    expect(cell.text()).toContain('next@example.test')
    expect(cell.get('[data-testid="account-switch"]').attributes('disabled')).toBeUndefined()
  })

  it('shows no invented account or action in unreadable mode, and no Add in own-only mode', async () => {
    set('codex_app_server', { accountsMode: 'UNREADABLE', accounts: [] })
    set('claude_agent_sdk', { accountsMode: 'OWN_ONLY' })
    await mountPage()
    expect(get('runtime-codex_app_server-accounts').text()).toBe("Couldn't check")
    expect(get('runtime-claude_agent_sdk-accounts').text()).toContain('Email unknown')
    expect(has('account-add')).toBe(false)
  })

  it('updates with progress from the vendor, then shows the result and announces it', async () => {
    await mountPage()
    io.mutate.mockClear()
    const update = get('runtime-claude_agent_sdk-update')
    expect(update.attributes('aria-label')).toBe('Update Claude Agent SDK')
    await update.trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'UpdateAgentRuntime', variables: { runtimeKind: 'claude_agent_sdk' } }])

    set('claude_agent_sdk', { operation: { accountId: null, kind: 'UPDATE', state: 'RUNNING', command: 'claude update', step: 'Downloading 2.1.304…', fromVersion: '2.1.302', toVersion: null, error: null } })
    await poll()
    expect(get('runtime-claude_agent_sdk-updating').attributes('disabled')).toBeDefined()
    // One operation per runtime: Sign in waits while that runtime updates.
    set('codex_app_server', { accountsMode: 'SEVERAL' })
    set('codex_app_server', { operation: { accountId: null, kind: 'UPDATE', state: 'RUNNING', command: 'codex update', step: null, fromVersion: '0.163.0', toVersion: null, error: null } })
    await poll(BUSY_POLL_MS)
    expect(get('account-sign-in').attributes('disabled')).toBeDefined()
    expect(has('runtime-claude_agent_sdk-update')).toBe(false)
    expect(has('runtime-claude_agent_sdk-blocked')).toBe(false)
    expect(textOf(get('runtime-claude_agent_sdk-status'))).toBe('Update available (version 2.1.304)')
  })

  it('keeps a remote node that cannot open a browser status only: no Update, no Sign in, no sign-in hint', async () => {
    Object.assign(node, { isEmbeddedWindow: false, entryId: 'docker-1' })
    browserAvailable = false
    set('codex_app_server', { accountsMode: 'SEVERAL' })
    set('claude_agent_sdk', { accountsMode: 'SEVERAL', accounts: accounts('SIGNED_OUT'), runningAgentCount: 1 })
    await mountPage()
    expect(textOf(get('agent-runtimes-node'))).toBe('Docker Node · Remote node')
    expect(textOf(get('agent-runtimes-remote-note'))).toBe("Update these runtimes on that node's computer.")
    expect(wrapper!.findAll('[data-testid$="-actions"] button')).toHaveLength(0)
    expect(has('account-sign-in')).toBe(false)
    expect(has('runtime-claude_agent_sdk-blocked')).toBe(false)
    expect(textOf(get('runtime-claude_agent_sdk-status'))).toBe('Update available (version 2.1.304)')
    expect(has('runtime-grok_build-install-link')).toBe(true)
  })

  it("offers Sign in and Update on the desktop's own node whatever its server reports about a browser", async () => {
    browserAvailable = false
    set('claude_agent_sdk', { accountsMode: 'SEVERAL', accounts: accounts('SIGNED_OUT') })
    await mountPage()
    expect(has('agent-runtimes-remote-note')).toBe(false)
    expect(get('account-sign-in').text()).toBe('Sign in')
    expect(get('runtime-claude_agent_sdk-update').attributes('aria-label')).toBe('Update Claude Agent SDK')
  })

  describe('on a node that installs its own agent runtimes (autobyteus-344)', () => {
    beforeEach(() => {
      installMode = 'NODE'
      Object.assign(node, { isEmbeddedWindow: false, entryId: 'docker-1' })
    })

    it.each([true, false])('uses the node Switch without a terminal command; own window: %s', async (own) => {
      Object.assign(node, { isEmbeddedWindow: own, entryId: own ? 'embedded-local' : 'docker-1' })
      const newerChannel = { channel: 'unified', version: '2.0.25', switchCommand: null }
      current = [runtime('grok_build', { installedVersion: '1.0.116', updates: { ...stable, newerChannel } })]
      await mountPage()
      expect(textOf(get('runtime-grok_build-status'))).toBe('Up to date on the stable channel')
      expect(get('runtime-grok_build-newer-channel').find('code').exists()).toBe(false)
      expect(get('runtime-grok_build-switch').text()).toBe('Switch to 2.0.25')
      io.mutate.mockClear()
      set('grok_build', {
        installedVersion: '2.0.25',
        updates: { ...updates('UP_TO_DATE', '2.0.25'), channel: 'unified' },
      })
      await get('runtime-grok_build-switch').trigger('click')
      await flushPromises()
      expect(mutations()).toEqual([{ name: 'SwitchAgentRuntimeChannel', variables: { runtimeKind: 'grok_build' } }])
      expect(textOf(get('runtime-grok_build-status'))).toBe('Up to date on the unified channel')
      expect(has('runtime-grok_build-switch')).toBe(false)
      expect(has('runtime-grok_build-newer-channel')).toBe(false)
      expect(get('runtime-grok_build').findAll('button')).toHaveLength(0)
    })

    it('updates from a remote window and says the node installs a missing runtime itself', async () => {
      await mountPage()
      expect(textOf(get('agent-runtimes-description'))).toBe(
        'This node installs and updates its own agent runtimes. Select Update to update one now.',
      )
      expect(textOf(get('agent-runtimes-remote-note'))).toBe(
        'Sign-in opens the browser on that node; finish it in the Computers tab. That node installs and updates its own agent runtimes; you can update them from here.',
      )
      expect(get('runtime-claude_agent_sdk-update').attributes('aria-label')).toBe('Update Claude Agent SDK')
      expect(textOf(get('runtime-grok_build-install-hint'))).toBe(
        'This node installs it at its next check while automatic updates are on (Settings → Update checks).',
      )
      expect(has('runtime-grok_build-install-link')).toBe(false)
      expect(has('runtime-grok_build-restart-hint')).toBe(false)
      io.mutate.mockClear()
      await get('runtime-claude_agent_sdk-update').trigger('click')
      await flushPromises()
      expect(mutations()).toEqual([{ name: 'UpdateAgentRuntime', variables: { runtimeKind: 'claude_agent_sdk' } }])
    })

    it('keeps the status-only note without a browser, and still updates', async () => {
      browserAvailable = false
      await mountPage()
      expect(textOf(get('agent-runtimes-remote-note'))).toBe('That node installs and updates its own agent runtimes; you can update them from here.')
      expect(has('runtime-claude_agent_sdk-update')).toBe(true)
    })

    it('shows an install the node runs, then announces it', async () => {
      set('grok_build', { operation: { accountId: null, kind: 'INSTALL', state: 'RUNNING', command: 'install grok_build', step: null, fromVersion: null, toVersion: null, error: null } })
      await mountPage()
      expect(textOf(get('runtime-grok_build-install-hint'))).toBe('Installing…')
      expect(get('runtime-grok_build-outcome').find('[role="progressbar"]').attributes('aria-label')).toBe('Grok Build: Installing…')
      set('grok_build', {
        installed: true, installedVersion: '1.0.112', updates: updates('UP_TO_DATE', '1.0.112'), accounts: accounts('SIGNED_OUT'),
        operation: { accountId: null, kind: 'INSTALL', state: 'SUCCEEDED', command: 'install grok_build', step: null, fromVersion: null, toVersion: '1.0.112', error: null },
      })
      await poll(BUSY_POLL_MS)
      expect(textOf(get('runtime-grok_build-updated'))).toBe('Installed version 1.0.112.')
      expect(get('agent-runtimes-announce').text()).toBe('Grok Build 1.0.112 installed.')
    })

    it('says when an install failed and that the node tries again', async () => {
      set('grok_build', { operation: { accountId: null, kind: 'INSTALL', state: 'RUNNING', command: 'install grok_build', step: null, fromVersion: null, toVersion: null, error: null } })
      await mountPage()
      set('grok_build', { operation: { accountId: null, kind: 'INSTALL', state: 'FAILED', command: 'install grok_build', step: null, fromVersion: null, toVersion: null, error: 'npm ERR! network' } })
      await poll(BUSY_POLL_MS)
      expect(get('runtime-grok_build-update-failed').findAll('p').map(textOf)).toEqual([
        'Install failed. This node tries again at its next check.', 'npm ERR! network',
      ])
      expect(get('agent-runtimes-announce').text()).toBe('Grok Build install failed.')
    })

    it('names a version skipped after a failed check and offers no Update for it', async () => {
      set('claude_agent_sdk', {
        installedVersion: '2.1.302',
        updates: updates('UPDATE_AVAILABLE', '2.1.304'),
        skippedVersion: { version: '2.1.304' },
      })
      await mountPage()
      expect(textOf(get('runtime-claude_agent_sdk-status'))).toBe('Version 2.1.304 skipped: it did not start on this node.')
      expect(has('runtime-claude_agent_sdk-update')).toBe(false)
    })
  })

  it('allows Check again when a restarted node has only checked versions since the page opened', async () => {
    await mountPage()
    io.mutate.mockClear()
    set('codex_app_server', { accountsMode: 'SEVERAL', accounts: accounts('CHECKING') })
    await poll()
    const cell = get('runtime-codex_app_server-accounts')
    const button = get('agent-runtimes-check-again')
    expect(cell.text()).toBe('Checking…')
    expect(button.text()).toBe('Check again')
    expect(button.attributes('disabled')).toBeUndefined()
    expect(mutations()).toEqual([])

    // Same visible account state, but now the node really is waiting on the sign-in.
    set('codex_app_server', { checkInProgress: true })
    await button.trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'CheckAgentRuntimes', variables: undefined }])
    expect(cell.text()).toBe('Checking…')
    expect(button.attributes('disabled')).toBeDefined()
    set('codex_app_server', { checkInProgress: false, accounts: accounts('SIGNED_OUT') })
    await poll(BUSY_POLL_MS)
    expect(cell.text()).toContain('Sign in')
    expect(button.attributes('disabled')).toBeUndefined()
  })

  it('checks again on request, polls fast while rows check, and announces when all are done', async () => {
    await mountPage()
    io.mutate.mockClear()
    set('claude_agent_sdk', { checkInProgress: true, updates: updates('CHECKING', null) })
    await get('agent-runtimes-check-again').trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'CheckAgentRuntimes', variables: undefined }])
    const button = get('agent-runtimes-check-again')
    expect(button.text()).toBe('Checking…')
    expect(button.attributes('disabled')).toBeDefined()
    expect(textOf(get('runtime-claude_agent_sdk-status'))).toBe('Checking for updates…')
    expect(has('agent-runtimes-checked')).toBe(false)

    const queries = io.query.mock.calls.length
    set('claude_agent_sdk', { checkInProgress: false, updates: updates('UPDATE_AVAILABLE', '2.1.304') })
    await poll(BUSY_POLL_MS)
    expect(io.query.mock.calls.length).toBe(queries + 1)
    expect(get('agent-runtimes-check-again').text()).toBe('Check again')
    expect(get('agent-runtimes-announce').text()).toBe('Checked for updates.')
  })

  it("says when the node can't be read, and Retry checks again", async () => {
    io.query.mockRejectedValueOnce(new Error('offline'))
    await mountPage()
    expect(textOf(get('agent-runtimes-load-error').get('span'))).toBe("Couldn't read the agent runtimes on this node.")
    expect(get('agent-runtimes-load-retry').text()).toBe('Retry')
    io.mutate.mockClear()
    await get('agent-runtimes-load-retry').trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'CheckAgentRuntimes', variables: undefined }])
    expect(wrapper!.findAll('li')).toHaveLength(4)
  })
})
