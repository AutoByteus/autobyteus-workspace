import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick, reactive } from 'vue'
import { expect, it, vi } from 'vitest'
import LeftSidebarStrip from '../LeftSidebarStrip.vue'
import { useAgentBuilderRunsStore } from '~/stores/agentBuilderRunsStore'
import { useAgentContextsStore } from '~/stores/agentContextsStore'
import { useAgentSelectionStore } from '~/stores/agentSelectionStore'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import { useUserActionRequestsStore } from '~/stores/userActionRequestsStore'
import { AgentContext } from '~/types/agent/AgentContext'
import { AgentStatus } from '~/types/agent/AgentStatus'
import { AgentRunState } from '~/types/agent/AgentRunState'

const chat = { path: '/chat', query: { id: 'run-1' } }
const route = reactive({ ...chat })
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({}) }))

it('hides the badge for the selected agent only while its chat is on screen', async () => {
  setActivePinia(createPinia())
  const createdAt = '2026-10-30T00:00:00.000Z'
  const state = new AgentRunState('run-1', { id: 'run-1', createdAt, updatedAt: createdAt, messages: [] })
  useAgentContextsStore().runs.set('run-1', new AgentContext({
    agentDefinitionId: 'agent-1', agentDefinitionName: 'Assistant', llmModelIdentifier: 'model',
    runtimeKind: 'autobyteus', workspaceId: null, workspaceMetadata: null, autoExecuteTools: false, isLocked: true,
  }, state))
  useAgentSelectionStore().selectRunWithoutShellNavigation('run-1')
  useRunHistoryStore().workspaceGroups = [{
    workspaceRootPath: '/ws', workspaceName: 'Workspace', teamDefinitions: [],
    agentDefinitions: [{ agentDefinitionId: 'agent-1', agentName: 'Assistant', runs: [
      { runId: 'run-1', summary: 'Chat', createdAt, lastActivityAt: createdAt, lastTurnFailed: false,
        status: AgentStatus.Running, isActive: true },
    ] }],
  }]
  const strip = mount(LeftSidebarStrip, {
    props: { stripActivation: 'open-drawer' },
    global: { stubs: { Icon: true, SidebarNotificationsEntry: true } },
  })
  const button = strip.get('[data-test="workspace-left-strip-workspaces"]')
  const badge = () => button.find('[data-test="waiting-badge"]').exists()
  expect(button.attributes('aria-current')).toBe('location')

  Object.assign(route, { path: '/projects', query: {} })
  await nextTick()
  expect(badge()).toBe(false)
  useUserActionRequestsStore().applyMessage({ type: 'USER_ACTION_REQUESTS', payload: { requests: [
    { requestId: 'ua_1234567890', agentRunId: 'run-1', runIds: ['run-1'] },
  ] } })
  await nextTick()
  expect(button.attributes('aria-label')).toBe('Workspaces · Needs you')
  expect(badge()).toBe(true)

  Object.assign(route, chat)
  await nextTick()
  expect(button.attributes('aria-label')).toBe('Workspaces')
  expect(badge()).toBe(false)
  strip.unmount()
})

it('carries the Agent Builder\'s hand and light on its icon, not on Workspaces (autobyteus-927)', async () => {
  setActivePinia(createPinia())
  Object.assign(route, { path: '/projects', query: {} })
  const createdAt = '2026-10-30T00:00:00.000Z'
  const run = (runId: string) => ({ runId, summary: 'Build', createdAt, lastActivityAt: createdAt, lastTurnFailed: false,
    status: AgentStatus.Running, isActive: true, startedInAgentBuilder: true })
  useRunHistoryStore().workspaceGroups = [{
    workspaceRootPath: '/ws', workspaceName: 'Workspace', teamDefinitions: [],
    agentDefinitions: [{ agentDefinitionId: 'creator', agentName: 'Creator', runs: [run('run-built'), run('run-other')] }],
  }]
  useAgentBuilderRunsStore().noteListed(useRunHistoryStore().workspaceGroups)
  const state = new AgentRunState('run-built', { id: 'run-built', createdAt, updatedAt: createdAt, messages: [] })
  useAgentContextsStore().runs.set('run-built', new AgentContext({
    agentDefinitionId: 'creator', agentDefinitionName: 'Creator', llmModelIdentifier: 'model',
    runtimeKind: 'autobyteus', workspaceId: null, workspaceMetadata: null, autoExecuteTools: false, isLocked: true,
  }, state))
  useAgentSelectionStore().selectRunWithoutShellNavigation('run-built')
  const strip = mount(LeftSidebarStrip, {
    props: { stripActivation: 'open-drawer' },
    global: { stubs: { Icon: true, SidebarNotificationsEntry: true } },
  })
  const builder = () => strip.get('[data-nav-key="agentBuilder"]')
  const workspaces = () => strip.get('[data-test="workspace-left-strip-workspaces"]')
  const waits = (agentRunId: string) => useUserActionRequestsStore().applyMessage({ type: 'USER_ACTION_REQUESTS', payload: {
    requests: [{ requestId: 'ua_1234567890', agentRunId, runIds: [agentRunId] }],
  } })
  expect(builder().attributes('aria-label')).toBe('Agent Builder')
  expect(builder().classes()).not.toContain('bg-gray-100')

  waits('run-built')
  await nextTick()
  expect(builder().attributes('aria-label')).toBe('Agent Builder · Needs you')
  expect(builder().find('[data-test="waiting-badge"]').exists()).toBe(true)
  expect(workspaces().find('[data-test="waiting-badge"]').exists()).toBe(false)

  // The open conversation shows its own request; the icon is lit and carries no hand for it.
  Object.assign(route, chat, { query: { id: 'run-built' } })
  await nextTick()
  expect(builder().classes()).toContain('bg-gray-100')
  expect(builder().find('[data-test="waiting-badge"]').exists()).toBe(false)
  expect(workspaces().attributes('aria-current')).toBeUndefined()

  waits('run-other')
  await nextTick()
  expect(builder().find('[data-test="waiting-badge"]').exists()).toBe(true)
  strip.unmount()
})
