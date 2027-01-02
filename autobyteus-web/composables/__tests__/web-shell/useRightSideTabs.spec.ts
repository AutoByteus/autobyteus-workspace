import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useRightSideTabs } from '../../useRightSideTabs'
import { useBrowserShellStore } from '~/stores/browserShellStore'
import { useBuilderPageStore } from '~/stores/builderPageStore'
import { defineComponent, nextTick } from 'vue'
import { mount } from '@vue/test-utils'

const state = vi.hoisted(() => ({ activeWorkspaceTarget: null as any, mobile: false }))
vi.mock('~/utils/remoteAccess/mobileRuntime', () => ({
  isMobileRemoteAccessRuntime: () => state.mobile,
  stripMobileRuntimePrefix: (path: string) => path.replace(/^\/mobile/, '') || '/',
}))
vi.mock('~/stores/activeContextStore', () => ({
  useActiveContextStore: () => ({
    get activeWorkspaceTarget() { return state.activeWorkspaceTarget },
  }),
}))

describe('useRightSideTabs', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    state.activeWorkspaceTarget = null
    state.mobile = false
  })

  // projects-always-on SR-003 (REQ-006/AC-006): Projects is the first tab, before Files, on desktop only.
  it('shows Projects first, before Files, on desktop', () => {
    const { visibleTabs } = useRightSideTabs()
    expect(visibleTabs.value.slice(0, 2).map((tab) => [tab.name, tab.label])).toEqual([['projects', 'Projects'], ['files', 'Files']])
  })

  it('pins Apps only on App Builder when it has a builder and built apps', () => {
    const { visibleTabs } = useRightSideTabs()
    const page = useBuilderPageStore()
    page.page = 'appBuilder'
    page.state = 'ready'
    expect(visibleTabs.value[0]).toMatchObject({ name: 'apps', label: 'Apps', pinned: true })
    expect(visibleTabs.value.some(tab => tab.name === 'builder')).toBe(false)
    page.state = 'missing'
    expect(visibleTabs.value.some(tab => tab.name === 'apps')).toBe(false)
  })

  describe('on the Agent Builder page (autobyteus-927)', () => {
    it('has the tab Builder first and pinned while the page is open with a builder, and no tab of a conversation', () => {
      state.activeWorkspaceTarget = { kind: 'standalone_agent', collaborationMessages: { rootKind: 'agent', rootRunId: 'open-before' } }
      const page = useBuilderPageStore()
      const { visibleTabs, contextualScopeKey } = useRightSideTabs()
      expect(visibleTabs.value.some((tab) => tab.name === 'builder')).toBe(false)

      page.state = 'ready'
      expect(visibleTabs.value[0]).toMatchObject({ name: 'builder', label: 'Builder', pinned: true })
      expect(visibleTabs.value.some((tab) => tab.name === 'teamMembers')).toBe(false)
      expect(contextualScopeKey.value).toBe('agent-builder')

      page.state = 'missing'
      expect(visibleTabs.value.some((tab) => tab.name === 'builder')).toBe(false)
      expect(contextualScopeKey.value).toBeNull()

      page.state = 'closed'
      expect(contextualScopeKey.value).toBe('standalone:open-before')
    })

    it('opens on it each time, and a tab chosen before still holds for the run that comes next', async () => {
      const page = useBuilderPageStore()
      const tabs = useRightSideTabs()
      const host = mount(defineComponent({ setup() { tabs.useContextualDefaultTab(); return () => null } }))
      // Chosen while no run was shown.
      tabs.selectTabExplicitly('files')

      page.state = 'ready'
      await nextTick()
      expect(tabs.activeTab.value).toBe('builder')

      // The page gives the tab back when he leaves it.
      tabs.setActiveTab('files')
      state.activeWorkspaceTarget = { kind: 'standalone_agent', context: { state: { runId: 'next-run' } } }
      page.state = 'closed'
      await nextTick()
      expect(tabs.activeTab.value).toBe('files')
      host.unmount()
    })
  })

  it('has no Projects tab in the mobile runtime', () => {
    state.mobile = true
    const { visibleTabs } = useRightSideTabs()
    expect(visibleTabs.value.some((tab) => tab.name === 'projects')).toBe(false)
  })

  it('keeps Browser visible when the desktop Browser shell is available but no tabs exist', () => {
    const browserShellStore = useBrowserShellStore()
    browserShellStore.browserAvailable = true
    browserShellStore.sessions = []
    browserShellStore.activeTabId = null

    const { visibleTabs } = useRightSideTabs()

    expect(visibleTabs.value.some((tab) => tab.name === 'browser')).toBe(true)
  })

  it('keeps the internal usage tab id while exposing Token as the user-visible label', () => {
    const { visibleTabs } = useRightSideTabs()

    expect(visibleTabs.value.find((tab) => tab.name === 'usage')).toMatchObject({
      name: 'usage',
      label: 'Token',
    })
  })

  it('gates the contextual slot on the message facet and labels AgentOrg access truthfully', () => {
    state.activeWorkspaceTarget = {
      kind: 'agent_org_direct_agent',
      collaborationMessages: { rootKind: 'agent_org' },
    }

    const { visibleTabs } = useRightSideTabs()

    expect(visibleTabs.value.find((tab) => tab.name === 'teamMembers')).toMatchObject({
      label: 'Org',
      ariaLabel: 'Agent Org',
    })
  })

  // autobyteus-565 (DEC-001, DEC-003): a standalone run's tab is "Messages"; a run without a messages view has none.
  it('labels a standalone run\'s tab Messages, and shows none for a run without a messages view', () => {
    state.activeWorkspaceTarget = { kind: 'standalone_agent', collaborationMessages: { rootKind: 'agent', rootRunId: 'pm' } }
    const contextualTab = () => useRightSideTabs().visibleTabs.value.find((tab) => tab.name === 'teamMembers')
    expect(contextualTab()).toMatchObject({ label: 'Messages', ariaLabel: undefined })
    state.activeWorkspaceTarget = { kind: 'standalone_agent', context: { state: { runId: 'app-run' } } }
    expect(contextualTab()).toBeUndefined()
    state.activeWorkspaceTarget = { kind: 'standalone_team_member', collaborationMessages: { rootKind: 'agent_team' } }
    expect(contextualTab()).toMatchObject({ label: 'Team' })
  })
})

