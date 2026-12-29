import { describe, expect, it } from 'vitest'
import { classifyOnPrivateNetwork } from '~/utils/privateNetworkReachability'

/** autobyteus-661 REQ-017, CR-T5-002: a controlled node the window probed at a private address. */
describe('classifyOnPrivateNetwork', () => {
  const machines = [{ ip: '100.64.0.7', online: true }, { ip: '100.64.0.8', online: false }]
  it('online + listed + no answer → possiblyBlocked; offline → offline; unlisted → unchanged', () => {
    expect(classifyOnPrivateNetwork('timeout', 'http://100.64.0.7:8000', machines)).toBe('possiblyBlocked')
    expect(classifyOnPrivateNetwork('unreachable', 'http://100.64.0.7:8000', machines)).toBe('possiblyBlocked')
    expect(classifyOnPrivateNetwork('timeout', 'http://100.64.0.8:8000', machines)).toBe('offline')
    expect(classifyOnPrivateNetwork('timeout', 'http://100.64.0.9:8000', machines)).toBe('timeout')
    expect(classifyOnPrivateNetwork('timeout', 'http://192.168.2.31:8001', machines)).toBe('timeout')
  })
  it('keeps every other cause, and an address it cannot read', () => {
    for (const cause of ['refused', 'not_found', 'not_autobyteus', 'network_refused', 'host_refused'] as const) {
      expect(classifyOnPrivateNetwork(cause, 'http://100.64.0.7:8000', machines)).toBe(cause)
    }
    expect(classifyOnPrivateNetwork('timeout', null, machines)).toBe('timeout')
    expect(classifyOnPrivateNetwork('timeout', 'not a url', machines)).toBe('timeout')
  })
})
