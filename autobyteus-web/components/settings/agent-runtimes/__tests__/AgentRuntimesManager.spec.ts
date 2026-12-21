import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'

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
  id: 'default', label: null, active: true, state, signInCommand: null, usage: { state: 'not_reported', limits: [] },
}]
const runtime = (runtimeKind: string, overrides: Partial<AgentRuntime> = {}): AgentRuntime => ({
  runtimeKind,
  installed: true,
  installedVersion: '1.0.0',
  updates: updates('UP_TO_DATE', '1.0.0'),
  previousVersion: null,
  skippedVersion: null,
  supportsAccounts: true, accounts: accounts('SIGNED_IN'),
  signInRoute: runtimeKind === 'codex_app_server' || runtimeKind === 'grok_build' ? 'BROWSER' : 'COMMAND_LINE',
  installInstructionsUrl: `https://install.example/${runtimeKind}`,
  runningAgentCount: 0,
  operation: null,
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
  wrapper = mount(AgentRuntimesManager, { attachTo: document.body })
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

    set('grok_build', { updates: { ...stable, state: 'CHECKING' } })
    await poll()
    expect(status()).toBe('Checking for updates…')
    expect(has(note)).toBe(false)
    expect(has('runtime-grok_build-switch')).toBe(false)
    set('grok_build', { updates: { ...stable, newerChannel: null } })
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

  it('offers Sign in for browser-route runtimes and the command-line hint for the others', async () => {
    set('claude_agent_sdk', { accounts: accounts('SIGNED_OUT') })
    await mountPage()
    expect(textOf(get('runtime-codex_app_server-signin'))).toBe('Not signed in')
    expect(get('runtime-codex_app_server-signin-button').attributes('aria-label')).toBe('Sign in Codex App Server')
    expect(has('runtime-codex_app_server-signin-hint')).toBe(false)
    expect(textOf(get('runtime-claude_agent_sdk-signin-hint'))).toBe('Sign in from its command line.')
    expect(has('runtime-claude_agent_sdk-signin-button')).toBe(false)
  })

  const codexAuth = { setting: 'AUTOBYTEUS_CODEX_AUTH', choice: 'sign-in', providerName: 'OpenAI', keyLabel: 'Work', keyProblem: null }
  const twoAccounts = (): AgentRuntime['accounts'] => [
    ...accounts('SIGNED_IN'),
    { ...accounts('SIGNED_IN')[0]!, id: 'work-id', label: 'Work', active: false, usage: {
      state: 'read', limits: [{ name: 'Weekly', remainingPercent: 70, resetsAt: null }],
    } },
  ]

  it('shows the API-key notice only with added accounts, without exposing the list', async () => {
    set('codex_app_server', { auth: { ...codexAuth, choice: 'api-key' }, supportsAccounts: false, accounts: twoAccounts() })
    await mountPage()
    expect(has('runtime-codex_app_server-accounts-unused')).toBe(true)
    expect(has('runtime-codex_app_server-accounts')).toBe(false)
    expect(has('runtime-codex_app_server-add-account')).toBe(false)
    set('codex_app_server', { accounts: accounts('NOT_APPLICABLE') })
    await poll()
    expect(has('runtime-codex_app_server-accounts-unused')).toBe(false)
  })

  const useWork = async (workingOnPreviousAccount: number | null) => {
    set('codex_app_server', { auth: codexAuth, accounts: twoAccounts() })
    await mountPage()
    expect(get('runtime-codex_app_server-accounts').text()).toContain('Weekly')
    io.mutate.mockImplementationOnce(async () => {
      set('codex_app_server', { accounts: twoAccounts().map(a => ({ ...a, active: a.id === 'work-id' })) })
      return { data: { useAgentRuntimeAccount: { code: null, workingOnPreviousAccount } } }
    })
    await get('account-use').trigger('click')
    await flushPromises()
    expect(mutations().at(-1)).toEqual({ name: 'UseAgentRuntimeAccount', variables: { runtimeKind: 'codex_app_server', accountId: 'work-id' } })
    expect(get('runtime-codex_app_server-signin').text()).toContain('Work')
    expect(has('account-remove')).toBe(false)
    return get('account-switch-note').text()
  }

  it.each([2, 0, null])('explains the switch after Use with previous working count %s', async workingOnPreviousAccount => {
    const note = 'New agents use “Work” now. Open conversations use it from their next message.'
    expect(await useWork(workingOnPreviousAccount)).toBe(
      workingOnPreviousAccount ? note + ' Agents that are working finish on “Default”.' : note,
    )
  })

  it('joins the zh-CN switch note without a space before the working-agent sentence', async () => {
    const prior = localizationRuntime.preferenceMode.value
    try {
      await localizationRuntime.setPreference('zh-CN')
      expect(await useWork(2)).toBe('新智能体现在使用“Work”。已打开的对话从下一条消息起使用它。正在工作的智能体会在“默认”上完成。')
    } finally {
      await localizationRuntime.setPreference(prior)
    }
  })

  it('refuses private history without leaving confirmation and returns focus on Cancel', async () => {
    set('codex_app_server', { auth: codexAuth, accounts: twoAccounts() })
    await mountPage()
    await get('account-remove').trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(get('account-remove-yes').element)
    io.mutate.mockResolvedValueOnce({ data: { removeAgentRuntimeAccount: { code: 'ACCOUNT_HISTORY_NOT_SHARED' } } })
    await get('account-remove-yes').trigger('click')
    await flushPromises()
    expect(get('account-refusal').text()).toContain('nothing was changed')
    await get('account-remove-cancel').trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(get('account-remove').element)
  })

  it('writes the runtime choice and uses the refreshed key label, not a local toggle', async () => {
    set('codex_app_server', { auth: codexAuth })
    authIo.update.mockImplementationOnce(async () => set('codex_app_server', { auth: { ...codexAuth, choice: 'api-key' } }))
    await mountPage()
    await get('runtime-codex_app_server-auth-api-key').trigger('click')
    await flushPromises()
    expect(authIo.update).toHaveBeenCalledWith(codexAuth.setting, 'api-key')
    expect(textOf(get('runtime-codex_app_server-signin'))).toContain('OpenAI key: Work')
    expect(has('runtime-codex_app_server-signin-button')).toBe(false)
    expect(has('runtime-codex_app_server-billed')).toBe(true)
    set('codex_app_server', { auth: { ...codexAuth, choice: 'api-key', keyLabel: null } })
    await poll()
    expect(textOf(get('runtime-codex_app_server-signin'))).toContain('No OpenAI key in use')
    expect(has('runtime-codex_app_server-open-vault')).toBe(true)
  })

  it('names the key of DeepSeek Harness without offering a choice', async () => {
    current.push(runtime('deepseek_harness', { signInRoute: 'API_KEY_SETTING' }))
    set('codex_app_server', { auth: codexAuth })
    authIo.read.mockResolvedValueOnce({ keyrings: [{
      id: 'provider.deepseek.api-key', inUse: 'a', keys: [{ id: 'a', label: 'Work' }],
    }] })
    await mountPage()
    expect(textOf(get('runtime-deepseek_harness-signin'))).toBe('DeepSeek key: Work')
    expect(has('runtime-deepseek_harness-auth-sign-in')).toBe(false)
    expect(has('runtime-deepseek_harness-signin-button')).toBe(false)
  })

  it('does not read local keys or offer a choice for relayed runtimes', async () => {
    current.push(runtime('deepseek_harness', { signInRoute: 'API_KEY_SETTING' }))
    await mountPage()
    expect(authIo.read).not.toHaveBeenCalled()
    expect(textOf(get('runtime-deepseek_harness-signin'))).toBe('Signed in')
    expect(has('runtime-codex_app_server-auth-api-key')).toBe(false)
  })

  it('signs in through the runtime, offers Cancel while waiting, and says when it did not finish', async () => {
    await mountPage()
    io.mutate.mockClear()
    await get('runtime-codex_app_server-signin-button').trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'StartAgentRuntimeSignIn', variables: { accountId: 'default', runtimeKind: 'codex_app_server' } }])

    set('codex_app_server', { operation: { accountId: 'default', kind: 'SIGN_IN', state: 'RUNNING', command: null, step: null, fromVersion: null, toVersion: null, error: null } })
    await poll()
    const button = get('runtime-codex_app_server-signin-button')
    expect(button.text()).toBe('Signing in…')
    expect(button.attributes('disabled')).toBeDefined()
    expect(textOf(get('runtime-codex_app_server-signin-waiting'))).toBe('Finish signing in to Codex App Server in your browser.')
    io.mutate.mockClear()
    await get('runtime-codex_app_server-signin-cancel').trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'CancelAgentRuntimeSignIn', variables: { accountId: 'default', runtimeKind: 'codex_app_server' } }])

    set('codex_app_server', { operation: { accountId: 'default', kind: 'SIGN_IN', state: 'DID_NOT_FINISH', command: null, step: null, fromVersion: null, toVersion: null, error: null } })
    await poll(BUSY_POLL_MS)
    expect(textOf(get('runtime-codex_app_server-signin-failed'))).toBe("Sign-in didn't finish. Try again.")
    expect(get('runtime-codex_app_server-signin-button').text()).toBe('Try again')
  })

  it('announces a finished sign-in', async () => {
    set('codex_app_server', { operation: { accountId: 'default', kind: 'SIGN_IN', state: 'RUNNING', command: null, step: null, fromVersion: null, toVersion: null, error: null } })
    await mountPage()
    set('codex_app_server', { operation: null, accounts: accounts('SIGNED_IN') })
    await poll(BUSY_POLL_MS)
    expect(textOf(get('runtime-codex_app_server-signin'))).toBe('Signed in')
    expect(has('runtime-codex_app_server-signin-button')).toBe(false)
    expect(get('agent-runtimes-announce').text()).toBe('Codex App Server is signed in.')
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
    set('codex_app_server', { operation: { accountId: null, kind: 'UPDATE', state: 'RUNNING', command: 'codex update', step: null, fromVersion: '0.163.0', toVersion: null, error: null } })
    await poll(BUSY_POLL_MS)
    expect(get('runtime-codex_app_server-signin-button').attributes('disabled')).toBeDefined()
    set('codex_app_server', { operation: null })
    expect(textOf(get('runtime-claude_agent_sdk-progress'))).toBe('claude update · Downloading 2.1.304…')
    expect(get('runtime-claude_agent_sdk-outcome').find('[role="progressbar"]').attributes('aria-label')).toBe('Claude Agent SDK: Updating…')

    set('claude_agent_sdk', {
      installedVersion: '2.1.304',
      updates: updates('UP_TO_DATE', '2.1.304'),
      operation: { accountId: null, kind: 'UPDATE', state: 'SUCCEEDED', command: 'claude update', step: null, fromVersion: '2.1.302', toVersion: '2.1.304', error: null },
    })
    await poll(BUSY_POLL_MS)
    expect(textOf(get('runtime-claude_agent_sdk-updated'))).toBe('Updated from 2.1.302 to 2.1.304.')
    expect(textOf(get('runtime-claude_agent_sdk-status'))).toBe('Up to date')
    expect(has('runtime-claude_agent_sdk-update')).toBe(false)
    expect(get('agent-runtimes-announce').text()).toBe('Claude Agent SDK updated to 2.1.304.')
  })

  it("shows a failed update with the vendor's own message and offers Try again", async () => {
    set('claude_agent_sdk', { operation: { accountId: null, kind: 'UPDATE', state: 'RUNNING', command: 'claude update', step: null, fromVersion: '2.1.302', toVersion: null, error: null } })
    await mountPage()
    expect(textOf(get('runtime-claude_agent_sdk-progress'))).toBe('claude update')
    set('claude_agent_sdk', { operation: { accountId: null, kind: 'UPDATE', state: 'FAILED', command: 'claude update', step: null, fromVersion: '2.1.302', toVersion: null, error: 'Error: EACCES: permission denied' } })
    await poll(BUSY_POLL_MS)
    expect(get('runtime-claude_agent_sdk-update-failed').findAll('p').map(textOf)).toEqual([
      'Update failed. Version 2.1.302 is unchanged.', 'Error: EACCES: permission denied',
    ])
    expect(get('runtime-claude_agent_sdk-update-failed').attributes('role')).toBe('alert')
    expect(get('runtime-claude_agent_sdk-update').text()).toBe('Try again')
    expect(textOf(get('runtime-claude_agent_sdk-status'))).toBe('Update available (version 2.1.304)')
    expect(get('agent-runtimes-announce').text()).toBe('Claude Agent SDK update failed.')
  })

  it('keeps Update visible but inert while that runtime has running agents, and enables it when they finish', async () => {
    set('claude_agent_sdk', { runningAgentCount: 2 })
    await mountPage()
    io.mutate.mockClear()
    const update = get('runtime-claude_agent_sdk-update')
    expect(update.attributes('aria-disabled')).toBe('true')
    expect(update.attributes('aria-describedby')).toBe('runtime-claude_agent_sdk-blocked')
    expect(textOf(get('runtime-claude_agent_sdk-blocked'))).toBe('Update unavailable while 2 agents are running.')
    await update.trigger('click')
    expect(io.mutate).not.toHaveBeenCalled()

    set('claude_agent_sdk', { runningAgentCount: 1 })
    await poll()
    expect(textOf(get('runtime-claude_agent_sdk-blocked'))).toBe('Update unavailable while 1 agent is running.')
    set('claude_agent_sdk', { runningAgentCount: 0 })
    await poll()
    expect(has('runtime-claude_agent_sdk-blocked')).toBe(false)
    expect(get('runtime-claude_agent_sdk-update').attributes('aria-disabled')).toBeUndefined()
  })

  it("offers Sign in on a remote node that can open a browser on its own desktop, finished in that node's browser", async () => {
    Object.assign(node, { isEmbeddedWindow: false, entryId: 'docker-1' })
    set('claude_agent_sdk', { accounts: accounts('SIGNED_OUT'), runningAgentCount: 1 })
    await mountPage()
    expect(textOf(get('agent-runtimes-node'))).toBe('Docker Node · Remote node')
    expect(textOf(get('agent-runtimes-remote-note'))).toBe(
      "Sign-in opens the browser on that node; finish it in the Computers tab. Update these runtimes on that node's computer.",
    )
    expect(get('runtime-codex_app_server-signin-button').attributes('aria-label')).toBe('Sign in Codex App Server')
    expect(textOf(get('runtime-claude_agent_sdk-signin-hint'))).toBe('Sign in from its command line on that node.')
    expect(has('runtime-claude_agent_sdk-signin-button')).toBe(false)
    // No Update and no blocked-update line on a remote node (REQ-005).
    expect(has('runtime-claude_agent_sdk-update')).toBe(false)
    expect(has('runtime-claude_agent_sdk-blocked')).toBe(false)
    expect(textOf(get('runtime-claude_agent_sdk-status'))).toBe('Update available (version 2.1.304)')
    expect(wrapper!.findAll('[data-testid$="-actions"] button').map((button) => button.attributes('data-testid')))
      .toEqual(['runtime-codex_app_server-signin-button'])

    io.mutate.mockClear()
    await get('runtime-codex_app_server-signin-button').trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'StartAgentRuntimeSignIn', variables: { accountId: 'default', runtimeKind: 'codex_app_server' } }])
    set('codex_app_server', { operation: { accountId: 'default', kind: 'SIGN_IN', state: 'RUNNING', command: null, step: null, fromVersion: null, toVersion: null, error: null } })
    await poll()
    expect(get('runtime-codex_app_server-signin-button').text()).toBe('Signing in…')
    expect(textOf(get('runtime-codex_app_server-signin-waiting'))).toBe('Finish signing in to Codex App Server in the browser on that node (Computers tab).')
    io.mutate.mockClear()
    await get('runtime-codex_app_server-signin-cancel').trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'CancelAgentRuntimeSignIn', variables: { accountId: 'default', runtimeKind: 'codex_app_server' } }])

    set('codex_app_server', { operation: { accountId: 'default', kind: 'SIGN_IN', state: 'DID_NOT_FINISH', command: null, step: null, fromVersion: null, toVersion: null, error: null } })
    await poll(BUSY_POLL_MS)
    expect(textOf(get('runtime-codex_app_server-signin-failed'))).toBe("Sign-in didn't finish. Try again.")
    set('codex_app_server', { operation: { accountId: 'default', kind: 'SIGN_IN', state: 'RUNNING', command: null, step: null, fromVersion: null, toVersion: null, error: null } })
    await poll()
    set('codex_app_server', { operation: null, accounts: accounts('SIGNED_IN') })
    await poll(BUSY_POLL_MS)
    expect(textOf(get('runtime-codex_app_server-signin'))).toBe('Signed in')
    expect(get('agent-runtimes-announce').text()).toBe('Codex App Server is signed in.')
  })

  it('keeps a remote node that cannot open a browser status only: no Update, no Sign in, no sign-in hint', async () => {
    Object.assign(node, { isEmbeddedWindow: false, entryId: 'docker-1' })
    browserAvailable = false
    set('claude_agent_sdk', { accounts: accounts('SIGNED_OUT'), runningAgentCount: 1 })
    await mountPage()
    expect(textOf(get('agent-runtimes-node'))).toBe('Docker Node · Remote node')
    expect(textOf(get('agent-runtimes-remote-note'))).toBe("Update these runtimes on that node's computer.")
    expect(wrapper!.findAll('[data-testid$="-actions"] button')).toHaveLength(0)
    expect(has('runtime-claude_agent_sdk-signin-hint')).toBe(false)
    expect(has('runtime-claude_agent_sdk-blocked')).toBe(false)
    expect(textOf(get('runtime-claude_agent_sdk-status'))).toBe('Update available (version 2.1.304)')
    expect(has('runtime-grok_build-install-link')).toBe(true)
  })

  it("offers Sign in and Update on the desktop's own node whatever its server reports about a browser", async () => {
    browserAvailable = false
    set('claude_agent_sdk', { accounts: accounts('SIGNED_OUT') })
    await mountPage()
    expect(has('agent-runtimes-remote-note')).toBe(false)
    expect(get('runtime-codex_app_server-signin-button').attributes('aria-label')).toBe('Sign in Codex App Server')
    expect(textOf(get('runtime-claude_agent_sdk-signin-hint'))).toBe('Sign in from its command line.')
    expect(get('runtime-claude_agent_sdk-update').attributes('aria-label')).toBe('Update Claude Agent SDK')
  })

  describe('on a node that installs its own agent runtimes (autobyteus-344)', () => {
    beforeEach(() => {
      installMode = 'NODE'
      Object.assign(node, { isEmbeddedWindow: false, entryId: 'docker-1' })
    })

    it('updates from a remote window and says the node installs a missing runtime itself', async () => {
      await mountPage()
      expect(textOf(get('agent-runtimes-description'))).toBe(
        'The agent runtimes AutoByteus uses on this node. The node installs and updates them itself; use Update to update one now, or go back to its previous version.',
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

    it('goes back to the previous version, then shows the skipped newest version without Update', async () => {
      set('claude_agent_sdk', { installedVersion: '2.1.304', updates: updates('UP_TO_DATE', '2.1.304'), previousVersion: '2.1.302' })
      await mountPage()
      const usePrevious = get('runtime-claude_agent_sdk-use-previous')
      expect(usePrevious.text()).toBe('Use previous version (2.1.302)')
      expect(usePrevious.attributes('aria-label')).toBe('Use previous version (2.1.302) Claude Agent SDK')
      expect(has('runtime-codex_app_server-use-previous')).toBe(false)
      io.mutate.mockClear()
      await usePrevious.trigger('click')
      await flushPromises()
      expect(mutations()).toEqual([{ name: 'UseAgentRuntimePreviousVersion', variables: { runtimeKind: 'claude_agent_sdk' } }])

      set('claude_agent_sdk', { operation: { accountId: null, kind: 'USE_PREVIOUS', state: 'RUNNING', command: 'use claude 2.1.302', step: null, fromVersion: '2.1.304', toVersion: null, error: null } })
      await poll()
      expect(get('runtime-claude_agent_sdk-updating').text()).toBe('Going back…')
      expect(has('runtime-claude_agent_sdk-use-previous')).toBe(false)

      set('claude_agent_sdk', {
        installedVersion: '2.1.302', previousVersion: null,
        updates: updates('UP_TO_DATE', '2.1.304'),
        skippedVersion: { version: '2.1.304', reason: 'WENT_BACK' },
        operation: { accountId: null, kind: 'USE_PREVIOUS', state: 'SUCCEEDED', command: 'use claude 2.1.302', step: null, fromVersion: '2.1.304', toVersion: '2.1.302', error: null },
      })
      await poll(BUSY_POLL_MS)
      expect(textOf(get('runtime-claude_agent_sdk-updated'))).toBe('Went back from 2.1.304 to 2.1.302.')
      expect(get('agent-runtimes-announce').text()).toBe('Claude Agent SDK is back on 2.1.302.')
      expect(has('runtime-claude_agent_sdk-update')).toBe(false)
    })

    it('names a version skipped after a failed check, offers no Update for it, and announces a failed return', async () => {
      set('claude_agent_sdk', {
        installedVersion: '2.1.302', previousVersion: '2.1.300',
        updates: updates('UPDATE_AVAILABLE', '2.1.304'),
        skippedVersion: { version: '2.1.304', reason: 'FAILED_CHECK' },
      })
      await mountPage()
      expect(textOf(get('runtime-claude_agent_sdk-status'))).toBe('Version 2.1.304 skipped: it did not start on this node.')
      expect(has('runtime-claude_agent_sdk-update')).toBe(false)
      set('claude_agent_sdk', { operation: { accountId: null, kind: 'USE_PREVIOUS', state: 'RUNNING', command: 'use claude 2.1.300', step: null, fromVersion: '2.1.302', toVersion: null, error: null } })
      await poll()
      set('claude_agent_sdk', { operation: { accountId: null, kind: 'USE_PREVIOUS', state: 'FAILED', command: 'use claude 2.1.300', step: null, fromVersion: '2.1.302', toVersion: null, error: 'claude 2.1.300 did not start on this node; 2.1.302 stays in use.' } })
      await poll(BUSY_POLL_MS)
      expect(get('runtime-claude_agent_sdk-update-failed').findAll('p').map(textOf)).toEqual([
        "Couldn't go back. Version 2.1.302 is in use.", 'claude 2.1.300 did not start on this node; 2.1.302 stays in use.',
      ])
      expect(get('agent-runtimes-announce').text()).toBe('Claude Agent SDK could not go back to its previous version.')
    })

    it('keeps Use previous version inert while that runtime has running agents', async () => {
      set('claude_agent_sdk', { installedVersion: '2.1.304', updates: updates('UP_TO_DATE', '2.1.304'), previousVersion: '2.1.302', runningAgentCount: 1 })
      await mountPage()
      io.mutate.mockClear()
      const usePrevious = get('runtime-claude_agent_sdk-use-previous')
      expect(usePrevious.attributes('aria-disabled')).toBe('true')
      expect(textOf(get('runtime-claude_agent_sdk-blocked'))).toBe('Unavailable while 1 agent is running.')
      await usePrevious.trigger('click')
      expect(io.mutate).not.toHaveBeenCalled()
    })
  })

  it('checks again on request, polls fast while rows check, and announces when all are done', async () => {
    await mountPage()
    io.mutate.mockClear()
    set('claude_agent_sdk', { updates: updates('CHECKING', null) })
    await get('agent-runtimes-check-again').trigger('click')
    await flushPromises()
    expect(mutations()).toEqual([{ name: 'CheckAgentRuntimes', variables: undefined }])
    const button = get('agent-runtimes-check-again')
    expect(button.text()).toBe('Checking…')
    expect(button.attributes('disabled')).toBeDefined()
    expect(textOf(get('runtime-claude_agent_sdk-status'))).toBe('Checking for updates…')
    expect(has('agent-runtimes-checked')).toBe(false)

    const queries = io.query.mock.calls.length
    set('claude_agent_sdk', { updates: updates('UPDATE_AVAILABLE', '2.1.304') })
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
