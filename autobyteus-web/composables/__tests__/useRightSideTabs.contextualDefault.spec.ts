import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'

// D-17 (AR-010): the contextual default tab (Team members / Activity) is shared by Chat, Team and
// Org. It applies on mount or scope change only when the scope differs from the last one applied,
// and an explicit strip choice made while no tabs host is mounted wins at the next mount.
const target = ref<any>(null)
vi.mock('~/stores/activeContextStore', () => ({
  useActiveContextStore: () => ({ get activeWorkspaceTarget() { return target.value } }),
}))
vi.mock('~/stores/browserShellStore', () => ({ useBrowserShellStore: () => ({ browserAvailable: false }) }))
// The open in progress: each run-tree selection begins with a new intent token (agentSelectionStore.beginSelectionIntent).
const selectionIntent = ref<symbol | null>(null)
vi.mock('~/stores/agentSelectionStore', () => ({ useAgentSelectionStore: () => ({ get selectionIntent() { return selectionIntent.value } }) }))

const teamTarget = (rootRunId = 'team-1') => ({
  kind: 'standalone_team_member', team: {},
  collaborationMessages: { rootKind: 'agent_team', rootRunId },
  context: { state: { runId: 'member-1' } },
})
const chatTarget = (runId = 'chat-1') => ({ kind: 'standalone_agent', context: { state: { runId } } })
const orgTarget = (rootRunId = 'org-1', memberRunId = 'manager-1') => ({ kind: 'agent_org_direct_agent',
  collaborationMessages: { rootKind: 'agent_org', rootRunId }, context: { state: { runId: memberRunId } } })

const loadSubject = async () => {
  vi.resetModules()
  const { useRightSideTabs } = await import('../useRightSideTabs')
  let api!: ReturnType<typeof useRightSideTabs>
  const Host = defineComponent({ setup() { api = useRightSideTabs(); api.useContextualDefaultTab(); return () => h('div') } })
  const tabs = () => useRightSideTabsOutside(useRightSideTabs)
  return { Host, api: () => api, tabs }
}
// A caller outside any tabs host (e.g. the collapsed strip).
const useRightSideTabsOutside = <T,>(factory: () => T): T => {
  let result!: T
  mount(defineComponent({ setup() { result = factory(); return () => h('div') } }))
  return result
}

