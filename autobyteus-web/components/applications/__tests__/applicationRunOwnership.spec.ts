import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'

const APP = 'bundle-app__pkg__lead-radar'

const mocks = vi.hoisted(() => ({
  enterApplication: vi.fn(),
  openRun: vi.fn(),
  navigateTo: vi.fn(),
}))

vi.mock('vue-router', () => ({ useRouter: () => ({ push: mocks.navigateTo }) }))
vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({
    t: (key: string, params?: Record<string, unknown>) => (params ? `${key}(${Object.values(params).join(',')})` : key),
  }),
}))
vi.mock('~/composables/useApplicationEntry', () => ({
  useApplicationEntry: () => ({ enterApplication: mocks.enterApplication }),
}))
vi.mock('~/composables/useApplicationAgentRunOpening', () => ({
  useApplicationAgentRunOpening: () => ({ openRun: mocks.openRun }),
}))
vi.mock('~/stores/applicationStore', () => ({
  useApplicationStore: () => ({ getCatalogEntryById: (id: string) => (id === APP ? { id, name: 'Lead Radar' } : null), nameOf: (_id: string, name: string) => name }),
}))
vi.mock('~/stores/runHistoryStore', () => ({
  useRunHistoryStore: () => ({
    workspaceGroups: [{
      workspaceRootPath: '/data/applications/lead-radar/workspace',
      application: { applicationId: APP, name: 'Lead Radar' },
      agentDefinitions: [{ runs: [{ runId: 'agent-run-1', application: { applicationId: APP, name: 'Lead Radar' } }, { runId: 'own-run' }] }],
      teamDefinitions: [{ runs: [{ teamRunId: 'team-run-1', application: { applicationId: APP, name: 'Lead Radar' } }] }],
    }],
  }),
}))

import ApplicationAgentActivityList from '../ApplicationAgentActivityList.vue'
import ApplicationOwnedRunNotice from '../ApplicationOwnedRunNotice.vue'
import RunningApplicationRows from '../RunningApplicationRows.vue'
import { useApplicationRunOwner } from '~/composables/applications/useApplicationRunOwner'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useApplicationRunOwnersStore } from '~/stores/applicationRunOwnersStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { ApplicationAgentActivityRunKind, ApplicationAgentActivityStatus } from '~/generated/graphql'

const owner = { applicationId: APP, name: 'Lead Radar' }
const setRunning = (state: 'STARTING' | 'RUNNING' | 'STOPPING' | null) => useRunningApplicationsStore().applyMessage({
  type: 'RUNNING_APPLICATIONS',
  payload: { applications: state ? [{ applicationId: APP, state, workingAgentCount: 0, agentActivityRevision: 0 }] : [], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId: 'node-1' },
})

