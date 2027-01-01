import { expect, it, vi } from 'vitest'
import { useAddressReach } from '~/composables/userActionRequests/useAddressReach'

const where = { phone: false, embedded: false, peer: null as string | null }
vi.mock('~/stores/activeContextStore', () => ({ useActiveContextStore: () => ({}) }))
vi.mock('~/stores/mobileNodeSessionStore', () => ({ useMobileNodeSessionStore: () => ({ session: { nodeName: 'Phone target' } }) }))
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ getEntryById: () => ({ name: 'Remote' }) }) }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => ({ isEmbeddedWindow: where.embedded }) }))
vi.mock('~/composables/remoteRuns/remoteRunFile', () => ({ remoteRunFileNode: () => where.peer }))
vi.mock('~/utils/remoteAccess/mobileRuntime', () => ({ isMobileRemoteAccessRuntime: () => where.phone }))

it.each([
  [false, true, null, null], [false, true, 'Peer', 'Peer'], [false, false, null, 'Remote'],
  [true, false, null, 'Phone target'], [true, false, 'Peer', 'Peer'],
] as const)('loopback reach on phone=%s embedded=%s peer=%s', (phone, embedded, peer, expected) => {
  Object.assign(where, { phone, embedded, peer })
  const reach = useAddressReach()
  for (const host of ['foo.localhost', 'LOCALHOST.', '127.1', '127.9.9.9', '0.0.0.0', '[::1]']) {
    expect(reach('http://' + host + ':1234/path')).toBe(expected)
  }
  expect(reach('https://localhost.example.com')).toBeNull()
  expect(reach('http://192.168.0.3')).toBeNull()
})
