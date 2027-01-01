import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { nextTick, reactive } from 'vue'
import { createMemoryHistory, createRouter, RouterLink } from 'vue-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useLocalization } from '~/composables/useLocalization'
import ChatNewSurface from '../../ChatNewSurface.vue'

const { query, useChatDraftStore } = vi.hoisted(() => ({ query: vi.fn(), useChatDraftStore: vi.fn() }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ waitForBoundBackendReady: async () => true }),
}))
vi.mock('~/stores/chatDraftStore', () => ({ useChatDraftStore }))

const url = 'https://github.com/AutoByteus/autobyteus-agents'
const builtIn = { source: '/node/data' }
const hintSelector = '[data-test="chat-package-hint"]'

const openChat = () => {
  const draft = reactive({
    target: { kind: 'agent', agentDefinitionId: 'autobyteus-daily-assistant' },
    context: { config: {}, state: { runId: 'temp-chat' } },
    projectChoice: { projectId: null },
    starting: false,
  })
  useChatDraftStore.mockReturnValue({ ensureDraft: vi.fn(), draft })
  const routes = ['/', '/settings'].map((path) => ({ path, component: { template: '<div />' } }))
  const router = createRouter({ history: createMemoryHistory(), routes })
  const wrapper = mount(ChatNewSurface, {
    global: {
      plugins: [createPinia(), router],
      components: { NuxtLink: RouterLink },
      stubs: { RunDraftComposer: true, RunTargetSwitcher: true },
      mocks: { $t: useLocalization().t },
    },
  })
  return { wrapper, router, draft }
}

afterEach(async () => {
  vi.clearAllMocks()
  await useLocalization().setPreference('en')
})

describe('New chat package hint', () => {
  it.each([
    ['en', "You haven't imported the ready-made agents and agent teams yet.", 'Import in Settings', 'View on GitHub'],
    ['zh-CN', '你还没有导入现成的智能体和智能体团队。', '在设置中导入', '在 GitHub 上查看'],
  ] as const)('offers the prefilled import before the GitHub link once absence is known: %s', async (locale, sentence, action, link) => {
    await useLocalization().setPreference(locale)
    query.mockResolvedValueOnce({ data: { agentPackages: [builtIn] } })
    const { wrapper, router } = openChat()
    expect(wrapper.findComponent({ name: 'RunDraftComposer' }).exists()).toBe(true)
    expect(wrapper.find(hintSelector).exists()).toBe(false)
    await flushPromises()

    const hint = wrapper.get(hintSelector)
    expect(hint.get('p').text()).toBe(sentence)
    expect(hint.findAll('a').map((a) => a.text())).toEqual([action, link])
    const github = hint.get('[data-test="chat-package-github"]')
    expect(github.attributes('href')).toBe(url)
    expect(github.attributes('title')).toBe(url)
    expect(github.attributes('target')).toBe('_blank')
    await hint.get('[data-test="chat-package-import"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/settings')
    expect(router.currentRoute.value.query).toEqual({ section: 'agent-packages', source: url })
    wrapper.unmount()
  })

  it('hides the hint while sending, then restores it if the draft stays after a failed start', async () => {
    query.mockResolvedValueOnce({ data: { agentPackages: [builtIn] } })
    const { wrapper, draft } = openChat()
    await flushPromises()
    expect(wrapper.find(hintSelector).exists()).toBe(true)
    draft.starting = true
    await nextTick()
    expect(wrapper.find(hintSelector).exists()).toBe(false)
    draft.starting = false
    await nextTick()
    expect(wrapper.find(hintSelector).exists()).toBe(true)
    expect(query).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('leaves the composer alone when the package is present', async () => {
    query.mockResolvedValueOnce({ data: { agentPackages: [builtIn, { source: url }] } })
    const { wrapper } = openChat()
    await flushPromises()
    expect(query).toHaveBeenCalledOnce()
    expect(wrapper.find(hintSelector).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'RunDraftComposer' }).exists()).toBe(true)
    wrapper.unmount()
  })
})
