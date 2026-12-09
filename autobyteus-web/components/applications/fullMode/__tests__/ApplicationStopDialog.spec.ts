import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'

const APP = 'bundle-app__pkg__signal-desk'
const fetchMock = vi.fn()

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({
    t: (key: string, params?: Record<string, unknown>) => (params ? `${key}(${Object.values(params).join(',')})` : key),
  }),
}))
vi.mock('~/stores/applicationsCapabilityStore', () => ({
  useApplicationsCapabilityStore: () => ({ isEnabled: true, status: 'resolved', ensureResolved: vi.fn(async () => undefined) }),
}))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({
    bindingRevision: 0,
    lastReadyError: null,
    waitForBoundBackendReady: vi.fn(async () => true),
    getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }),
  }),
}))
vi.mock('~/stores/applicationStore', () => ({
  useApplicationStore: () => ({ getCatalogEntryById: () => ({ id: APP, name: 'Signal Desk' }) }),
}))

import ApplicationStopDialog from '../ApplicationStopDialog.vue'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'

const setWorking = (workingAgentCount: number) => useRunningApplicationsStore().applyMessage({
  type: 'RUNNING_APPLICATIONS',
  payload: { applications: [{ applicationId: APP, state: 'RUNNING', workingAgentCount, agentActivityRevision: 0 }], stoppedApplicationIds: [] },
})
const dialog = () => document.body.querySelector('[role="dialog"]')
const body = () => document.body.querySelector('[data-testid="application-stop-body"]')?.textContent?.trim()
const buttons = () => Array.from(document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button'))
const confirmButton = () => buttons().at(-1)!

describe('ApplicationStopDialog (autobyteus-732, REQ-007)', () => {
  let wrapper: ReturnType<typeof mount> | null = null

  beforeEach(() => {
    setActivePinia(createPinia())
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    wrapper = mount(ApplicationStopDialog, { attachTo: document.body })
  })
  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    document.body.innerHTML = ''
  })

  it('is closed until Stop is asked for', () => {
    expect(dialog()).toBeNull()
  })

  it('says how many working agents stop with the app', async () => {
    const host = useApplicationHostStore()
    setWorking(0)
    host.requestStop(APP)
    await flushPromises()
    expect(dialog()?.textContent).toContain('applications.fullMode.stopTitle(Signal Desk)')
    expect(body()).toBe('applications.fullMode.stopBodyNone(Signal Desk)')

    setWorking(1)
    await flushPromises()
    expect(body()).toBe('applications.fullMode.stopBodyOne(Signal Desk)')

    setWorking(3)
    await flushPromises()
    expect(body()).toBe('applications.fullMode.stopBody(Signal Desk,3)')
    expect(confirmButton().textContent?.trim()).toBe('applications.fullMode.stopApplication')
  })

  it('Cancel closes it without stopping', async () => {
    const host = useApplicationHostStore()
    host.requestStop(APP)
    await flushPromises()
    buttons()[0]!.click()
    await flushPromises()
    expect(host.stopRequestApplicationId).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(dialog()).toBeNull()
  })

  it('a successful Stop closes the dialog and the app\'s page', async () => {
    const host = useApplicationHostStore()
    host.attach(APP)
    host.requestStop(APP)
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ state: 'stopped', ready: false, lastFailure: null }) })
    await flushPromises()
    confirmButton().click()
    await flushPromises()

    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(`/applications/${APP}/backend/stop`)
    expect(host.keptApplicationIds).toEqual([])
    expect(dialog()).toBeNull()
  })

  it('a failed Stop stays open, says so plainly, and offers Try again', async () => {
    const host = useApplicationHostStore()
    host.attach(APP)
    host.requestStop(APP)
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ state: 'failed', ready: false, lastFailure: 'worker did not exit' }) })
    await flushPromises()
    confirmButton().click()
    await flushPromises()

    const failure = document.body.querySelector('[data-testid="application-stop-failure"]')?.textContent ?? ''
    expect(failure).toContain('applications.fullMode.stopFailed(Signal Desk)')
    expect(failure).toContain('worker did not exit')
    expect(confirmButton().textContent?.trim()).toBe('applications.fullMode.tryAgain')
    expect(host.keptApplicationIds).toEqual([APP])
  })
})
