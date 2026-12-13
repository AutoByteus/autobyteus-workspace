import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const history = vi.hoisted(() => ({ applyRunActivity: vi.fn() }))
vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => history }))

import { useRunStatusStore } from '../../runStatusStore'

/**
 * autobyteus-688 C-8: a listed run's last activity is its node's (`lastActivityAt` on `/ws/run-status`). The run-status
 * store keeps it with the run's state and hands it to the run list, which keeps the later time by minute.
 */
const state = (lastActivityAt: string | null) => ({ answer: 'ok' as const, node: null, status: 'running' as const, backgroundTasksRunning: 0, lastTurnFailed: false, lastActivityAt })

describe('a run\'s last activity, as its node tells it (autobyteus-688 C-8)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    history.applyRunActivity.mockClear()
  })

  it('a snapshot and a state change hand the told time to the run list, with the run\'s kind', () => {
    const store = useRunStatusStore()
    store.apply({ type: 'RUN_STATUS_SNAPSHOT', payload: { runs: [
      { kind: 'agent', runId: 'a1', ...state('2026-12-01T10:15:03.000Z'), agents: [] },
      { kind: 'agent_org', runId: 'o1', ...state(null), agents: [] },
    ] } })
    expect(history.applyRunActivity).toHaveBeenCalledExactlyOnceWith({ kind: 'agent', runId: 'a1' }, '2026-12-01T10:15:03.000Z')
    store.apply({ type: 'RUN_STATE_CHANGED', payload: { kind: 'agent_org', runId: 'o1', ...state('2026-12-01T10:16:00.000Z') } })
    expect(history.applyRunActivity).toHaveBeenLastCalledWith({ kind: 'agent_org', runId: 'o1' }, '2026-12-01T10:16:00.000Z')
    expect(store.runStateOf({ kind: 'agent_org', runId: 'o1' })?.lastActivityAt).toBe('2026-12-01T10:16:00.000Z')
  })

  it('a state with no told time leaves the run list as it is', () => {
    useRunStatusStore().apply({ type: 'RUN_STATE_CHANGED', payload: { kind: 'agent_team', runId: 't1', ...state(null) } })
    expect(history.applyRunActivity).not.toHaveBeenCalled()
  })
})

describe('the run list keeps an Org run\'s later activity, by minute (autobyteus-688 C-8)', () => {
  it('moves the Org\'s history item forward only to a later minute', async () => {
    const { applyRunActivityForStore } = await import('../../runHistoryNavigationStoreActions')
    const item = { rootRunId: 'o1', lastActivityAt: '2026-12-01T10:15:00.000Z' }
    const store = { agentOrgHistory: [item], navigationProjection: null } as never as Parameters<typeof applyRunActivityForStore>[0]
    expect(applyRunActivityForStore(store, { kind: 'agent_org', runId: 'o1' }, '2026-12-01T10:15:59.000Z')).toBe(false)
    expect(applyRunActivityForStore(store, { kind: 'agent_org', runId: 'o1' }, '2026-12-01T09:00:00.000Z')).toBe(false)
    expect(applyRunActivityForStore(store, { kind: 'agent_org', runId: 'o1' }, '2026-12-01T10:16:00.000Z')).toBe(true)
    expect(store.agentOrgHistory[0]!.lastActivityAt).toBe('2026-12-01T10:16:00.000Z')
    expect(applyRunActivityForStore(store, { kind: 'agent_org', runId: 'unknown' }, '2026-12-01T11:00:00.000Z')).toBe(false)
  })
})
