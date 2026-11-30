import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrivateNetworkBlockedNotice from '../PrivateNetworkBlockedNotice.vue'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useNodeListStore } from '~/stores/nodeListStore'

/** autobyteus-661 REQ-017 (VIS-P1-09, worded as a guess): AutoByteus's notice above Private Network's page. */
describe('PrivateNetworkBlockedNotice', () => {
  beforeEach(() => setActivePinia(createPinia()))
  const joined = (possiblyBlocked: { nodeId: string; name: string }[]) => ({
    state: 'joined' as const, message: '', machine: { name: 'home-mac', ip: '100.88.10.10', id: 'm', account: 'alex@example.com' }, machines: [], possiblyBlocked,
  })

  it('names each node that looked blocked, with the advice; nothing when none did', () => {
    const network = usePrivateNetworkNodesStore()
    vi.spyOn(network, 'load').mockResolvedValue()
    network.overview = joined([{ nodeId: 'srv_a', name: 'studio' }])
    const wrapper = mount(PrivateNetworkBlockedNotice)
    expect(wrapper.get('[data-testid="private-network-possibly-blocked"]').text()).toBe(
      'studio is online on your private network but doesn’t answer AutoByteus. Your tailnet’s access rules may block it.'
      + 'In the Tailscale admin console, under Access controls, let your machines reach each other.')
    network.overview = joined([])
    expect(mount(PrivateNetworkBlockedNotice).find('[data-testid="private-network-possibly-blocked"]').exists()).toBe(false)
  })

  it('shows nothing while this node is not on the network', () => {
    const network = usePrivateNetworkNodesStore()
    vi.spyOn(network, 'load').mockResolvedValue()
    network.overview = { ...joined([{ nodeId: 'srv_a', name: 'studio' }]), state: 'signedOut' }
    expect(mount(PrivateNetworkBlockedNotice).find('[data-testid="private-network-possibly-blocked"]').exists()).toBe(false)
  })

  it('CR-T5-002: also a controlled node this window probed and found possibly blocked, once', () => {
    const network = usePrivateNetworkNodesStore()
    vi.spyOn(network, 'load').mockResolvedValue()
    network.overview = joined([{ nodeId: 'srv_a', name: 'studio' }])
    const list = useNodeListStore()
    const row = (key: string, name: string) => ({ key, nodeId: key, entryIds: ['e'], windowAddress: 'http://100.64.0.7:8000', peer: null, name, isEmbedded: false })
    vi.spyOn(list, 'rows', 'get').mockReturnValue([row('srv_a', 'studio'), row('srv_b', 'mini'), row('srv_c', 'fine')] as never)
    list.facts = {
      srv_a: { probe: { ok: false, cause: 'possiblyBlocked' }, remote: null, availability: null, checkedAt: 'x' },
      srv_b: { probe: { ok: false, cause: 'possiblyBlocked' }, remote: null, availability: null, checkedAt: 'x' },
      srv_c: { probe: { ok: true, nodeId: 'srv_c' }, remote: null, availability: null, checkedAt: 'x' },
    } as never
    const lines = mount(PrivateNetworkBlockedNotice).findAll('[data-testid="private-network-possibly-blocked"] p').map((p) => p.text())
    expect(lines).toEqual([
      'studio is online on your private network but doesn’t answer AutoByteus. Your tailnet’s access rules may block it.',
      'mini is online on your private network but doesn’t answer AutoByteus. Your tailnet’s access rules may block it.',
      'In the Tailscale admin console, under Access controls, let your machines reach each other.',
    ])
  })
})
