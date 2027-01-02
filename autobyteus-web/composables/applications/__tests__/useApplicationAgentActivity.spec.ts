import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const query = vi.hoisted(() => vi.fn())
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }))

import { useApplicationAgentActivity } from '../useApplicationAgentActivity'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'

const APP = 'bundle-app__pkg__lead-radar'
const row = (runId: string) => ({ runId, runKind: 'AGENT', name: 'Lead Scout', request: 'Find leads', status: 'WORKING', lastActivityAt: '2026-12-05T10:00:00.000Z' })
const answer = (rows: unknown[]) => ({ data: { applicationAgentActivity: rows }, errors: undefined })
const feed = (workingAgentCount: number) => useRunningApplicationsStore().applyMessage({
  type: 'RUNNING_APPLICATIONS',
  payload: { applications: [{ applicationId: APP, state: 'RUNNING', workingAgentCount, agentActivityRevision: 0 }], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId: 'node-1' },
})

describe('useApplicationAgentActivity (autobyteus-732, DS-006)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    query.mockReset()
  })

  it('reads the app\'s runs from the node, and again when the running list changes its working count', async () => {
    query.mockResolvedValueOnce(answer([row('run-1')]))
    const activity = useApplicationAgentActivity(ref(APP))
    await flushPromises()
    expect(query).toHaveBeenCalledWith(expect.objectContaining({ variables: { applicationId: APP }, fetchPolicy: 'network-only' }))
    expect(activity.rows.value.map((item) => item.runId)).toEqual(['run-1'])
    expect(activity.loaded.value).toBe(true)

    query.mockResolvedValueOnce(answer([row('run-2'), row('run-1')]))
    feed(2)
    await flushPromises()
    expect(query).toHaveBeenCalledTimes(2)
    expect(activity.rows.value.map((item) => item.runId)).toEqual(['run-2', 'run-1'])
  })

  it('keeps the rows it has and says so when a read fails', async () => {
    query.mockResolvedValueOnce(answer([row('run-1')]))
    const activity = useApplicationAgentActivity(ref(APP))
    await flushPromises()
    query.mockRejectedValueOnce(new Error('node unreachable'))
    feed(1)
    await flushPromises()
    expect(activity.rows.value.map((item) => item.runId)).toEqual(['run-1'])
    expect(activity.error.value).toBe('node unreachable')
  })

  it('reads nothing without an app, and a read still in flight when the list closes fills nothing', async () => {
    let release!: (value: unknown) => void
    query.mockReturnValueOnce(new Promise((resolve) => { release = resolve }))
    const id = ref<string | null>(APP)
    const activity = useApplicationAgentActivity(id)
    id.value = null
    await flushPromises()
    release(answer([row('late')]))
    await flushPromises()
    expect(activity.rows.value).toEqual([])
    expect(activity.loaded.value).toBe(false)
    expect(query).toHaveBeenCalledTimes(1)
  })
})
