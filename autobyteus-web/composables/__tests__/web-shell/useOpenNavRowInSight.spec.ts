import { expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useOpenNavRowInSight } from '~/composables/layout/useOpenNavRowInSight'
import { createPinia, setActivePinia } from 'pinia'
import { useShellPrimaryNavigation } from '~/composables/useShellPrimaryNavigation'
import BuilderWorkRows from '~/components/builder/BuilderWorkRows.vue'
import { useAgentContextsStore } from '~/stores/agentContextsStore'
import { useAgentRunCollaborationStore } from '~/stores/agentRunCollaborationStore'
import { useBuilderRunsStore } from '~/stores/builderRunsStore'
import { useDelegatedRunsStore } from '~/stores/delegatedRunsStore'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import { useRunTreeStore } from '~/stores/runTreeStore'
import { useTaskWorkerTaskStore } from '~/stores/taskWorkerTaskStore'
import { historyAgentRun, historyGroup } from '~/test-support/agentBuilderHistoryFixtures'
import { testAgentContext } from '~/test-support/currentTeamTestFixtures'
import { multiTeamTree } from '~/test-support/runTreeFixtures'
import { buildMultiTeamContext, multiTeamView } from '~/services/agentCollaboration/__tests__/agentRootMultiTeamFixture'

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({
  query: async () => ({ data: { agentDefinitions: [], agentTeamDefinitions: [] } }),
}) }))

const memoryRouter = () => createRouter({ history: createMemoryHistory(), routes: [
  { path: '/:page', component: { render: () => null } },
] })

it('resumes following a new page or builder conversation, not ordinary query changes after scrolling', async () => {
  const router = memoryRouter()
  await router.push('/agents')
  const builderRunId = ref<string | null>(null)
  const menu = mount(defineComponent({
    setup() {
      const section = ref<HTMLElement | null>(null)
      useOpenNavRowInSight(section, builderRunId)
      return () => h('div', { ref: section }, h('div', { 'data-nav-active': '' }, h('button')))
    },
  }), { global: { plugins: [router] } })
  const box = menu.element as HTMLElement
  Object.defineProperty(box, 'clientHeight', { value: 100 })
  menu.get('button').element.getBoundingClientRect = () => new DOMRect(0, 100, 50, 20)
  const scrollAway = async () => {
    await menu.trigger('wheel')
    box.scrollTop = 0
  }
  const go = async (path: string, runId: string | null = null) => {
    await router.push(path)
    builderRunId.value = runId
    await nextTick()
    await nextTick()
  }
  await scrollAway()
  await go('/agents?view=detail&id=first')
  expect(box.scrollTop).toBe(0)
  await go('/chat?id=one')
  expect(box.scrollTop).toBeGreaterThan(0)
  await scrollAway()
  await go('/chat?id=two')
  expect(box.scrollTop).toBe(0)
  await go('/chat?id=three', 'three')
  expect(box.scrollTop).toBeGreaterThan(0)
  await scrollAway()
  await go('/chat?id=four', 'four')
  expect(box.scrollTop).toBeGreaterThan(0)
  menu.unmount()
})

// AC-019/024: the conversation is deliberately not the first one below App Builder.
it.each(['conversation', 'team', 'neither'])('on Back follows the open row with %s folded', async (fold) => {
  const router = memoryRouter()
  const pinia = createPinia()
  setActivePinia(pinia)
  const runId = 'reading'
  const groups = [historyGroup(['notes', runId, 'garden'].map((id, i) => historyAgentRun(id, {
    builderPage: 'APP_BUILDER', hasCollaboration: id === runId, lastActivityAt: new Date(Date.now() - i * 60_000).toISOString(),
  })), [])]
  const history = useRunHistoryStore()
  history.workspaceGroups = groups
  useBuilderRunsStore().noteListed(groups)
  useAgentContextsStore().runs.set(runId, testAgentContext({ runId }))
  useAgentRunCollaborationStore().contexts = { reading: buildMultiTeamContext(multiTeamView(1, runId)) }
  useRunTreeStore().streamSnapshot({ kind: 'agent', runId }, multiTeamTree(1, runId).rows)
  vi.spyOn(history, 'selectTreeRun').mockResolvedValue({ disposition: 'committed' })
  vi.spyOn(useTaskWorkerTaskStore(), 'retain').mockReturnValue(() => {})
  vi.spyOn(useDelegatedRunsStore(), 'ensureOpen').mockImplementation(() => {})

  await router.push('/chat?id=reading')
  const menu = mount(defineComponent({
    setup() {
      const section = ref<HTMLElement | null>(null)
      const { builderRunId } = useShellPrimaryNavigation()
      useOpenNavRowInSight(section, builderRunId)
      return () => h('section', { ref: section }, h('li', { 'data-nav-active': builderRunId.value ? '' : undefined },
        [h('button', 'App Builder'), h(BuilderWorkRows, { page: 'appBuilder' })]))
    },
  }), { attachTo: document.body, global: { plugins: [pinia, router], stubs: { Icon: true } } })
  try {
    const conversation = menu.get('li[data-run-id="reading"]')
    const arrow = conversation.get('[data-test="builder-work-arrow"]')
    await arrow.trigger('click')
    await conversation.get('[data-node-kind="agent_team"]').trigger('click')
    await flushPromises()
    expect(conversation.get('[aria-selected="true"]').isVisible()).toBe(true)
    if (fold === 'conversation') await arrow.trigger('click')
    if (fold === 'team') await conversation.get('[data-test="workspace-team-transient-disclosure"]').trigger('click')

    await router.push('/agents')
    const box = menu.element as HTMLElement
    Object.defineProperty(box, 'clientHeight', { value: 100 })
    box.scrollTop = 0
    // Simulate layout only: one 30px box per shown row, starting below the viewport.
    let top = 300
    for (const row of menu.findAll('li > button, [data-test="builder-work-row"], [role="treeitem"]')) {
      const y = top
      if (row.isVisible()) top += 30
      row.element.getBoundingClientRect = () => row.isVisible() ? new DOMRect(0, y - box.scrollTop, 200, 30) : new DOMRect()
    }
    router.back()
    await flushPromises()
    const own = conversation.get('[data-test="builder-work-row"]')
    expect(own.attributes('aria-current')).toBeUndefined()
    const member = conversation.find('[aria-selected="true"]')
    expect(member.exists() && member.isVisible()).toBe(fold === 'neither')
    const target = fold === 'neither' ? member : own
    expect(target.element.getBoundingClientRect().bottom).toBe(96) // 4px room
  } finally {
    menu.unmount()
  }
})
