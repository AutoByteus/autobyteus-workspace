import { describe, expect, it, vi } from 'vitest'
import { applyE2ESecretStoreIsolation } from '../e2eSecretStoreIsolation'

// autobyteus-623 REQ-005 (AC-006): the switch that keeps an isolated app away from the OS secret store, per platform.
describe('applyE2ESecretStoreIsolation', () => {
  const run = (platform: NodeJS.Platform) => {
    const appendSwitch = vi.fn()
    applyE2ESecretStoreIsolation({ appendSwitch }, platform)
    return appendSwitch.mock.calls
  }

  it('macOS: a mock keychain', () => { expect(run('darwin')).toEqual([['use-mock-keychain']]) })
  it('Linux: the basic password store', () => { expect(run('linux')).toEqual([['password-store', 'basic']]) })
  it('Windows: nothing (DPAPI is per user and data folder)', () => { expect(run('win32')).toEqual([]) })
})
