import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const h = vi.hoisted(() => ({
  list: { changeSubjectOf: vi.fn(), askAgain: vi.fn(), askAll: vi.fn(), setUnfinishedStep: vi.fn() },
  connector: { plan: vi.fn(), run: vi.fn() },
}))
vi.mock('~/stores/nodeListStore', () => ({ useNodeListStore: () => h.list }))
vi.mock('~/services/nodeCollaboration/windowNodeCollaborationConnector', () => ({ useNodeCollaborationConnector: () => h.connector }))

import { useNodeChangeDialogStore } from '../../nodeChangeDialogStore'

/** one-nodes-tab DS-003, UIS-004: the one confirmation; after a run it tells the list (dialog → list only). */

const subject = { target: { rowKey: 'srv_b', name: '8003', nodeId: 'srv_b', entryIds: ['d1'], windowAddress: 'http://localhost:8003' },
  here: { name: 'Embedded Node', nodeId: 'srv_a', windowAddress: 'http://127.0.0.1:29695' } }
const planOf = (kind: string, steps: Array<{ id: string; status: string; error?: unknown }>) =>
  ({ kind, target: subject.target, here: subject.here, steps, phase: 'confirm', candidates: { here: [], there: [] } })

describe('nodeChangeDialogStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.useFakeTimers()
    h.list.changeSubjectOf.mockReturnValue(subject)
  })

  it('opens a plan with steps; a plan with nothing to do or a node that cannot be read asks the row again', async () => {
    const store = useNodeChangeDialogStore()
    h.connector.plan.mockResolvedValueOnce(planOf('connect', [{ id: 'pair', status: 'todo' }]))
    await store.request('connect', 'srv_b')
    expect(store.plan?.kind).toBe('connect')
    store.cancel()
    h.connector.plan.mockResolvedValueOnce(planOf('finish', []))
    await store.request('finish', 'srv_b')
    h.connector.plan.mockRejectedValueOnce(new Error('down'))
    await store.request('finish', 'srv_b')
    expect(store.plan).toBeNull()
    expect(h.list.askAgain).toHaveBeenCalledTimes(2)
  })

  it('a connect run that stopped keeps its failed step on the row; a run that finished clears it and closes after a moment', async () => {
    const store = useNodeChangeDialogStore()
    const error = { code: 'PEER_UNREACHABLE', message: 'x' }
    h.connector.plan.mockResolvedValueOnce(planOf('connect', [{ id: 'turnOnThere', status: 'todo' }]))
    await store.request('connect', 'srv_b')
    h.connector.run.mockImplementationOnce(async (plan: any) => { plan.steps[0].status = 'failed'; plan.steps[0].error = error; plan.phase = 'failed' })
    await store.confirm()
    expect(h.list.setUnfinishedStep).toHaveBeenLastCalledWith('srv_b', { id: 'turnOnThere', status: 'failed', error })
    expect(h.list.askAgain).toHaveBeenCalledWith('srv_b')
    expect(store.plan?.phase).toBe('failed')
    h.connector.run.mockImplementationOnce(async (plan: any) => { plan.steps[0].status = 'done'; plan.phase = 'done' })
    const done = store.confirm()
    await vi.advanceTimersByTimeAsync(700)
    await done
    expect(h.list.setUnfinishedStep).toHaveBeenLastCalledWith('srv_b', null)
    expect(store.plan).toBeNull()
  })

  it('extensions-ui-516 TR-011/TR-019: Pair and Unpair on a row run their plan with no confirmation; Pairing… while it runs', async () => {
    const store = useNodeChangeDialogStore()
    const connect = planOf('connect', [{ id: 'pair', status: 'todo' }])
    let release!: () => void
    h.connector.plan.mockResolvedValueOnce(connect)
    h.connector.run.mockImplementationOnce(() => new Promise<void>((resolve) => { release = () => { connect.steps[0]!.status = 'done'; resolve() } }))
    const running = store.pairDirect('srv_b')
    await vi.advanceTimersByTimeAsync(0)
    expect(store.pairing).toEqual(['srv_b'])
    expect(store.plan).toBeNull()
    release()
    await running
    expect(store.pairing).toEqual([])
    expect(h.list.setUnfinishedStep).toHaveBeenCalledWith('srv_b', null)
    h.connector.plan.mockResolvedValueOnce(planOf('disconnect', [{ id: 'unpair', status: 'todo' }]))
    h.connector.run.mockResolvedValueOnce(undefined)
    await store.unpairDirect('srv_b')
    expect(h.connector.plan).toHaveBeenLastCalledWith('disconnect', subject.target, subject.here)
    expect(store.plan).toBeNull()
    h.connector.plan.mockRejectedValueOnce(new Error('down'))
    await store.pairDirect('srv_b')
    expect(h.list.askAgain).toHaveBeenCalledWith('srv_b')
  })

  it('autobyteus-944 AC-011 a pair over a refused local network waits on its row: Allow repeats the control with a new plan, Cancel changes nothing', async () => {
    const store = useNodeChangeDialogStore()
    const held = () => ({ ...planOf('connect', [{ id: 'pair', status: 'todo' }]), allowLocalNetworkFirst: true })
    h.connector.plan.mockResolvedValueOnce(held())
    await store.pairDirect('srv_b')
    expect(store.allowFirst).toEqual({ key: 'srv_b', then: 'pair' })
    expect([store.pairing, store.plan]).toEqual([[], null])
    store.cancelAllow()
    expect(store.allowFirst).toBeNull()
    expect(h.connector.run).not.toHaveBeenCalled()

    // Allowed: the one-click Pair runs, with a plan made now.
    h.connector.plan.mockResolvedValueOnce(held()).mockResolvedValueOnce(planOf('connect', [{ id: 'pair', status: 'todo' }]))
    await store.pairDirect('srv_b')
    await store.allowed()
    expect(store.allowFirst).toBeNull()
    expect(h.connector.run).toHaveBeenCalledOnce()

    // A fixing button (Pair again, Try again): the confirmation opens only after Allow.
    h.connector.plan.mockResolvedValueOnce({ ...held(), kind: 'finish' }).mockResolvedValueOnce(planOf('finish', [{ id: 'pair', status: 'todo' }]))
    await store.request('finish', 'srv_b')
    expect([store.allowFirst, store.plan]).toEqual([{ key: 'srv_b', then: 'finish' }, null])
    await store.allowed()
    expect(store.plan?.kind).toBe('finish')
    expect(h.connector.plan).toHaveBeenLastCalledWith('finish', subject.target, subject.here)
    expect(h.connector.run).toHaveBeenCalledOnce()
  })
})
