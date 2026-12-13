import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { REFUSAL_REPORT_INTERVAL_MS, useNodeAccessStore } from '../../nodeAccessStore'
import { useWindowNodeContextStore } from '../../windowNodeContextStore'

/**
 * autobyteus-661 CR-T6-004: a window only reports a refused credential; the main process checks it (its own owner
 * request) and the window takes the states it answers.
 */
describe('nodeAccessStore.reportRefused', () => {
  let checkNodeAccess: ReturnType<typeof vi.fn>
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
    checkNodeAccess = vi.fn(async () => ({ ok: true, states: { 'remote-1': 'needs_connecting' } }))
    vi.stubGlobal('window', Object.assign(globalThis.window ?? {}, {
      electronAPI: { getNodeAccessStates: vi.fn(async () => ({})), onNodeAccessChanged: vi.fn(), checkNodeAccess },
    }))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('asks the main process to check, takes its states, and reports an entry at most every 10 s', async () => {
    const access = useNodeAccessStore()
    access.states = { 'remote-1': 'connected' }
    checkNodeAccess.mockResolvedValueOnce({ ok: true, states: { 'remote-1': 'connected' } })
    await access.reportRefused('remote-1')
    expect(checkNodeAccess).toHaveBeenCalledWith('remote-1')
    expect(access.stateOf('remote-1')).toBe('connected')
    await access.reportRefused('remote-1')
    expect(checkNodeAccess).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(REFUSAL_REPORT_INTERVAL_MS)
    await access.reportRefused('remote-1')
    expect(checkNodeAccess).toHaveBeenCalledTimes(2)
    expect(access.stateOf('remote-1')).toBe('needs_connecting')
    // Already needs connecting: nothing more to check.
    vi.advanceTimersByTime(REFUSAL_REPORT_INTERVAL_MS)
    await access.reportRefused('remote-1')
    expect(checkNodeAccess).toHaveBeenCalledTimes(2)
  })

  it('the bound window reports its own node; the embedded node\'s window and a browser report nothing', async () => {
    const access = useNodeAccessStore()
    const windowNode = useWindowNodeContextStore()
    await access.reportWindowNodeRefused()
    expect(checkNodeAccess).not.toHaveBeenCalled()
    windowNode.entryId = 'remote-1'
    expect(access.windowUsesOwnerCredential()).toBe(true)
    await access.reportWindowNodeRefused()
    expect(checkNodeAccess).toHaveBeenCalledWith('remote-1')
    vi.stubGlobal('window', Object.assign(globalThis.window, { electronAPI: undefined }))
    expect(access.windowUsesOwnerCredential()).toBe(false)
  })
})
