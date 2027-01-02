import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import AppLeftPanel from '../AppLeftPanel.vue'
import { useChatDraftStore } from '~/stores/chatDraftStore'
import { useAppLayoutStore } from '~/stores/appLayoutStore'
import { useAgentContextsStore } from '~/stores/agentContextsStore'
import { useLeftPanel } from '~/composables/useLeftPanel'

const {
  routeMock,
  routerMock,
  runStartMock,
  beginSelectionIntent,
} = vi.hoisted(() => ({
  routeMock: {
    path: '/agents',
    query: {} as Record<string, string>,
  },
  routerMock: {
    push: vi.fn().mockResolvedValue(undefined),
  },
  runStartMock: {
    newChat: vi.fn().mockResolvedValue(undefined),
    openChatDraft: vi.fn().mockResolvedValue(undefined),
  },
  beginSelectionIntent: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => routeMock,
  useRouter: () => routerMock,
}))

vi.mock('~/composables/runSettings/useRunStart', () => ({
  useRunStart: () => runStartMock,
}))

vi.mock('~/stores/agentSelectionStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('~/stores/agentSelectionStore')>()
  return {
    ...actual,
    useAgentSelectionStore: () => Object.assign(actual.useAgentSelectionStore(), { beginSelectionIntent }),
  }
})

vi.mock('~/components/workspace/history/RunSectionPanel.vue', () => ({
  default: {
    name: 'RunSectionPanel',
    props: { runShown: { type: Boolean, default: false } },
    emits: ['run-selected', 'run-created'],
    template: '<div></div>',
  },
}))

// The conversations have their own spec. Show which page each set belongs to.
vi.mock('~/components/builder/BuilderWorkRows.vue', () => ({
  default: {
    name: 'BuilderWorkRows',
    props: { page: String },
    emits: ['run-selected'],
    template: '<div data-test="builder-work-rows" :data-page="page"></div>',
  },
}))

