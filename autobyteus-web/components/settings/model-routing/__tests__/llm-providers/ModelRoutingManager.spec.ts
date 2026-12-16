import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { reactive } from 'vue'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'

const io = vi.hoisted(() => ({ query: vi.fn(), mutate: vi.fn() }))
const nav = vi.hoisted(() => ({ push: vi.fn(async () => undefined), replace: vi.fn(async () => undefined) }))
const route = vi.hoisted(() => ({ query: {} as Record<string, string> }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io }))
vi.mock('vue-router', () => ({ RouterLink: { props: ['to'], template: '<a><slot /></a>' }, useRoute: () => route, useRouter: () => nav }))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ isEmbeddedWindow: true, entryId: 'embedded-local', bindingRevision: 0, lastReadyError: null, waitForBoundBackendReady: async () => true }),
}))
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ getEntryById: () => ({ name: 'Embedded Node' }) }) }))
/**
 * The app's model catalog (autobyteus-313), synthesized: catalog labels for some models, and the Codex model's schema
 * with a reasoning effort (thinking) and a Fast option (another model option).
 */
const catalog = vi.hoisted(() => {
  const labels: Record<string, string> = { 'codex_app_server:gpt-sol': 'GPT Sol', 'claude_agent_sdk:sonnet': 'Claude Sonnet', 'claude_agent_sdk:opus': 'Claude Opus' }
  const codexSchema = {
    reasoning_effort: { type: 'string', enum: ['low', 'medium', 'high'], default: 'medium' },
    service_tier: { type: 'string', enum: ['fast'], title: 'Fast mode' },
  }
  /** Like the real catalog store, a read without a runtime throws ("runtimeKind is required"). */
  const runtimeRequired = (runtimeKind: string) => { if (!runtimeKind) throw new Error('runtimeKind is required') }
  return {
    codexSchema,
    ensureCatalog: vi.fn(),
    modelLabel: (runtimeKind: string, id: string) => { runtimeRequired(runtimeKind); return labels[`${runtimeKind}:${id}`] ?? id },
    findModel: (runtimeKind: string, id: string) => { runtimeRequired(runtimeKind); return labels[`${runtimeKind}:${id}`] ? { label: labels[`${runtimeKind}:${id}`] } : null },
    schemaFor: (runtimeKind: string, id: string | null | undefined) => { runtimeRequired(runtimeKind); return runtimeKind === 'codex_app_server' && id ? codexSchema : null },
  }
})
vi.mock('~/composables/chat/useChatModelCatalog', () => ({ useChatModelCatalog: () => catalog }))

import ModelRoutingManager from '../../ModelRoutingManager.vue'
import type { ModelRoutingStatus, RouterRequest } from '~/types/modelRouting'
import { explicitChatModelConfig } from '~/utils/runSettings/explicitModelConfig'

/** The app's launch controls, stubbed to their props and events (their own behavior is the chat components' specs). */
const ChatModelMenu = {
  name: 'ChatModelMenu',
  props: ['runtimeKind', 'llmModelIdentifier', 'modelLabel', 'placement', 'align'],
  emits: ['select'],
  template: '<button type="button" data-testid="stub-model-menu" @click="$emit(\'select\', { runtimeKind: \'codex_app_server\', llmModelIdentifier: \'gpt-sol\' })">{{ modelLabel }}</button>',
}
const ChatThinkingControl = {
  name: 'ChatThinkingControl', props: ['schema', 'llmConfig', 'placement', 'align'], emits: ['update'],
  template: '<button type="button" data-testid="stub-thinking" @click="$emit(\'update\', { ...(llmConfig || {}), reasoning_effort: \'high\' })">thinking</button>',
}
const ChatModelOptionControl = {
  name: 'ChatModelOptionControl', props: ['option', 'placement', 'align'], emits: ['update'],
  template: '<button type="button" :data-testid="`stub-option-${option.key}`" @click="$emit(\'update\', option.onValue)">{{ option.title }}</button>',
}

/**
 * autobyteus-32 REQ-010 / UI/UX specification UIS-001..003, TR-001..013: the Model Routing page against the server's
 * JSON answers (synthesized). The Runtimes tab is `AgentRuntimesNowSection.spec.ts`.
 */