describe('useRightSideTabs contextual default (D-17)', () => {
  beforeEach(() => { target.value = null; selectionIntent.value = null })

  it('Team (Team members) → a chat opens on Activity; a chat (Files) → Team opens on Team members', async () => {
    const { Host, api } = await loadSubject()
    target.value = teamTarget()
    const team = mount(Host)
    expect(api().activeTab.value).toBe('teamMembers')
    team.unmount()

    target.value = chatTarget()
    const chat = mount(Host)
    expect(api().activeTab.value).toBe('progress')
    api().selectTabExplicitly('files')
    chat.unmount()

    target.value = teamTarget()
    mount(Host)
    expect(api().activeTab.value).toBe('teamMembers')
  })

  it('opens exactly the tab clicked on the collapsed strip, for Chat and Team', async () => {
    for (const make of [chatTarget, teamTarget]) {
      const { Host, api, tabs } = await loadSubject()
      target.value = make()
      mount(Host).unmount()

      tabs().selectTabExplicitly('terminal')
      mount(Host)
      expect(api().activeTab.value).toBe('terminal')
    }
  })

  it('keeps the current tab when the same run is reopened, and re-defaults on a scope change', async () => {
    const { Host, api } = await loadSubject()
    target.value = chatTarget('chat-1')
    const first = mount(Host)
    api().setActiveTab('artifacts')
    first.unmount()
    mount(Host)
    expect(api().activeTab.value).toBe('artifacts')

    target.value = chatTarget('chat-2')
    await nextTick()
    expect(api().activeTab.value).toBe('progress')
  })

  it('treats Team and AgentOrg roots with the same run id as different scopes', async () => {
    const { Host, api } = await loadSubject()
    target.value = teamTarget('shared-run-id')
    mount(Host)
    api().setActiveTab('files')

    target.value = { ...teamTarget('shared-run-id'), kind: 'agent_org_direct_agent',
      collaborationMessages: { rootKind: 'agent_org', rootRunId: 'shared-run-id' } }
    await nextTick()
    expect(api().contextualScopeKey.value).toBe('agent_org:shared-run-id')
    expect(api().activeTab.value).toBe('teamMembers')
  })

  // projects-always-on SR-003 (REQ-009): opening a worker from the Projects tab changes the scope; the tab stays.
  it('keeps Projects selected when the conversation scope changes', async () => {
    const { Host, api } = await loadSubject()
    target.value = chatTarget('chat-1')
    mount(Host)
    api().selectTabExplicitly('projects')
    target.value = teamTarget('team-9')
    await nextTick()
    expect(api().activeTab.value).toBe('projects')
    target.value = chatTarget('chat-2')
    await nextTick()
    expect(api().activeTab.value).toBe('projects')
  })

  // autobyteus-565 (design: the default stays Activity): a standalone run's Messages tab does not make it a collaboration
  // scope; a run it delegated, selected under it, is the same scope, so the tab the user chose stays.
  it('opens a standalone run with Messages on Activity; selecting a run it delegated keeps the chosen tab', async () => {
    const { Host, api } = await loadSubject()
    const standalone = (runId: string, focused = runId) => ({ kind: focused === runId ? 'standalone_agent' : 'agent_run_task_agent',
      collaborationMessages: { rootKind: 'agent', rootRunId: runId, focusedAgentRunId: focused }, context: { state: { runId: focused } } })
    target.value = standalone('pm')
    mount(Host)
    expect(api().activeTab.value).toBe('progress')
    api().selectTabExplicitly('teamMembers')
    target.value = standalone('pm', 'task-agent')
    await nextTick()
    expect(api().activeTab.value).toBe('teamMembers')
    target.value = standalone('pm')
    await nextTick()
    expect(api().activeTab.value).toBe('teamMembers')
    target.value = standalone('other-pm')
    await nextTick()
    expect(api().activeTab.value).toBe('progress')
  })

  // autobyteus-685 REQ-H1 (FU-751-04, 751's B-003): opening an Org at a member, the user picks Artifacts at once, before
  // the Org's scope arrives (no target yet: the key is null). The Org's scope then arrives for the same open: the pick stays.
  it('keeps a tab picked while an open is in progress when the scope of that open arrives', async () => {
    const { Host, api } = await loadSubject()
    mount(Host)
    selectionIntent.value = Symbol('the member click')
    api().selectTabExplicitly('artifacts')
    expect(api().contextualScopeKey.value).toBeNull()
    // The selection commits: it clears its token as the Org's scope arrives (as on the real stack).
    selectionIntent.value = null
    target.value = { kind: 'agent_org_direct_agent', collaborationMessages: { rootKind: 'agent_org', rootRunId: 'org-1' }, context: { state: { runId: 'manager-1' } } }
    await nextTick()
    expect(api().contextualScopeKey.value).toBe('agent_org:org-1')
    expect(api().activeTab.value).toBe('artifacts')
    // The same run reopened keeps it; a new open (a new intent) applies its own default.
    target.value = null
    await nextTick()
    target.value = { kind: 'agent_org_direct_agent', collaborationMessages: { rootKind: 'agent_org', rootRunId: 'org-1' }, context: { state: { runId: 'manager-1' } } }
    await nextTick()
    expect(api().activeTab.value).toBe('artifacts')
    selectionIntent.value = Symbol('another open')
    target.value = teamTarget('team-2')
    await nextTick()
    expect(api().activeTab.value).toBe('teamMembers')
  })

  // CR-H-001 (API/E2E X3): the open pushes its route, and onBeforeRouteUpdate clears its token before the route (the
  // scope) updates. A pick in that gap still belongs to the open.
  it('keeps a tab picked after the open cleared its token and before its scope arrived', async () => {
    const { Host, api } = await loadSubject()
    mount(Host)
    selectionIntent.value = Symbol('the member click')
    selectionIntent.value = null
    api().selectTabExplicitly('artifacts')
    target.value = { kind: 'agent_org_direct_agent', collaborationMessages: { rootKind: 'agent_org', rootRunId: 'org-1' }, context: { state: { runId: 'manager-1' } } }
    await nextTick()
    expect(api().activeTab.value).toBe('artifacts')
  })

  // A null key during an open (no target yet, as the real-stack traces show) is not its scope: the pick waits for it.
  it('keeps the pick through a null interim of the open, then releases it for another scope (OBS-H-1)', async () => {
    const { Host, api } = await loadSubject()
    target.value = chatTarget('chat-0')
    mount(Host)
    selectionIntent.value = Symbol('a member click while a chat is shown')
    api().selectTabExplicitly('files')
    target.value = null
    await nextTick()
    expect(api().activeTab.value).toBe('files')
    selectionIntent.value = null
    target.value = orgTarget('org-2', 'manager-2')
    await nextTick()
    expect(api().activeTab.value).toBe('files')
    // Another scope with no new open: the pick is released, and it gets its default.
    target.value = teamTarget('team-X')
    await nextTick()
    expect(api().activeTab.value).toBe('teamMembers')
  })

  // CR-H-002 (API/E2E X4, B-010): an open that settled with no pick ends; a later pick is ordinary, so a scope change
  // that begins no token (browser Back) gets its default.
  it('X4: a pick after an open settled with no pick is ordinary: the next scope gets its default', async () => {
    const { Host, api } = await loadSubject()
    mount(Host)
    selectionIntent.value = Symbol('open A')
    selectionIntent.value = null
    target.value = orgTarget('org-1')
    await nextTick()
    expect(api().activeTab.value).toBe('teamMembers')
    api().selectTabExplicitly('artifacts')
    target.value = chatTarget('chat-1')
    await nextTick()
    expect(api().activeTab.value).toBe('progress')
  })

  // CR-H-002 (API/E2E X5): an open that pushes no route (a Team member on plain /workspace) never clears its token. It
  // still settles at its scope.
  it('X5: an open whose token is never cleared settles at its scope; a later pick is ordinary', async () => {
    const { Host, api } = await loadSubject()
    mount(Host)
    selectionIntent.value = Symbol('open A (Team member click)')
    target.value = teamTarget('team-1')
    await nextTick()
    expect(api().activeTab.value).toBe('teamMembers')
    api().selectTabExplicitly('artifacts')
    target.value = chatTarget('chat-1')
    await nextTick()
    expect(api().activeTab.value).toBe('progress')
  })

  // CR-H-002 (S-H4): another member of the Org already shown. Its route push clears the token and its scope key does not
  // change, but another run is shown in it: the open settles there.
  it('S-H4: an open of another member of the Org shown settles when that member is shown; a later pick is ordinary', async () => {
    const { Host, api } = await loadSubject()
    target.value = orgTarget('org-1', 'manager-1')
    mount(Host)
    expect(api().activeTab.value).toBe('teamMembers')
    selectionIntent.value = Symbol('another member of the Org shown')
    selectionIntent.value = null
    target.value = orgTarget('org-1', 'worker-1')
    await nextTick()
    expect(api().contextualScopeKey.value).toBe('agent_org:org-1')
    expect(api().activeTab.value).toBe('teamMembers')
    api().selectTabExplicitly('artifacts')
    // Back to a chat (no token): its default.
    target.value = chatTarget('chat-1')
    await nextTick()
    expect(api().activeTab.value).toBe('progress')
  })

  it('S-H4: a tab picked before that member is shown stays for the Org, and is released for a chat after it', async () => {
    const { Host, api } = await loadSubject()
    target.value = orgTarget('org-1', 'manager-1')
    mount(Host)
    selectionIntent.value = Symbol('another member of the Org shown')
    selectionIntent.value = null
    api().selectTabExplicitly('artifacts')
    target.value = orgTarget('org-1', 'worker-1')
    await nextTick()
    expect(api().activeTab.value).toBe('artifacts')
    target.value = chatTarget('chat-1')
    await nextTick()
    expect(api().activeTab.value).toBe('progress')
  })

  it('applies the default when the pick was made with no open in progress, or for an earlier open', async () => {
    const { Host, api } = await loadSubject()
    mount(Host)
    api().selectTabExplicitly('terminal')
    selectionIntent.value = Symbol('a later open')
    target.value = teamTarget('team-3')
    await nextTick()
    expect(api().activeTab.value).toBe('teamMembers')

    selectionIntent.value = Symbol('open A')
    api().selectTabExplicitly('artifacts')
    selectionIntent.value = Symbol('open B')
    target.value = teamTarget('team-4')
    await nextTick()
    expect(api().activeTab.value).toBe('teamMembers')

    // Open C began and committed (its token cleared) before its scope arrived: still a newer open than the pick's.
    selectionIntent.value = Symbol('open D')
    api().selectTabExplicitly('files')
    selectionIntent.value = Symbol('open C')
    selectionIntent.value = null
    target.value = teamTarget('team-5')
    await nextTick()
    expect(api().activeTab.value).toBe('teamMembers')
  })
})