describe('runs an application started (autobyteus-732, DEC-013)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mocks.enterApplication.mockReset()
    mocks.openRun.mockReset()
    mocks.navigateTo.mockReset()
  })

  describe('useApplicationRunOwner', () => {
    it('finds the owner of an agent run, a team run and a folder from the run history; null for the user\'s own', () => {
      const { applicationOwnerOfRun, applicationOwnerOfFolder } = useApplicationRunOwner()
      expect(applicationOwnerOfRun('agent-run-1')).toEqual(owner)
      expect(applicationOwnerOfRun('team-run-1')).toEqual(owner)
      expect(applicationOwnerOfRun('own-run')).toBeNull()
      expect(applicationOwnerOfRun('unknown')).toBeNull()
      expect(applicationOwnerOfRun(null)).toBeNull()
      expect(applicationOwnerOfFolder('/data/applications/lead-radar/workspace')).toEqual(owner)
      expect(applicationOwnerOfFolder('/home/me/project')).toBeNull()
    })

    it('prefers what the run\'s own configuration said when it was opened (a run opened by link is not in the list)', () => {
      const owners = useApplicationRunOwnersStore()
      owners.record('linked-run', owner)
      owners.record('agent-run-1', null)
      const { applicationOwnerOfRun } = useApplicationRunOwner()
      expect(applicationOwnerOfRun('linked-run')).toEqual(owner)
      expect(applicationOwnerOfRun('agent-run-1')).toBeNull()
    })
  })

  describe('ApplicationOwnedRunNotice', () => {
    it('says the application gives the agent its work, and enters the app when it runs', async () => {
      setRunning('RUNNING')
      const wrapper = mount(ApplicationOwnedRunNotice, { props: { application: owner }, global: { stubs: { Icon: true } } })
      expect(wrapper.text()).toContain('applications.agentActivity.ownedNotice(Lead Radar)')
      await wrapper.get('[data-testid="application-owned-run-open-app"]').trigger('click')
      expect(mocks.enterApplication).toHaveBeenCalledWith(APP)
      expect(mocks.navigateTo).not.toHaveBeenCalled()
    })

    it('opens the application\'s page when it does not run', async () => {
      setRunning(null)
      const wrapper = mount(ApplicationOwnedRunNotice, { props: { application: owner }, global: { stubs: { Icon: true } } })
      await wrapper.get('[data-testid="application-owned-run-open-app"]').trigger('click')
      expect(mocks.navigateTo).toHaveBeenCalledWith(`/applications/${APP}`)
      expect(mocks.enterApplication).not.toHaveBeenCalled()
    })
  })

  describe('RunningApplicationRows', () => {
    it('lists each running application under Applications, bold for the one shown, and enters it on click', async () => {
      setRunning('STARTING')
      const wrapper = mount(RunningApplicationRows)
      expect(wrapper.find('[data-test="running-application-row"]').exists()).toBe(false)

      setRunning('RUNNING')
      useApplicationHostStore().setShownApplication(APP)
      await flushPromises()
      const row = wrapper.get('[data-test="running-application-row"]')
      expect(row.text()).toContain('Lead Radar')
      expect(row.attributes('aria-current')).toBe('page')
      expect(row.classes()).toContain('font-semibold')

      await row.trigger('click')
      expect(mocks.enterApplication).toHaveBeenCalledWith(APP)

      // autobyteus-749: the shown app keeps its row while this window shows it; leaving it removes the row.
      setRunning(null)
      await flushPromises()
      expect(wrapper.find('[data-test="running-application-row"]').exists()).toBe(true)
      useApplicationHostStore().setShownApplication(null)
      await flushPromises()
      expect(wrapper.find('[data-test="running-application-rows"]').exists()).toBe(false)
    })

    const mountRows = () => mount(RunningApplicationRows, { global: { stubs: { ApplicationControlsMenu: true } } })
    const setRunningWith = (applications: Array<{ applicationId: string; state: 'STARTING' | 'RUNNING' | 'STOPPING'; workingAgentCount: number; agentActivityRevision: number }>) =>
      useRunningApplicationsStore().applyMessage({ type: 'RUNNING_APPLICATIONS', payload: { applications, stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId: 'node-1' } })

    it('749 VIS-001, VIS-006: only the shown row carries the controls; its dot pulses while agents work, and screen readers hear the count', async () => {
      setRunningWith([{ applicationId: APP, state: 'RUNNING', workingAgentCount: 2, agentActivityRevision: 0 }])
      const host = useApplicationHostStore()
      const wrapper = mountRows()
      await flushPromises()
      // Not shown: no controls, the dot pulses anyway.
      expect(wrapper.findComponent({ name: 'ApplicationControlsMenu' }).exists()).toBe(false)
      expect(wrapper.get('[data-test="running-application-row-dot"]').attributes('data-working')).toBe('true')
      expect(wrapper.get('[data-test="running-application-row-dot"]').classes()).toContain('animate-pulse')
      expect(wrapper.get('.sr-only').text()).toBe('applications.fullMode.running · applications.agentActivity.workingMany(2)')
      // The working count is not text in the navigation.
      expect(wrapper.get('[data-test="running-application-row"]').text().replace(wrapper.get('.sr-only').text(), '').trim()).toBe('Lead Radar')

      host.attach(APP)
      host.setShownApplication(APP)
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ApplicationControlsMenu' }).props('variant')).toBe('row')

      setRunningWith([{ applicationId: APP, state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 0 }])
      await flushPromises()
      expect(wrapper.get('[data-test="running-application-row-dot"]').attributes('data-working')).toBeUndefined()
    })

    it('749 VIS-004, VIS-005, VIS-010: the shown app starting has a spinner and controls; couldn\'t start a red dot; stopping a spinner and no controls', async () => {
      const host = useApplicationHostStore()
      host.setShownApplication(APP)
      const wrapper = mountRows()
      await flushPromises()
      expect(wrapper.get('[data-test="running-application-row"]').attributes('data-status')).toBe('starting')
      expect(wrapper.find('[data-test="running-application-row-spinner"]').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'ApplicationControlsMenu' }).exists()).toBe(true)

      host.launches = { [APP]: { ...host.getLaunchState(APP), status: 'failed', lastError: 'boom' } }
      await flushPromises()
      expect(wrapper.find('[data-test="running-application-row-failed"]').exists()).toBe(true)
      expect(wrapper.get('.sr-only').text()).toBe('applications.fullMode.couldNotStartShort')
      expect(wrapper.findComponent({ name: 'ApplicationControlsMenu' }).exists()).toBe(true)

      setRunningWith([{ applicationId: APP, state: 'STOPPING', workingAgentCount: 0, agentActivityRevision: 0 }])
      await flushPromises()
      expect(wrapper.find('[data-test="running-application-row-spinner"]').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'ApplicationControlsMenu' }).exists()).toBe(false)
    })
  })

  describe('ApplicationAgentActivityList', () => {
    const rows = [
      { runId: 'run-1', runKind: ApplicationAgentActivityRunKind.Agent, name: 'Lead Scout', request: 'Find leads in r/startups', status: ApplicationAgentActivityStatus.Working, lastActivityAt: new Date().toISOString() },
      { runId: 'team-1', runKind: ApplicationAgentActivityRunKind.AgentTeam, name: 'Outreach Team', request: 'Draft replies', status: ApplicationAgentActivityStatus.Failed, lastActivityAt: new Date(Date.now() - 3 * 3600_000).toISOString() },
    ]

    it('shows each run with its request, status and last activity, and opens it in the run view', async () => {
      const wrapper = mount(ApplicationAgentActivityList, { props: { applicationName: 'Lead Radar', rows, loaded: true } })
      const items = wrapper.findAll('[data-testid="application-agent-run"]')
      expect(items.map((item) => item.attributes('data-status'))).toEqual(['WORKING', 'FAILED'])
      expect(items[0]!.text()).toContain('Find leads in r/startups')
      expect(items[0]!.text()).toContain('applications.agentActivity.status.working')
      expect(items[0]!.text()).toContain('applications.agentActivity.now')
      expect(items[1]!.text()).toContain('applications.agentActivity.hours(3)')

      await items[1]!.trigger('click')
      expect(mocks.openRun).toHaveBeenCalledWith('team-1', 'AGENT_TEAM')
    })

    it('shows a run with no recorded request (from before SR-010) without a placeholder or an empty line (AR-015)', () => {
      const untitled = [{ ...rows[0]!, runId: 'old-run', request: '' }]
      const wrapper = mount(ApplicationAgentActivityList, { props: { applicationName: 'Lead Radar', rows: untitled, loaded: true } })
      const item = wrapper.get('[data-testid="application-agent-run"]')
      // Only the name line is left: the request line is not rendered at all.
      expect(item.findAll('span.min-w-0.flex-1 > span')).toHaveLength(1)
      expect(item.text()).toContain('Lead Scout')
      expect(item.text()).toContain('applications.agentActivity.status.working')
    })

    it('says plainly when the application has started no agents', () => {
      const wrapper = mount(ApplicationAgentActivityList, { props: { applicationName: 'Lead Radar', rows: [], loaded: true } })
      expect(wrapper.text()).toContain('applications.agentActivity.empty(Lead Radar)')
    })
  })
})
