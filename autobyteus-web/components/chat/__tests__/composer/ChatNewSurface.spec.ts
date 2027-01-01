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
    {
      locale: 'en',
      lines: ["You haven't imported the AutoByteus agent package yet.", 'Import it in Settings to get ready‑made agents and agent teams.'],
      links: ['AutoByteus agent package', 'Import it in Settings'],
    },
    {
      locale: 'zh-CN',
      lines: ['你还没有导入 AutoByteus 智能体包。', '在设置中导入，即可获得现成的智能体和智能体团队。'],
      links: ['AutoByteus 智能体包', '在设置中导入'],
    },
  ] as const)('offers GitHub and the prefilled import above the title once absence is known: $locale', async ({ locale, lines, links }) => {
    await useLocalization().setPreference(locale)
    query.mockResolvedValueOnce({ data: { agentPackages: [builtIn] } })
    const { wrapper, router } = openChat()
    expect(wrapper.findComponent({ name: 'RunDraftComposer' }).exists()).toBe(true)
    expect(wrapper.find(hintSelector).exists()).toBe(false)
    await flushPromises()

    const hint = wrapper.get(hintSelector)
    const title = wrapper.get('[data-test="chat-new-target"]')
    expect(hint.element.compareDocumentPosition(title.element)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(hint.findAll('p').map((p) => p.text())).toEqual(lines)
    expect(hint.findAll('a').map((a) => a.text())).toEqual(links)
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

  it('keeps the hint in place while starting a message', async () => {
    query.mockResolvedValueOnce({ data: { agentPackages: [builtIn] } })
    const { wrapper, draft } = openChat()
    await flushPromises()
    const hint = wrapper.get(hintSelector).element
    draft.starting = true
    await nextTick()
    expect(wrapper.get(hintSelector).element).toBe(hint)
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
