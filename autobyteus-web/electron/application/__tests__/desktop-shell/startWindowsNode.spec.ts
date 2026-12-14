import { expect, it, vi } from 'vitest'
import { startWindowsNode } from '../../startWindowsNode'

it.each(['first', 'retry', 'stop failed', 'start failed'])('initialization after setup: %s', async mode => {
  const events: string[] = []
  const setup = {
    ensureSetUp: async () => { events.push('setup') },
    retryStart: () => { events.push('retry') },
    started: () => { events.push('ready') },
    startFailed: vi.fn(),
  }
  const manager = {
    stopServer: async () => { events.push('stop'); if (mode === 'stop failed') throw Error(mode) },
    initializeServer: async () => { events.push('start'); if (mode === 'start failed') throw Error(mode) },
  }
  const ready = startWindowsNode(setup, manager, mode === 'first' ? undefined : manager)
  expect(events).toEqual(mode === 'first' ? ['setup'] : ['retry', 'stop'])
  if (mode.endsWith('failed')) {
    await expect(ready).rejects.toThrow(mode)
    expect(setup.startFailed).toHaveBeenCalledWith(expect.objectContaining({ message: mode }))
    expect(events).toEqual(mode === 'stop failed' ? ['retry', 'stop'] : ['retry', 'stop', 'start'])
  } else {
    await ready
    expect(events.slice(-2)).toEqual(['start', 'ready'])
    expect(setup.startFailed).not.toHaveBeenCalled()
  }
})
