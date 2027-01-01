import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter, RouterLink } from 'vue-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '~/localization/messages/en/chat'
import zh from '~/localization/messages/zh-CN/chat'
import ChatNewSurface from '../../ChatNewSurface.vue'

const { query } = vi.hoisted(() => ({ query: vi.fn() }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ waitForBoundBackendReady: async () => true }),
}))
vi.mock('~/stores/chatDraftStore', () => ({
  useChatDraftStore: () => ({
    ensureDraft: vi.fn(),
    draft: {
      target: { kind: 'agent', agentDefinitionId: 'autobyteus-daily-assistant' },
      context: { config: {}, state: { runId: 'temp-chat' } },
      projectChoice: { projectId: null },
    },
  }),
}))

const url = 'https://github.com/AutoByteus/autobyteus-agents'
const builtIn = { source: '/node/data' }
const line = '[data-test="chat-new-package"]'

const openChat = (messages: typeof en | typeof zh) => {
  const routes = ['/', '/settings'].map((path) => ({ path, component: { template: '<div />' } }))
  const router = createRouter({ history: createMemoryHistory(), routes })
  const wrapper = mount(ChatNewSurface, {
    global: {
      plugins: [createPinia(), router],
      components: { NuxtLink: RouterLink },
      stubs: { RunDraftComposer: true, RunTargetSwitcher: true },
      mocks: { $t: (key: keyof typeof en) => messages[key] },
    },
  })
  return { wrapper, router }
}

afterEach(() => { vi.clearAllMocks() })

describe('New chat package line', () => {
  it.each([
    ['English', en, "You haven't imported the ready-made AutoByteus agents and agent teams yet. Import them in Settings."],
    ['Chinese', zh, '你还没有导入 AutoByteus 现成的智能体和智能体团队。在设置中导入。'],
  ] as const)('links to GitHub and the prefilled import: %s', async (_language, messages, sentence) => {
    query.mockResolvedValueOnce({ data: { agentPackages: [builtIn] } })
    const { wrapper, router } = openChat(messages)
    expect(wrapper.findComponent({ name: 'RunDraftComposer' }).exists()).toBe(true)
    expect(wrapper.find(line).exists()).toBe(false)
    await flushPromises()

    const hint = wrapper.get(line)
    expect(hint.text()).toBe(sentence)
    const github = hint.get('[data-test="autobyteus-package-github"]')
    expect(github.text()).toBe(messages['chat.new.package.link'])
    expect(github.attributes('href')).toBe(url)
    expect(github.attributes('target')).toBe('_blank')
    const settings = hint.get('[data-test="autobyteus-package-settings"]')
    expect(settings.text()).toBe(messages['chat.new.package.action'])
    await settings.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/settings')
    expect(router.currentRoute.value.query).toEqual({ section: 'agent-packages', source: url })
    wrapper.unmount()
  })

  it('leaves the composer alone when the package is present', async () => {
    query.mockResolvedValueOnce({ data: { agentPackages: [builtIn, { source: url }] } })
    const { wrapper } = openChat(en)
    await flushPromises()
    expect(query).toHaveBeenCalledOnce()
    expect(wrapper.find(line).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'RunDraftComposer' }).exists()).toBe(true)
    wrapper.unmount()
  })
})
