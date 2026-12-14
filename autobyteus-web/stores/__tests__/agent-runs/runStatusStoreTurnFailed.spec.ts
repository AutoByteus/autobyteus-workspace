import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => ({ applyRunActivity: vi.fn() }) }))

import { useRunStatusStore } from '../../runStatusStore'

/**
 * autobyteus-83 SR-006/SR-008: the feed's open failure sits beside the status it never changes. `status` still says whether
 * the agent is live; `lastTurnFailed` is read only for the word a not-live agent shows.
 */
const agent = (agentRunId: string, status: 'offline' | 'idle' | 'running' | 'error', lastTurnFailed: boolean) =>
  ({ agentRunId, status, backgroundTasksRunning: 0, lastTurnFailed })
const team = { kind: 'agent_team' as const, runId: 'team-1' }
const teamState = (status: 'offline' | 'idle' | 'running', lastTurnFailed: boolean) =>
  ({ answer: 'ok' as const, node: null, status, backgroundTasksRunning: 0, lastTurnFailed, lastActivityAt: null })

describe('the run status feed keeps an agent\'s open failure beside its status (autobyteus-83)', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('a snapshot tells each agent\'s flag and the run\'s; liveness still reads only the status', () => {
    const store = useRunStatusStore()
    store.apply({ type: 'RUN_STATUS_SNAPSHOT', payload: { runs: [
      { ...team, ...teamState('offline', true), agents: [agent('lead', 'offline', true), agent('dev', 'offline', false)] },
    ] } })
    expect(store.lastTurnFailedOf('lead')).toBe(true)
    expect(store.lastTurnFailedOf('dev')).toBe(false)
    expect(store.lastTurnFailedOf('nobody')).toBe(false)
    expect(store.runStateOf(team)?.lastTurnFailed).toBe(true)
    // A failed, stopped agent is still not live: the flag changes no liveness reader.
    expect(store.isLive('lead')).toBe(false)
    expect(store.isRunLive(team)).toBe(false)
    expect(store.statusOf('lead')).toBe('offline')
  })

  it('a status change moves the flag, and a snapshot of the run forgets an agent it no longer names', () => {
    const store = useRunStatusStore()
    store.apply({ type: 'RUN_STATUS_SNAPSHOT', payload: { runs: [{ ...team, ...teamState('idle', false), agents: [agent('lead', 'idle', false)] }] } })
    store.apply({ type: 'RUN_STATUS_CHANGED', payload: { ...team, ...agent('lead', 'offline', true) } })
    expect(store.lastTurnFailedOf('lead')).toBe(true)
    store.apply({ type: 'RUN_STATUS_CHANGED', payload: { ...team, ...agent('lead', 'running', false) } })
    expect(store.lastTurnFailedOf('lead')).toBe(false)
    store.apply({ type: 'RUN_STATUS_CHANGED', payload: { ...team, ...agent('lead', 'offline', true) } })
    store.apply({ type: 'RUN_STATUS_SNAPSHOT', payload: { runs: [{ ...team, ...teamState('idle', false), agents: [] }] } })
    expect(store.lastTurnFailedOf('lead')).toBe(false)
  })

  it('a Team run state change moves the Team\'s flag', () => {
    const store = useRunStatusStore()
    store.apply({ type: 'RUN_STATE_CHANGED', payload: { ...team, ...teamState('offline', true) } })
    expect(store.runStateOf(team)?.lastTurnFailed).toBe(true)
    store.apply({ type: 'RUN_STATE_CHANGED', payload: { ...team, ...teamState('idle', false) } })
    expect(store.runStateOf(team)?.lastTurnFailed).toBe(false)
  })

  it('a tree row\'s flag, by the ID the row names: an agent\'s own, a Team run\'s, any agent of an Org\'s mounted team', () => {
    const store = useRunStatusStore()
    store.apply({ type: 'RUN_STATUS_SNAPSHOT', payload: { runs: [
      { ...team, ...teamState('offline', true), agents: [agent('lead', 'offline', true), agent('dev', 'idle', false)] },
    ] } })
    const row = (kind: 'agent' | 'team' | 'org_team', statusIds: string[]) => ({ kind, statusIds }) as never
    expect(store.treeRowLastTurnFailedOf(row('agent', ['lead']), 'lead')).toBe(true)
    expect(store.treeRowLastTurnFailedOf(row('agent', ['dev']), 'dev')).toBe(false)
    expect(store.treeRowLastTurnFailedOf(row('team', ['lead']), 'team-1')).toBe(true)
    expect(store.treeRowLastTurnFailedOf(row('org_team', ['dev', 'lead']), 'org_team:x')).toBe(true)
    expect(store.treeRowLastTurnFailedOf(row('org_team', ['dev']), 'org_team:y')).toBe(false)
  })
})
