/**
 * autobyteus-661 PC-F2 (contract §3 case 1): a node's own machine on its private network and the machines that network
 * lists, as that node's server reports them now (`privateNetwork { state machine { id } machines { id } }`); `null`
 * while it is not joined.
 */
export type PrivateNetworkMachines = Readonly<{ machine: string; machines: readonly string[] }>

export const privateNetworkMachinesOf = (data: unknown): PrivateNetworkMachines | null => {
  const network = (data as { privateNetwork?: { state?: unknown; machine?: { id?: unknown } | null; machines?: { id?: unknown }[] } } | null)?.privateNetwork
  const machine = network?.machine?.id
  if (network?.state !== 'joined' || typeof machine !== 'string' || !machine) return null
  const machines = (network.machines ?? []).map((entry) => entry.id).filter((id): id is string => typeof id === 'string' && id.length > 0)
  return Object.freeze({ machine, machines: Object.freeze(machines) })
}

/**
 * One-click Pair goes over the private network when both nodes are joined to the same one: this node's machine (the
 * grant's `forMachine`) and the other node's machine (the pair's `machine`), each from its own server; otherwise `null`
 * (pair by plain address).
 */
export const privateNetworkPairRoute = (
  here: PrivateNetworkMachines | null,
  there: PrivateNetworkMachines | null,
): Readonly<{ forMachine: string; machine: string }> | null =>
  here && there && here.machine !== there.machine && here.machines.includes(there.machine)
    ? Object.freeze({ forMachine: here.machine, machine: there.machine })
    : null