const status = (overrides: Partial<ModelRoutingStatus> = {}): ModelRoutingStatus => ({
  enabled: true, autoApprove: false, timeLimitMinutes: 10, routerLaunch: { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-sol', llmConfig: { reasoning_effort: 'medium' } }, active: true,
  lastFailedRequest: null, reasonCode: null, reasonParams: {}, reasonText: null, agentRunId: 'router_run_1', ...overrides,
})
const request: RouterRequest = {
  requestId: 'rq_00000001', kind: 'usage_limit', outcome: 'failed',
  routerRunId: 'router_run_1', agents: [{ agent: 'Writer', agentDefinitionId: 'writer' }],
  subject: { kind: 'usage_limit', from: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'opus' } },
  endedAt: '2026-12-16T10:01:00Z', openedAt: '2026-12-16T10:00:00Z',
  outcomeReason: { code: 'TURN_FAILED', detail: 'The model is overloaded. Try again.' }, choices: [],
}
let current: ModelRoutingStatus
let wrapper: VueWrapper | null = null
const mountPage = async () => {
  wrapper = mount(ModelRoutingManager, { attachTo: document.body, global: { stubs: {
    NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' }, ChatModelMenu, ChatThinkingControl, ChatModelOptionControl,
  } } })
  await flushPromises()
  return wrapper
}
const get = (id: string) => wrapper!.get(`[data-testid="${id}"]`)
const has = (id: string) => wrapper!.find(`[data-testid="${id}"]`).exists()
const queryNames = () => io.query.mock.calls.map(([options]) => options.query.definitions[0].name.value)

