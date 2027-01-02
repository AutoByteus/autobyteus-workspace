import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { closePage, host } = vi.hoisted(() => ({
  closePage: vi.fn(),
  host: {
    shownApplicationId: null as string | null,
    launches: {} as Record<string, { status: string }>,
    stopPending: false,
    stopRequestApplicationId: null as string | null,
  },
}))
vi.mock('~/stores/applicationHostStore', () => ({ useApplicationHostStore: () => ({ ...host, closePage }) }))

import { useApplicationStore } from '../../applicationStore'
import { useRunningApplicationsStore } from '../../runningApplicationsStore'

const list = (
  applications: { applicationId: string; state: 'STARTING' | 'RUNNING' | 'STOPPING'; workingAgentCount: number; agentActivityRevision: number }[],
  stopped: string[] = [],
  nodeInstanceId = 'node-1',
) => ({
  type: 'RUNNING_APPLICATIONS' as const,
  payload: { applications, stoppedApplicationIds: stopped, installedApplicationsRevision: 0, nodeInstanceId },
})

describe('runningApplicationsStore (autobyteus-732, record F)', () => {
  beforeEach(() => { setActivePinia(createPinia()); closePage.mockReset() })

  it('refreshes only an observed catalog, on a different node or revision, not on worker changes', () => {
    const store = useRunningApplicationsStore()
    const apps = useApplicationStore()
    const read = vi.spyOn(apps, 'fetchApplications').mockResolvedValue([])
    store.applyMessage(list([]))
    expect(read).not.toHaveBeenCalled()
    apps.hasFetched = true
    store.applyMessage(list([]))
    expect(read).not.toHaveBeenCalled()
    const changed = list([])
    changed.payload.installedApplicationsRevision = 1
    store.applyMessage(changed)
    store.applyMessage(changed)
    store.applyMessage(list([], [], 'node-2'))
    expect(read.mock.calls).toEqual([[true], [true]])
  })

  it('holds the node list: running means ready or stopping, with the working count', () => {
    const store = useRunningApplicationsStore()
    expect(store.received).toBe(false)
    store.applyMessage(list([
      { applicationId: 'a', state: 'RUNNING', workingAgentCount: 2, agentActivityRevision: 0 },
      { applicationId: 'b', state: 'STARTING', workingAgentCount: 0, agentActivityRevision: 0 },
      { applicationId: 'c', state: 'STOPPING', workingAgentCount: 1, agentActivityRevision: 0 },
    ]))
    expect(store.received).toBe(true)
    expect(store.runningIds).toEqual(['a', 'c'])
    expect(store.isRunning('b')).toBe(false)
    expect(store.stateOf('b')).toBe('STARTING')
    expect(store.workingCountOf('a')).toBe(2)
    expect(store.workingCountOf('z')).toBe(0)
    expect(store.revisionOf('a')).toBe('RUNNING:2:0')
  })

  it('changes the revision when the app deletes one of its runs (autobyteus-80 UC-002), so an open Agent activity refetches', () => {
    const store = useRunningApplicationsStore()
    store.applyMessage(list([{ applicationId: 'a', state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 0 }]))
    const before = store.revisionOf('a')
    store.applyMessage(list([{ applicationId: 'a', state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 1 }]))
    expect(store.revisionOf('a')).not.toBe(before)
    expect(store.revisionOf('a')).toBe('RUNNING:0:1')
  })

  it('closes kept pages only for apps the user stopped, never for apps merely missing from the list', () => {
    const store = useRunningApplicationsStore()
    store.applyMessage(list([{ applicationId: 'a', state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 0 }]))
    store.applyMessage(list([]))
    expect(closePage).not.toHaveBeenCalled()
    store.applyMessage(list([], ['a']))
    expect(closePage).toHaveBeenCalledWith('a')
  })

  it('calls an app shown and running only when this window shows its ready page, the node runs it and it is not being stopped (autobyteus-39 app chat voice)', () => {
    const store = useRunningApplicationsStore()
    const shownAndReady = { shownApplicationId: 'a', launches: { a: { status: 'ready' } }, stopPending: false, stopRequestApplicationId: null }
    Object.assign(host, shownAndReady)
    expect(store.isShownAndRunning('a'), 'no list from the node yet').toBe(false)
    store.applyMessage(list([{ applicationId: 'a', state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 0 }]))
    expect(store.isShownAndRunning('a')).toBe(true)
    expect(store.isShownAndRunning('b')).toBe(false)

    for (const change of [
      { shownApplicationId: null },
      { shownApplicationId: 'b' },
      { launches: {} },
      { launches: { a: { status: 'preparing' } } },
      { stopPending: true, stopRequestApplicationId: 'a' },
    ]) {
      Object.assign(host, shownAndReady, change)
      expect(store.isShownAndRunning('a'), JSON.stringify(change)).toBe(false)
    }
    // A Stop question that has not been answered does not end it (the page is then covered instead).
    Object.assign(host, shownAndReady, { stopRequestApplicationId: 'a' })
    expect(store.isShownAndRunning('a')).toBe(true)

    for (const state of ['STARTING', 'STOPPING'] as const) {
      Object.assign(host, shownAndReady)
      store.applyMessage(list([{ applicationId: 'a', state, workingAgentCount: 0, agentActivityRevision: 0 }]))
      expect(store.isShownAndRunning('a'), state).toBe(false)
    }
  })

  it('knows nothing again after a rebinding, until the next node sends its list', () => {
    const store = useRunningApplicationsStore()
    store.applyMessage(list([{ applicationId: 'a', state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 0 }], ['b']))
    store.reset()
    expect(store.received).toBe(false)
    expect(store.runningIds).toEqual([])
    expect(store.stoppedApplicationIds).toEqual([])
  })

  it('autobyteus-781 counts a node restart when the node instance ID changes; the first list is not one, nor a same-node reconnect', () => {
    const store = useRunningApplicationsStore()
    store.applyMessage(list([], [], 'node-1'))
    expect(store.nodeRestarts).toBe(0)
    store.applyMessage(list([], [], 'node-1'))
    expect(store.nodeRestarts).toBe(0)
    store.applyMessage(list([], [], 'node-2'))
    expect(store.nodeRestarts).toBe(1)
    expect(closePage).not.toHaveBeenCalled()
  })

  it('autobyteus-781 forgets the last node instance on a rebinding: the next node\'s first list is not a restart', () => {
    const store = useRunningApplicationsStore()
    store.applyMessage(list([], [], 'node-1'))
    store.reset()
    store.applyMessage(list([], [], 'other-node'))
    expect(store.nodeRestarts).toBe(0)
  })
})
