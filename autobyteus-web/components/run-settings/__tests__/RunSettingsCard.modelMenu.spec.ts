import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import type { RunMemberNode } from '~/utils/runSettings/runMemberTree'
import RunSettingsCard from '../RunSettingsCard.vue'
import RunSubjectCard from '../RunSubjectCard.vue'

// Stub discovery, not the card's catalog prop: a supplied catalog already used drill-in.
vi.mock('~/composables/chat/useChatModelCatalog', () => ({
  useChatModelCatalog: () => ({
    runtimes: ref([{ runtimeKind: 'codex_app_server', label: 'Codex App Server', enabled: true }]),
    ensureAvailability: vi.fn(),
    ensureCatalog: vi.fn(),
    refreshCatalog: vi.fn(),
    catalogRefreshing: () => false,
    catalogRefreshFailed: () => false,
    catalogState: () => 'ready',
    modelLabel: (_runtime: string, id: string) => id,
    modelCount: () => 1,
    modelGroups: () => [{ providerName: 'Codex', models: [
      { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-test', label: 'GPT Test' },
    ] }],
  }),
}))

const values = {
  runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'opus', llmConfig: null, workspace: null, autoExecuteTools: false,
}
const member: RunMemberNode = {
  key: '/writer', kind: 'agent', name: 'Writer', isCoordinator: false, values, parentValues: values,
  fields: ['model'], customized: {}, customizedOptionKeys: [], modelRequired: false, launchNotes: [], children: [],
}

enableAutoUnmount(afterEach)
afterEach(() => vi.unstubAllGlobals())

describe('desktop settings model menu', () => {
  it.each(['focused Team member', 'root Agent'])('opens models in place and applies only a choice (%s)', async (surface) => {
    vi.stubGlobal('innerWidth', 1440)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: {} }] })
    const options = { attachTo: document.body, global: { plugins: [createPinia(), router] } }
    const card = surface === 'root Agent'
      ? mount(RunSettingsCard, { ...options, props: { values, fields: ['model'] } })
      : mount(RunSubjectCard, { ...options, props: { node: member, locked: {} } })
    const trigger = card.get('[data-test="chat-model-trigger"]')
    const runtime = '[data-test="chat-runtime-codex_app_server"]'
    const menu = '[data-test="chat-model-menu"]'

    await trigger.trigger('click')
    await flushPromises()
    card.get(runtime).element.parentElement!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(card.find('[data-test="chat-model-submenu"]').exists()).toBe(false)
    await card.get(runtime).trigger('click')
    const back = card.get(menu).get('[data-test="chat-model-drill-back"]')
    expect(back.text()).toContain('Codex App Server')
    expect(card.find(runtime).exists()).toBe(false)
    expect(card.get(menu).get('[role="menuitemradio"]').text()).toContain('GPT Test')

    await back.trigger('click')
    expect(card.find(runtime).exists()).toBe(true)
    await card.get(runtime).trigger('keydown', { key: 'Escape' })
    expect(card.find(menu).exists()).toBe(false)
    await trigger.trigger('click')
    await card.get(runtime).trigger('click')
    document.body.dispatchEvent(new MouseEvent('mousedown'))
    await nextTick()
    expect(card.find(menu).exists()).toBe(false)
    expect(card.emitted('change')).toBeUndefined()

    await trigger.trigger('click')
    await card.get(runtime).trigger('click')
    await card.get(menu).get('[role="menuitemradio"]').trigger('click')
    expect(card.find(menu).exists()).toBe(false)
    expect(card.emitted('change')).toEqual([[
      { field: 'model', choice: { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-test' } },
    ]])
  })
})