describe('AppLeftPanel Component', () => {
  beforeEach(() => {
    routeMock.path = '/agents'
    routeMock.query = {}
    vi.clearAllMocks()
    window.localStorage.clear()
  })

  it('DI-001: the Chat nav and the new-chat pencil start New chat only through useRunStart.newChat', async () => {
    const wrapper = mount(AppLeftPanel, {
      global: {
        stubs: { Icon: true, RunSectionPanel: true },
        mocks: { $route: routeMock, $router: routerMock },
      },
    })
    const chatNav = wrapper.get('[data-test="app-left-panel-primary-nav"]').findAll('button')
      .find((button) => button.text().includes('Chat'))!
    await chatNav.trigger('click')
    await nextTick()
    expect(beginSelectionIntent).toHaveBeenCalledTimes(1)
    expect(runStartMock.newChat).toHaveBeenCalledTimes(1)

    await wrapper.get('[data-test="app-left-panel-new-chat"]').trigger('click')
    await nextTick()
    expect(beginSelectionIntent).toHaveBeenCalledTimes(2)
    expect(runStartMock.newChat).toHaveBeenCalledTimes(2)
    // Neither path pushes /chat itself; the intent owns the navigation.
    expect(routerMock.push).not.toHaveBeenCalledWith('/chat')
  })

  describe('Draft rows under the Chat row (chat-new-draft-kept-on-navigation)', () => {
    beforeEach(() => setActivePinia(createPinia()))
    const mountPanel = () => mount(AppLeftPanel, {
      global: { stubs: { Icon: true, RunSectionPanel: true }, mocks: { $route: routeMock, $router: routerMock } },
    })
    const chatRow = (wrapper: ReturnType<typeof mountPanel>) => wrapper.get('[data-test="app-left-panel-chat"]')
    const keepDraft = (text: string) => {
      const draft = useChatDraftStore().startNewChat()
      draft.context.requirement = text
      return draft
    }

    it('places the rows directly under the Chat row, before Agents', () => {
      routeMock.path = '/agents'
      keepDraft('kept draft')
      useChatDraftStore().startNewChat()
      const wrapper = mountPanel()

      const chatItem = chatRow(wrapper).element.closest('li')!
      const rows = wrapper.get('[data-test="chat-draft-rows"]').element
      expect(rows.parentElement).toBe(chatItem)
      expect(chatItem.nextElementSibling?.textContent).toContain('Agents')
      expect(wrapper.findAll('[data-test="chat-draft-row"]')).toHaveLength(1)
    })

    it('the Chat row is not selected while the open draft’s row is (REQ-003); a blank New chat selects it', async () => {
      routeMock.path = '/chat'
      const draft = keepDraft('open draft')
      const wrapper = mountPanel()
      expect(chatRow(wrapper).classes()).not.toContain('bg-gray-100')
      expect(wrapper.get('[data-test="chat-draft-row"]').attributes('aria-current')).toBe('page')

      useChatDraftStore().startNewChat()
      await nextTick()
      expect(chatRow(wrapper).classes()).toContain('bg-gray-100')
      expect(wrapper.find('[aria-current="page"]').exists()).toBe(false)
      expect(useChatDraftStore().drafts.map((entry) => entry.id)).toContain(draft.id)
    })

    it('a row opens its draft through the start intent and closes the narrow drawer', async () => {
      routeMock.path = '/chat'
      const draft = keepDraft('reopen me')
      useChatDraftStore().startNewChat()
      const closeMobileMenu = vi.spyOn(useAppLayoutStore(), 'closeMobileMenu')
      const wrapper = mountPanel()

      await wrapper.get('[data-test="chat-draft-row"]').trigger('click')
      await flushPromises()

      expect(beginSelectionIntent).toHaveBeenCalledTimes(1)
      expect(runStartMock.openChatDraft).toHaveBeenCalledWith(draft.id)
      expect(closeMobileMenu).toHaveBeenCalled()
      expect(routerMock.push).not.toHaveBeenCalled()
    })
  })

  // autobyteus-774 (REQ-001): Applications needs no setting; it is always in the navigation.
  it('always shows the Applications link', () => {
    const wrapper = mount(AppLeftPanel, {
      global: {
        stubs: {
          Icon: true,
          RunSectionPanel: true,
        },
        mocks: {
          $route: routeMock,
          $router: routerMock,
        },
      },
    })

    expect(wrapper.text()).toContain('Applications')
  })

  it('allows dragging the section handle upward to give workspaces more height', async () => {
    const wrapper = mount(AppLeftPanel, {
      attachTo: document.body,
      global: {
        stubs: {
          Icon: true,
          RunSectionPanel: true,
        },
        mocks: {
          $route: routeMock,
          $router: routerMock,
        },
      },
    })

    const sectionsContainer = wrapper.get('[data-test="app-left-panel-sections"]').element as HTMLElement
    Object.defineProperty(sectionsContainer, 'clientHeight', {
      configurable: true,
      value: 640,
    })

    const primaryNavSection = wrapper.get('[data-test="app-left-panel-primary-nav"]').element as HTMLElement
    const resizeHandle = wrapper.get('[data-test="app-left-panel-section-resize-handle"]')

    expect(primaryNavSection.style.height).toBe('240px')

    await resizeHandle.trigger('mousedown', { clientY: 320 })
    document.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientY: 200 }))
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    await nextTick()

    expect(primaryNavSection.style.height).toBe('56px')

    wrapper.unmount()
  })

  it('retires AgentOrg query ownership when a standalone Team row is selected', async () => {
    routeMock.path = '/workspace'
    routeMock.query = {
      rootSubjectKind: 'agent_org',
      definitionId: 'org-def',
      orgRunId: 'org-run',
      mode: 'active',
    }
    const wrapper = mount(AppLeftPanel, {
      global: { stubs: { Icon: true } },
    })

    wrapper.findComponent({ name: 'RunSectionPanel' }).vm.$emit(
      'run-selected',
      { type: 'team', runId: 'standalone-team-run' },
    )
    await nextTick()

    expect(routerMock.push).toHaveBeenCalledOnce()
    expect(routerMock.push).toHaveBeenCalledWith('/workspace')
  })

  it('draws each builder’s rows under its own menu item and routes a chosen conversation', async () => {
    routeMock.path = '/agents'
    const wrapper = mount(AppLeftPanel, {
      global: { stubs: { Icon: true, RunSectionPanel: true }, mocks: { $route: routeMock, $router: routerMock } },
    })
    const nav = wrapper.get('[data-test="app-left-panel-primary-nav"]')
    const rows = nav.findAll('[data-test="builder-work-rows"]')
    expect(rows.map(row => row.attributes('data-page'))).toEqual(['agentBuilder', 'appBuilder'])
    expect(rows[0]!.element.closest('li')?.textContent).toContain('Agent Builder')
    expect(rows[1]!.element.closest('li')?.textContent).toContain('App Builder')

    wrapper.findComponent({ name: 'BuilderWorkRows' }).vm.$emit('run-selected', { type: 'team', runId: 'built-team' })
    await nextTick()
    expect(routerMock.push).toHaveBeenCalledWith('/workspace')
  })

  it('does not replace an already plain standalone workspace route', async () => {
    routeMock.path = '/workspace'
    routeMock.query = {}
    const wrapper = mount(AppLeftPanel, {
      global: { stubs: { Icon: true } },
    })

    wrapper.findComponent({ name: 'RunSectionPanel' }).vm.$emit(
      'run-selected',
      { type: 'team', runId: 'standalone-team-run' },
    )
    await nextTick()

    expect(routerMock.push).not.toHaveBeenCalled()
  })

  // collapsed-left-panel-expand-keeps-run
  describe('Workspaces navigation', () => {
    beforeEach(() => setActivePinia(createPinia()))
    const mountPanel = () => mount(AppLeftPanel, {
      attachTo: document.body,
      global: { stubs: { Icon: true, RunSectionPanel: true }, mocks: { $route: routeMock, $router: routerMock } },
    })

    it('lights the Chat row only on New chat, not on an open run (AC-007, AC-011)', () => {
      routeMock.path = '/chat'
      routeMock.query = { id: 'run-1' }
      useAgentContextsStore().runs.set('run-1', {} as never)
      const onRun = mountPanel()
      expect(onRun.get('[data-test="app-left-panel-chat"]').classes()).not.toContain('bg-gray-100')
      onRun.unmount()

      routeMock.query = {}
      const onNewChat = mountPanel()
      expect(onNewChat.get('[data-test="app-left-panel-chat"]').classes()).toContain('bg-gray-100')
      onNewChat.unmount()
    })

    // CR-001: the tree reveals only while a run is shown; the panel passes the shell's signal down.
    it('tells the tree whether a run is shown, so a stale selection is not revealed off a run', () => {
      const runShown = (wrapper: ReturnType<typeof mountPanel>) =>
        wrapper.findComponent({ name: 'RunSectionPanel' }).props('runShown')
      routeMock.path = '/chat'
      routeMock.query = { id: 'run-1' }
      useAgentContextsStore().runs.set('run-1', {} as never)
      const onRun = mountPanel()
      expect(runShown(onRun)).toBe(true)
      onRun.unmount()

      routeMock.query = {}
      const onNewChat = mountPanel()
      expect(runShown(onNewChat)).toBe(false)
      onNewChat.unmount()
    })

    it('collapses with the collapse control and moves focus to the strip Workspaces icon (AC-007, AC-012)', async () => {
      const { isLeftPanelVisible, setLeftPanelVisible } = useLeftPanel()
      setLeftPanelVisible(true)
      const stripWorkspaces = document.createElement('button')
      stripWorkspaces.dataset.test = 'workspace-left-strip-workspaces'
      document.body.appendChild(stripWorkspaces)
      const wrapper = mountPanel()

      await wrapper.get('[data-test="app-left-panel-collapse"]').trigger('click')
      await flushPromises()

      expect(isLeftPanelVisible.value).toBe(false)
      expect(document.activeElement).toBe(stripWorkspaces)
      expect(routerMock.push).not.toHaveBeenCalled()
      wrapper.unmount()
      stripWorkspaces.remove()
      setLeftPanelVisible(true)
    })
  })
})
