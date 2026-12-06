import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { closePage } = vi.hoisted(() => ({ closePage: vi.fn() }))
vi.mock('~/stores/applicationHostStore', () => ({ useApplicationHostStore: () => ({ closePage }) }))

import { useRunningApplicationsStore } from '../runningApplicationsStore'

const list = (applications: { applicationId: string; state: 'STARTING' | 'RUNNING' | 'STOPPING'; workingAgentCount: number }[], stopped: string[] = []) => ({
  type: 'RUNNING_APPLICATIONS' as const,
  payload: { applications, stoppedApplicationIds: stopped },
})

describe('runningApplicationsStore (autobyteus-732, record F)', () => {
  beforeEach(() => { setActivePinia(createPinia()); closePage.mockReset() })

  it('holds the node list: running means ready or stopping, with the working count', () => {
    const store = useRunningApplicationsStore()
    expect(store.received).toBe(false)
    store.applyMessage(list([
      { applicationId: 'a', state: 'RUNNING', workingAgentCount: 2 },
      { applicationId: 'b', state: 'STARTING', workingAgentCount: 0 },
      { applicationId: 'c', state: 'STOPPING', workingAgentCount: 1 },
    ]))
    expect(store.received).toBe(true)
    expect(store.runningIds).toEqual(['a', 'c'])
    expect(store.isRunning('b')).toBe(false)
    expect(store.stateOf('b')).toBe('STARTING')
    expect(store.workingCountOf('a')).toBe(2)
    expect(store.workingCountOf('z')).toBe(0)
    expect(store.revisionOf('a')).toBe('RUNNING:2')
  })

  it('closes kept pages only for apps the user stopped, never for apps merely missing from the list', () => {
    const store = useRunningApplicationsStore()
    store.applyMessage(list([{ applicationId: 'a', state: 'RUNNING', workingAgentCount: 0 }]))
    store.applyMessage(list([]))
    expect(closePage).not.toHaveBeenCalled()
    store.applyMessage(list([], ['a']))
    expect(closePage).toHaveBeenCalledWith('a')
  })

  it('knows nothing again after a rebinding, until the next node sends its list', () => {
    const store = useRunningApplicationsStore()
    store.applyMessage(list([{ applicationId: 'a', state: 'RUNNING', workingAgentCount: 0 }], ['b']))
    store.reset()
    expect(store.received).toBe(false)
    expect(store.runningIds).toEqual([])
    expect(store.stoppedApplicationIds).toEqual([])
  })
})
