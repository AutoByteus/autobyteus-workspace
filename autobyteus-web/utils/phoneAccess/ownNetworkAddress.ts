import { GetPrivateNetworkOverview } from '~/graphql/queries/privateNetworkNodesQueries'
import { getApolloClient } from '~/utils/apolloClient'

/** What this file reads of the private network overview; the store's own type would make `utils` depend on `stores`. */
type OwnNetwork = { state: string; server: object | null; machine: { ip: string } | null }

/** The node's port on a private network (the node's `PRIVATE_NETWORK_NODE_PORT`). */
export const PRIVATE_NETWORK_NODE_PORT = 8000

/**
 * autobyteus-945: where a phone reaches this node on a VPN the owner runs, or `null`. Such a VPN runs inside the node:
 * the computer's network report does not hold the address, and the desktop cannot probe it without being on the VPN.
 */
export const readOwnNetworkAddress = async (): Promise<string | null> => {
  const { data } = await getApolloClient().query<{ privateNetwork: OwnNetwork }>({ query: GetPrivateNetworkOverview, fetchPolicy: 'network-only' })
  const network = data?.privateNetwork
  return network?.state === 'joined' && network.server && network.machine
    ? `http://${network.machine.ip}:${PRIVATE_NETWORK_NODE_PORT}`
    : null
}
