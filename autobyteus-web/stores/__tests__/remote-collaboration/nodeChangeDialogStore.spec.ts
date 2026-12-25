import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const h = vi.hoisted(() => ({
  list: { changeSubjectOf: vi.fn(), rowByKey: vi.fn(), askAgain: vi.fn(), askAll: vi.fn(), setUnfinishedStep: vi.fn(), pairingEnded: vi.fn(),
    movedFromPaired: {} as Record<string, true> },
  peers: { unpair: vi.fn() },
  connector: { plan: vi.fn(), run: vi.fn() },
}))
vi.mock('~/stores/nodeListStore', () => ({ useNodeListStore: () => h.list }))
vi.mock('~/stores/remoteCollaborationStore', () => ({ useRemoteCollaborationStore: () => h.peers }))
vi.mock('~/services/nodeCollaboration/windowNodeCollaborationConnector', () => ({ useNodeCollaborationConnector: () => h.connector }))

import { useNodeChangeDialogStore } from '../../nodeChangeDialogStore'

/** one-nodes-tab DS-003, UIS-004: the one confirmation; after a run it tells the list (dialog → list only). */

const subject = { target: { rowKey: 'srv_b', name: '8003', nodeId: 'srv_b', entryIds: ['d1'], windowAddress: 'http://localhost:8003' },
  here: { name: 'Embedded Node', nodeId: 'srv_a', windowAddress: 'http://127.0.0.1:29695' } }
/** The row of a node this app controls, and of one it does not. */
const controlled = { key: 'srv_b', nodeId: 'srv_b', entryIds: ['d1'] }
const pairedOnly = { key: 'srv_b', nodeId: 'srv_b', entryIds: [] as string[] }
const planOf = (kind: string, steps: Array<{ id: string; status: string; error?: unknown }>) =>
  ({ kind, target: subject.target, here: subject.here, steps, phase: 'confirm', candidates: { here: [], there: [] } })