describe('Settings → Model Routing (autobyteus-32)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    route.query = reactive({})
    current = status()
    io.query.mockImplementation(async ({ query, variables }) => {
      const name = query.definitions[0].name.value
      if (name === 'ModelRoutingRequests') {
        return { data: { modelRoutingRequests: { requests: variables.kind === 'start' ? [] : [request], nextBefore: null } } }
      }
      if (name === 'ModelRoutingStatus') return { data: { modelRoutingStatus: current } }
      throw new Error(`unexpected query ${name}`)
    })
    io.mutate.mockImplementation(async ({ mutation, variables }) => {
      const name = mutation.definitions[0].name.value
      if (name === 'SetModelRoutingEnabled') { current = status({ enabled: variables.enabled }); return { data: { setModelRoutingEnabled: current } } }
      if (name === 'SetModelRoutingAutoApprove') { current = status({ autoApprove: variables.enabled }); return { data: { setModelRoutingAutoApprove: current } } }
      if (name === 'SetModelRoutingTimeLimit') { current = status({ timeLimitMinutes: variables.minutes }); return { data: { setModelRoutingTimeLimit: current } } }
      if (name === 'SetModelRouterLaunch') { current = status({ routerLaunch: variables }); return { data: { setModelRouterLaunch: current } } }
      if (name === 'OpenModelRouterAgent') return { data: { openModelRouterAgent: 'router_run_1' } }
      throw new Error(`unexpected mutation ${name}`)
    })
  })
  afterEach(async () => { wrapper?.unmount(); wrapper = null; document.body.innerHTML = ''; await localizationRuntime.setPreference('en') })

  it('VIS-002 / TR-001: off, the page opens on Configuration with its fields and Talk to the router disabled; the switch turns it on', async () => {
    current = status({ enabled: false, active: false, reasonCode: 'OFF', reasonText: 'Model Routing is off' })
    await mountPage()
    expect(get('model-routing-switch').attributes('aria-checked')).toBe('false')
    expect(get('model-routing-tab-setup').attributes('aria-selected')).toBe('true')
    // autobyteus-313: the launch controls are present but not usable while Model Routing is off.
    expect(get('model-routing-router-row').attributes('aria-disabled')).toBe('true')
    expect(get('model-routing-router-row').attributes('inert')).toBeDefined()
    expect(get('model-routing-open-conversation').attributes('disabled')).toBeDefined()
    expect(has('model-routing-status')).toBe(false)
    await get('model-routing-switch').trigger('click')
    await flushPromises()
    expect(io.mutate).toHaveBeenCalledWith(expect.objectContaining({ variables: { enabled: true } }))
    expect(get('model-routing-switch').attributes('aria-checked')).toBe('true')
  })

  it('autobyteus-675 W9, autobyteus-771: the Model Routing switch and auto-approve; the page says what on and off mean (en, zh-CN); no usage-limit switch', async () => {
    current = status({ enabled: false, active: false, reasonCode: 'OFF', reasonText: 'Model Routing is off' })
    await mountPage()
    expect(wrapper!.findAll('[role="switch"]').map((item) => item.attributes('data-testid'))).toEqual(['model-routing-switch', 'model-routing-auto-approve'])
    expect(has('model-routing-usage-limit-switch-row')).toBe(false)
    const description = wrapper!.get('[data-testid="settings-model-routing-panel"] header p').text()
    expect(description).toBe('The router picks a model when an agent has none, or hits its limit.')
    await localizationRuntime.setPreference('zh-CN')
    await flushPromises()
    expect(wrapper!.text()).toContain('智能体没有可用模型或达到用量上限时，由路由器选择模型。')
    expect(wrapper!.findAll('[role="switch"]')).toHaveLength(2)
  })

  it('VIS-003 / AC-001, AC-002: on but not set: the app\'s model menu (no native select) saves runtime, model and the model\'s settings made explicit', async () => {
    current = status({ enabled: false, routerLaunch: null, active: false, reasonCode: 'ROUTER_NOT_SET' })
    await mountPage()
    // autobyteus-771: on but not configured is effectively off; the switch waits, saying why, and the router can be chosen.
    expect(get('model-routing-not-configured').text()).toContain('Choose the router\'s model first.')
    expect(get('model-routing-switch').attributes('disabled')).toBeDefined()
    expect(get('model-routing-switch').attributes('aria-describedby')).toBe('model-routing-not-configured')
    expect(get('model-routing-auto-approve').attributes('disabled')).toBeDefined()
    expect(get('model-routing-setup').find('select').exists()).toBe(false)
    expect(get('model-routing-router-row').attributes('aria-disabled')).toBeUndefined()
    const menu = wrapper!.getComponent(ChatModelMenu)
    expect(menu.props()).toMatchObject({ runtimeKind: '', llmModelIdentifier: '', modelLabel: '', placement: 'auto', align: 'left' })
    await get('stub-model-menu').trigger('click')
    await flushPromises()
    expect(io.mutate).toHaveBeenCalledWith(expect.objectContaining({ variables: {
      runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-sol', llmConfig: explicitChatModelConfig(catalog.codexSchema, null),
    } }))
  })

  it('AC-001, AC-002: the saved launch shows in the menu, thinking and option controls; each change saves the launch with the new settings', async () => {
    route.query.tab = 'setup'
    await mountPage()
    expect(wrapper!.getComponent(ChatModelMenu).props()).toMatchObject({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-sol', modelLabel: 'GPT Sol' })
    expect(wrapper!.getComponent(ChatThinkingControl).props()).toMatchObject({ schema: catalog.codexSchema, llmConfig: { reasoning_effort: 'medium' } })
    expect(catalog.ensureCatalog).toHaveBeenCalledWith('codex_app_server')
    await get('stub-thinking').trigger('click')
    await flushPromises()
    expect(io.mutate).toHaveBeenLastCalledWith(expect.objectContaining({ variables: {
      runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-sol', llmConfig: { reasoning_effort: 'high' },
    } }))
    await get('stub-option-service_tier').trigger('click')
    await flushPromises()
    expect(io.mutate).toHaveBeenLastCalledWith(expect.objectContaining({ variables: {
      runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-sol', llmConfig: { reasoning_effort: 'high', service_tier: 'fast' },
    } }))
  })

  it('a refused save shows the server\'s message and keeps the saved launch', async () => {
    route.query.tab = 'setup'
    await mountPage()
    io.mutate.mockRejectedValueOnce(new Error('The model settings are invalid: reasoning_effort must be one of low, medium, high'))
    await get('stub-thinking').trigger('click')
    await flushPromises()
    expect(get('model-routing-error').text()).toBe('The model settings are invalid: reasoning_effort must be one of low, medium, high')
    expect(wrapper!.getComponent(ChatThinkingControl).props('llmConfig')).toEqual({ reasoning_effort: 'medium' })
  })

  it('VIS-004 / AC-004: the router\'s model blocked: the problem line names it as the model menu does and says until when', async () => {
    current = status({ routerLaunch: { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-sol', llmConfig: null }, active: false, reasonCode: 'MODEL_BLOCKED',
      reasonParams: { runtime: 'codex_app_server', model: 'gpt-sol', until: '2026-10-27T04:00:00.000Z', limit: '5-hour' } })
    route.query.tab = 'setup'
    await mountPage()
    expect(get('model-routing-status').text()).toMatch(/Router blocked until .+ · GPT Sol \(5-hour\)/)
  })

  it('TR-005: Talk to the router opens the Model Router agent\'s run by its ID', async () => {
    route.query.tab = 'setup'
    await mountPage()
    await get('model-routing-open-conversation').trigger('click')
    await flushPromises()
    expect(nav.push).toHaveBeenCalledWith({ path: '/chat', query: { id: 'router_run_1' } })
  })

  it('shows requests, filters before paging and focuses the latest failure across filters', async () => {
    current = status({ lastFailedRequest: { requestId: request.requestId, at: request.endedAt, ...request.outcomeReason! } })
    await mountPage()
    expect(wrapper!.findAll('[role="tab"]')).toHaveLength(3)
    expect(wrapper!.text()).toContain('Claude Opus limit')
    expect(get('model-routing-failure').text()).toContain('Router failed: the model is overloaded')
    await get('model-routing-tab-control').get('select').setValue('start')
    await flushPromises()
    expect(wrapper!.text()).toContain('Nothing matches.')
    await get('model-routing-failure').get('button').trigger('click')
    await flushPromises()
    expect(io.query).toHaveBeenLastCalledWith(expect.objectContaining({ variables: { limit: 12, before: null, kind: null, outcome: null } }))
    expect(document.activeElement?.id).toBe('routing-request-' + request.requestId)
    expect(wrapper!.text()).toContain('Try again.')
    expect(wrapper!.text()).toContain('Router conversation')
  })

  // autobyteus-771 contract § 3: auto-approve, only while Model Routing is effectively on.
  it('auto-approve: off by default; usable while on, it saves the new value; disabled while Model Routing is off', async () => {
    await mountPage()
    expect(get('model-routing-auto-approve').attributes('aria-checked')).toBe('false')
    expect(get('model-routing-auto-approve').attributes('disabled')).toBeUndefined()
    await get('model-routing-auto-approve').trigger('click')
    await flushPromises()
    expect(io.mutate).toHaveBeenCalledWith(expect.objectContaining({ variables: { enabled: true } }))
    expect(io.mutate.mock.calls.at(-1)![0].mutation.definitions[0].name.value).toBe('SetModelRoutingAutoApprove')
    expect(get('model-routing-auto-approve').attributes('aria-checked')).toBe('true')
    wrapper!.unmount()
    current = status({ enabled: false, active: false, reasonCode: 'OFF', reasonText: 'Model Routing is off' })
    await mountPage()
    expect(get('model-routing-auto-approve').attributes('disabled')).toBeDefined()
    expect(has('model-routing-not-configured')).toBe(false)
    expect(get('model-routing-switch').attributes('disabled')).toBeUndefined()
  })

  it('saves whole minutes from 1 to 30 and restores the saved value on error', async () => {
    await mountPage()
    const field = get('model-routing-time-limit')
    const select = field.element as HTMLSelectElement
    expect(select.value).toBe('10')
    expect([...select.options].map(option => Number(option.value))).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
    await field.setValue('30')
    await flushPromises()
    expect(io.mutate).toHaveBeenCalledWith(expect.objectContaining({ variables: { minutes: 30 } }))
    expect(select.value).toBe('30')
    io.mutate.mockRejectedValueOnce(new Error('Save failed'))
    await field.setValue('1')
    await flushPromises()
    expect(select.value).toBe('30')
    expect(get('model-routing-error').text()).toContain('Save failed')
  })

  it('off with no router chosen: the switch stays usable (turning it on then asks for the router); the router row waits for the switch', async () => {
    current = status({ enabled: false, routerLaunch: null, active: false, reasonCode: 'OFF', reasonText: 'Model Routing is off' })
    route.query.tab = 'setup'
    await mountPage()
    expect(get('model-routing-switch').attributes('disabled')).toBeUndefined()
    expect(has('model-routing-time-limit')).toBe(false)
    expect(get('model-routing-router-row').attributes('aria-disabled')).toBe('true')
  })
})
