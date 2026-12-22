import type { NodeNetwork } from '~/types/remoteAccess';
import { portOfBaseUrl } from '~/utils/phoneAccess/phoneConnectionWays';

/** Who an MCP gateway address is for. */
export type McpGatewayAudience = 'this_computer' | 'local_network' | 'tailscale';
export type McpGatewayAddress = { audience: McpGatewayAudience; url: string };

/** The MCP gateway of the node at `baseUrl`. */
export const mcpGatewayUrl = (baseUrl: string): string => `${baseUrl.replace(/\/+$/, '')}/mcp/gateway`;

/**
 * The gateway addresses that work: the window's own one, and the ones other computers can use, from the node's network
 * report: the local network's while the node accepts it, and Tailscale's (always accepted, NA-3). The node's port is
 * the window address's port, which an `https` window address does not tell: then, as without a report, only the
 * window's own address is listed. Each address appears once, under its network when it is one of a network's.
 */
export const mcpGatewayAddresses = (nodeBaseUrl: string, network: NodeNetwork | null): McpGatewayAddress[] => {
  const windowUrl = mcpGatewayUrl(nodeBaseUrl);
  const networkAddresses: McpGatewayAddress[] = [];
  if (network && new URL(nodeBaseUrl).protocol === 'http:') {
    const port = portOfBaseUrl(nodeBaseUrl);
    const add = (audience: McpGatewayAudience, host: string) => {
      networkAddresses.push({ audience, url: mcpGatewayUrl(`http://${host}:${port}`) });
    };
    if (network.localNetwork?.allowed) {
      network.localNetwork.addresses.forEach((address) => add('local_network', address));
    }
    if (network.tailscale) add('tailscale', network.tailscale.address);
  }
  return networkAddresses.some((address) => address.url === windowUrl)
    ? networkAddresses
    : [{ audience: 'this_computer', url: windowUrl }, ...networkAddresses];
};