describe('nodeChangeDialogStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.useFakeTimers()
    h.list.changeSubjectOf.mockReturnValue(subject)
    h.list.rowByKey.mockReturnValue(controlled)
    h.list.movedFromPaired = {}
  })

  it('opens a plan with steps; a plan with nothing to do or a node that cannot be read asks the row again', async () => {
    const store = useNodeChangeDialogStore()
    h.connector.plan.mockResolvedValueOnce(planOf('finish', [{ id: 'pair', status: 'todo' }]))
    await store.request('finish', 'srv_b')
    expect(store.plan?.kind).toBe('finish')
    store.cancel()
    h.connector.plan.mockResolvedValueOnce(planOf('finish', []))
    await store.request('finish', 'srv_b')
    h.connector.plan.mockRejectedValueOnce(new Error('down'))
    await store.request('finish', 'srv_b')
    expect(store.plan).toBeNull()
    expect(h.list.askAgain).toHaveBeenCalledTimes(2)
  })

  it('a finish run that stopped keeps its failed step on the row; a run that finished clears it and closes after a moment', async () => {
    const store = useNodeChangeDialogStore()
    const error = { code: 'PEER_UNREACHABLE', message: 'x' }
    h.connector.plan.mockResolvedValueOnce(planOf('finish', [{ id: 'turnOnThere', status: 'todo' }]))
    await store.request('finish', 'srv_b')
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

  it('extensions-ui-516 TR-011: Pair on a row runs its plan with no confirmation; "pairing" while it runs', async () => {
    const store = useNodeChangeDialogStore()
    const connect = planOf('connect', [{ id: 'pair', status: 'todo' }])
    let release!: () => void
    h.connector.plan.mockResolvedValueOnce(connect)
    h.connector.run.mockImplementationOnce(() => new Promise<void>((resolve) => { release = () => { connect.steps[0]!.status = 'done'; resolve() } }))
    const running = store.pairDirect('srv_b')
    await vi.advanceTimersByTimeAsync(0)
    expect(store.pairing).toEqual(['srv_b'])
    expect(store.changeOf('srv_b')).toBe('pairing')
    expect(store.plan).toBeNull()
    release()
    await running
    expect([store.pairing, store.changeOf('srv_b')]).toEqual([[], null])
    expect(h.list.setUnfinishedStep).toHaveBeenCalledWith('srv_b', null)
    h.connector.plan.mockRejectedValueOnce(new Error('down'))
    await store.pairDirect('srv_b')
    expect(h.list.askAgain).toHaveBeenCalledWith('srv_b')
    expect(h.list.pairingEnded).not.toHaveBeenCalled()
  })

  describe('autobyteus-950 AC-005 AC-013 Unpair', () => {
    const disconnect = () => planOf('disconnect', [{ id: 'unpairThere', status: 'todo' }, { id: 'unpairHere', status: 'todo' }])

    it('of a controlled node runs on both sides without a dialog; done, what was answered before is dropped', async () => {
      const store = useNodeChangeDialogStore()
      h.list.movedFromPaired = { srv_b: true }
      let release!: () => void
      h.connector.plan.mockResolvedValueOnce(disconnect())
      h.connector.run.mockImplementationOnce((plan: any) => new Promise<void>((resolve) => { release = () => { plan.phase = 'done'; resolve() } }))
      const running = store.unpair('srv_b')
      await vi.advanceTimersByTimeAsync(0)
      expect(store.changeOf('srv_b')).toBe('unpairing')
      // The row's "You now control …" goes with the pairing.
      expect(h.list.movedFromPaired).toEqual({})
      // A second click while it runs does nothing.
      await store.unpair('srv_b')
      expect(h.connector.plan).toHaveBeenCalledTimes(1)
      expect(h.list.pairingEnded).not.toHaveBeenCalled()
      release()
      await running
      expect(h.connector.plan).toHaveBeenLastCalledWith('disconnect', subject.target, subject.here)
      expect(h.list.setUnfinishedStep).toHaveBeenCalledWith('srv_b', null)
      expect(h.list.pairingEnded).toHaveBeenCalledWith('srv_b')
      expect(h.list.askAgain).not.toHaveBeenCalled()
      expect([store.changeOf('srv_b'), store.plan]).toEqual([null, null])
      expect(h.peers.unpair).not.toHaveBeenCalled()
    })

    it('that the other node refuses or does not answer asks the row again, which says what it then finds', async () => {
      const store = useNodeChangeDialogStore()
      h.connector.plan.mockResolvedValueOnce(disconnect())
      h.connector.run.mockImplementationOnce(async (plan: any) => { plan.steps[0].status = 'failed'; plan.phase = 'failed' })
      await store.unpair('srv_b')
      // A node that cannot be read, and a plan with nothing to do.
      h.connector.plan.mockRejectedValueOnce(new Error('down'))
      await store.unpair('srv_b')
      h.connector.plan.mockResolvedValueOnce(planOf('disconnect', []))
      await store.unpair('srv_b')
      expect(h.list.askAgain).toHaveBeenCalledTimes(3)
      expect(h.list.pairingEnded).not.toHaveBeenCalled()
      expect(store.changeOf('srv_b')).toBeNull()
    })

    it('AC-015 of a node this app does not control removes this node\'s record, which tells the other; refused, the row is asked again', async () => {
      const store = useNodeChangeDialogStore()
      h.list.rowByKey.mockReturnValue(pairedOnly)
      h.peers.unpair.mockResolvedValueOnce(undefined)
      await store.unpair('srv_b')
      expect(h.peers.unpair).toHaveBeenCalledWith('srv_b')
      expect(h.list.pairingEnded).toHaveBeenCalledWith('srv_b')
      expect(h.connector.plan).not.toHaveBeenCalled()
      h.list.pairingEnded.mockClear()
      h.peers.unpair.mockRejectedValueOnce(new Error('refused'))
      await store.unpair('srv_b')
      expect(h.list.askAgain).toHaveBeenCalledWith('srv_b')
      expect(h.list.pairingEnded).not.toHaveBeenCalled()
      expect(store.changeOf('srv_b')).toBeNull()
    })

    it('AC-013 Remove and finishing a pair count as a running change of their row only while they run', async () => {
      const store = useNodeChangeDialogStore()
      for (const [kind, change] of [['remove', 'removing'], ['finish', 'pairing']] as const) {
        h.connector.plan.mockResolvedValueOnce(planOf(kind, [{ id: 'step', status: 'todo' }]))
        await store.request(kind, 'srv_b')
        expect(store.changeOf('srv_b')).toBeNull()
        let release!: () => void
        h.connector.run.mockImplementationOnce((plan: any) => { plan.phase = 'running'; return new Promise<void>((resolve) => { release = () => { plan.phase = 'done'; resolve() } }) })
        const running = store.confirm()
        await vi.advanceTimersByTimeAsync(0)
        expect([store.changeOf('srv_b'), store.changeOf('another')]).toEqual([change, null])
        release()
        await vi.advanceTimersByTimeAsync(700)
        await running
        expect(store.changeOf('srv_b')).toBeNull()
      }
    })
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
