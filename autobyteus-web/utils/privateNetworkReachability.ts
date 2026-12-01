import type { NodeProbeCause } from '~/utils/nodeIdentityProbe'

/** A machine of this node's private network as the overview lists it. */
export interface NetworkMachineState { ip: string; online: boolean }

/** The transport failures an access-rule drop can look like (through the relay: no answer, or the tunnel failed). */
const NETWORK_FAILURES: readonly NodeProbeCause[] = ['timeout', 'unreachable']

/**
 * autobyteus-661 REQ-017 (CR-T5-002), the window's half of the node's rule: a node the window probed at a private
 * address that is one of the network's machines is told apart when it does not answer. Online → `possiblyBlocked`
 * (a guess: an access rule drop looks like a timeout), offline → `offline`; an address the network does not list, or
 * any other cause, stays as it is. The node classifies its peers by the same rule (`PrivateNetworkReachability`).
 */
export const classifyOnPrivateNetwork = (cause: NodeProbeCause, address: string | null | undefined,
  machines: readonly NetworkMachineState[]): NodeProbeCause => {
  if (!address || !NETWORK_FAILURES.includes(cause)) return cause
  let host: string
  try { host = new URL(address).hostname.replace(/^\[|\]$/g, '') } catch { return cause }
  const machine = machines.find((candidate) => candidate.ip === host)
  if (!machine) return cause
  return machine.online ? 'possiblyBlocked' : 'offline'
}
