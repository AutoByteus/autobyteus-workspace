import { describe, expect, it } from 'vitest'
import type { NodeNetwork } from '~/types/remoteAccess'
import { mcpGatewayAddresses } from '../mcpGatewayAddresses'

const network = (changes: Partial<NodeNetwork> = {}): NodeNetwork => ({
  wslNetworking: null,
  computerName: 'Test computer',
  runsInContainer: false,
  configuredBaseUrl: null,
  tailscale: { address: '100.64.0.7', dnsName: 'test-computer.tailnet.ts.net' },
  vpnAddresses: ['10.8.0.3'],
  localNetwork: { networkId: 'gw_0123456789abcdef', addresses: ['192.168.2.10'], allowed: true },
  ...changes,
})

const own = 'http://127.0.0.1:29695'

describe('mcpGatewayAddresses', () => {
  it('lists this computer, then the allowed local network, then Tailscale, on the window address\'s port', () => {
    expect(mcpGatewayAddresses(`${own}/`, network())).toEqual([
      { audience: 'this_computer', url: 'http://127.0.0.1:29695/mcp/gateway' },
      { audience: 'local_network', url: 'http://192.168.2.10:29695/mcp/gateway' },
      { audience: 'tailscale', url: 'http://100.64.0.7:29695/mcp/gateway' },
    ])
  })

  it('lists every address of the local network', () => {
    const two = network({ tailscale: null, localNetwork: { networkId: 'gw_0123456789abcdef', addresses: ['192.168.2.10', '192.168.3.10'], allowed: true } })
    expect(mcpGatewayAddresses(own, two).map((address) => address.url)).toEqual([
      'http://127.0.0.1:29695/mcp/gateway',
      'http://192.168.2.10:29695/mcp/gateway',
      'http://192.168.3.10:29695/mcp/gateway',
    ])
  })

  it('lists no address of a local network the node does not accept; Tailscale stays', () => {
    const refused = network({ localNetwork: { networkId: 'gw_0123456789abcdef', addresses: ['192.168.2.10'], allowed: false } })
    expect(mcpGatewayAddresses(own, refused).map((address) => address.audience)).toEqual(['this_computer', 'tailscale'])
  })

  it('lists only the window\'s address before the report, without a network, and for a node in a container', () => {
    const only = [{ audience: 'this_computer', url: 'http://127.0.0.1:29695/mcp/gateway' }]
    expect(mcpGatewayAddresses(own, null)).toEqual(only)
    expect(mcpGatewayAddresses(own, network({ tailscale: null, localNetwork: null }))).toEqual(only)
    expect(mcpGatewayAddresses(own, network({
      runsInContainer: true,
      tailscale: null,
      vpnAddresses: [],
      localNetwork: { networkId: 'this-computer', addresses: [], allowed: true },
    }))).toEqual(only)
  })

  it('lists only the window\'s address for a node in WSL with NAT networking', () => {
    expect(mcpGatewayAddresses(own, network({ wslNetworking: 'nat', tailscale: null, vpnAddresses: [], localNetwork: null })))
      .toEqual([{ audience: 'this_computer', url: 'http://127.0.0.1:29695/mcp/gateway' }])
  })

  it('adds nothing to an https window address, which does not tell the node\'s own port', () => {
    expect(mcpGatewayAddresses('https://node.tailnet.ts.net', network()))
      .toEqual([{ audience: 'this_computer', url: 'https://node.tailnet.ts.net/mcp/gateway' }])
  })

  it('shows a remote node\'s window address once, under its network', () => {
    expect(mcpGatewayAddresses('http://192.168.2.10:29695', network())).toEqual([
      { audience: 'local_network', url: 'http://192.168.2.10:29695/mcp/gateway' },
      { audience: 'tailscale', url: 'http://100.64.0.7:29695/mcp/gateway' },
    ])
    expect(mcpGatewayAddresses('http://100.64.0.7:29695', network()).map((address) => address.audience))
      .toEqual(['local_network', 'tailscale'])
  })

  it('keeps a remote window\'s address as its own row when the node lists no such address', () => {
    const refused = network({ localNetwork: { networkId: 'gw_0123456789abcdef', addresses: ['192.168.2.10'], allowed: false }, tailscale: null })
    expect(mcpGatewayAddresses('http://192.168.2.10:29695', refused))
      .toEqual([{ audience: 'this_computer', url: 'http://192.168.2.10:29695/mcp/gateway' }])
  })
})
