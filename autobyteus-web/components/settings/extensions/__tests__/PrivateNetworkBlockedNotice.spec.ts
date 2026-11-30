import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrivateNetworkBlockedNotice from '../PrivateNetworkBlockedNotice.vue'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'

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
})
