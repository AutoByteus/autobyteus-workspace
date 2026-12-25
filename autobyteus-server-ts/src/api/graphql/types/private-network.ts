import { Arg, Field, Int, Mutation, ObjectType, Query, Resolver } from "type-graphql";
import { GraphQLError } from "graphql";
import { getProcessPrivateNetwork } from "../../../compositions/private-network-composition.js";
import { getProcessRemoteCollaboration } from "../../../remote-collaboration/remote-collaboration-services.js";
import { NodeVisibilityError } from "../../../private-network/node-visibility.js";
import { PrivateNetworkUnavailableError, type VpnOverview } from "../../../private-network/private-network-role.js";
import { ExtensionError } from "../../../extensions/domain/extension-error.js";

/** Whether other nodes may find this node (autobyteus-661 contract §1): both off by default. */
@ObjectType()
export class NodeVisibilityGql {
  /** "Visible on my private network". */
  @Field(() => Boolean) privateNetwork!: boolean;
  /** "Visible on my local network". */
  @Field(() => Boolean) localNetwork!: boolean;
}

/** The machine a found node runs on (contract §4). */
@ObjectType()
export class FoundMachineGql {
  @Field(() => String) id!: string;
  @Field(() => String) name!: string;
  /** The account that added the machine ("added by"). */
  @Field(() => String, { nullable: true }) account!: string | null;
  /** The account that shared it into this network, when it is shared. */
  @Field(() => String, { nullable: true }) sharedBy!: string | null;
}

/** A node found on the private network: visible there, not this node, not paired with it. */
@ObjectType()
export class FoundOnPrivateNetworkGql {
  @Field(() => String) nodeId!: string;
  @Field(() => String) name!: string;
  /** Its private address (pair with `machine`; over a routed provider, its plain VPN address). */
  @Field(() => String) address!: string;
  /** `null` over a routed provider (autobyteus-736): the VPN says nothing about the machine. */
  @Field(() => FoundMachineGql, { nullable: true }) machine!: FoundMachineGql | null;
  /** The network provider it was found over. */
  @Field(() => String) provider!: string;
  /** A machine on the owner's account (an unknown machine of yours); otherwise someone else's. */
  @Field(() => Boolean) mine!: boolean;
}

/** A node found on the local network: "<name> at <address>". */
@ObjectType()
export class FoundOnLocalNetworkGql {
  @Field(() => String) nodeId!: string;
  @Field(() => String) name!: string;
  @Field(() => String) address!: string;
}

/** The private network's part of Found: its state (notSetUp without the extension) and the nodes found while joined. */
@ObjectType()
export class FoundOnPrivateNetworkListGql {
  @Field(() => String) state!: string;
  @Field(() => String) message!: string;
  @Field(() => [FoundOnPrivateNetworkGql]) nodes!: FoundOnPrivateNetworkGql[];
}

/** This machine on the private network. */
@ObjectType()
export class PrivateNetworkThisMachineGql {
  @Field(() => String) name!: string;
  @Field(() => String) ip!: string;
  @Field(() => String) id!: string;
  @Field(() => String, { nullable: true }) account!: string | null;
}

/** One other machine of the private network. */
@ObjectType()
export class PrivateNetworkMachineGql {
  @Field(() => String) name!: string;
  @Field(() => String) ip!: string;
  @Field(() => String) id!: string;
  @Field(() => String, { nullable: true }) account!: string | null;
  @Field(() => String, { nullable: true }) sharedBy!: string | null;
  @Field(() => Boolean) online!: boolean;
}

/** A node this node controls or pairs with over the private network that is online there but does not answer (REQ-017). */
@ObjectType()
export class PossiblyBlockedNodeGql {
  @Field(() => String) nodeId!: string;
  @Field(() => String) name!: string;
}

/** A VPN this computer is on (core's facts; autobyteus-736 C-5). */
@ObjectType()
export class HostVpnGql {
  @Field(() => String) address!: string;
  /** The VPN's network as shown; `null` when it cannot be told. */
  @Field(() => String, { nullable: true }) range!: string | null;
  @Field(() => String) interface!: string;
}

/** The VPN in use: its address and network. */
@ObjectType()
export class VpnInUseGql {
  @Field(() => String) address!: string;
  @Field(() => String, { nullable: true }) range!: string | null;
}

/** The stored choice that is not connected now: by its network, or by its address when the network is unknown. */
@ObjectType()
export class VpnChoiceGql {
  @Field(() => String, { nullable: true }) range!: string | null;
  @Field(() => String, { nullable: true }) address!: string | null;
}

/** The Private network card's VPN part (C-2a): `noVpn` · `vpnOff` · `offer` · `vpnChanged` · `inUse` · `container` · `notRouted`. */
@ObjectType()
export class PrivateNetworkVpnGql {
  @Field(() => String) state!: string;
  @Field(() => [HostVpnGql]) vpns!: HostVpnGql[];
  @Field(() => VpnInUseGql, { nullable: true }) inUse!: VpnInUseGql | null;
  @Field(() => VpnChoiceGql, { nullable: true }) previous!: VpnChoiceGql | null;
}

const toVpn = (vpn: VpnOverview): PrivateNetworkVpnGql => ({
  state: vpn.state,
  vpns: vpn.vpns.map((entry) => ({ ...entry })),
  inUse: vpn.inUse ? { ...vpn.inUse } : null,
  previous: vpn.previous ? { range: "range" in vpn.previous ? vpn.previous.range : null, address: "address" in vpn.previous ? vpn.previous.address : null } : null,
});

const refusedVpn = async <T>(operation: () => Promise<T>): Promise<T> => {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof PrivateNetworkUnavailableError || error instanceof ExtensionError) {
      throw new GraphQLError(error.message, { extensions: { code: error.code } });
    }
    throw error;
  }
};

/** The server of a network the owner runs (autobyteus-945). */
@ObjectType()
export class PrivateNetworkServerGql {
  @Field(() => String) name!: string;
  /** This computer is the server. */
  @Field(() => Boolean) here!: boolean;
  @Field(() => Int) port!: number;
  /** The names of the devices that have connected; only on the server. */
  @Field(() => [String]) devices!: string[];
}

/** The private network now: its state (`notSetUp` without the extension), this machine and the network's machines. */
@ObjectType()
export class PrivateNetworkGql {
  @Field(() => String) state!: string;
  @Field(() => String) message!: string;
  @Field(() => PrivateNetworkThisMachineGql, { nullable: true }) machine!: PrivateNetworkThisMachineGql | null;
  @Field(() => [PrivateNetworkMachineGql]) machines!: PrivateNetworkMachineGql[];
  /** autobyteus-661 REQ-017: peers whose machine is online but which did not answer through the relay when last asked (a guess). */
  @Field(() => [PossiblyBlockedNodeGql]) possiblyBlocked!: PossiblyBlockedNodeGql[];
  /** autobyteus-736: the VPN part of a routed provider (`notRouted` otherwise). */
  @Field(() => PrivateNetworkVpnGql) vpn!: PrivateNetworkVpnGql;
  /** autobyteus-945: the network's address range, when the provider says it. */
  @Field(() => String, { nullable: true }) range!: string | null;
  /** autobyteus-945: the server of a network the owner runs; `null` otherwise. */
  @Field(() => PrivateNetworkServerGql, { nullable: true }) server!: PrivateNetworkServerGql | null;
}

/** The private network on the Nodes tab (autobyteus-661): this node's two visibility switches and the Found lists, owner only. */
@Resolver()
export class PrivateNetworkResolver {
  @Query(() => NodeVisibilityGql)
  async nodeVisibility(): Promise<NodeVisibilityGql> {
    return { ...await getProcessPrivateNetwork().visibility.state() };
  }

  /** The private network now: This node's line; the desktop's proxy reads the machine list from it. */
  @Query(() => PrivateNetworkGql)
  async privateNetwork(): Promise<PrivateNetworkGql> {
    const role = getProcessPrivateNetwork().role;
    const [overview, vpn] = await Promise.all([role.overview(), role.vpnOverview()]);
    return {
      vpn: toVpn(vpn),
      state: overview.state, message: overview.message,
      machine: overview.machine ? { ...overview.machine } : null,
      machines: overview.machines.map((machine) => ({ ...machine })),
      range: overview.range,
      server: overview.server ? { ...overview.server, devices: [...overview.server.devices] } : null,
      possiblyBlocked: overview.state === "joined"
        ? getProcessRemoteCollaboration().reachability.possiblyBlocked(await getProcessRemoteCollaboration().peers.list()).map((node) => ({ ...node })) : [],
    };
  }

  /** What the Nodes tab finds on the private network now (autobyteus-661 contract §4); the app leaves out the nodes it controls. */
  @Query(() => FoundOnPrivateNetworkListGql)
  async foundOnPrivateNetwork(): Promise<FoundOnPrivateNetworkListGql> {
    const found = await getProcessPrivateNetwork().found.onPrivateNetwork();
    return { ...found, nodes: found.nodes.map((node) => ({ ...node, machine: node.machine ? { ...node.machine } : null })) };
  }

  /** One look at the local network (contract §4b); the app asks again while it wants to see more. */
  @Query(() => [FoundOnLocalNetworkGql])
  async foundOnLocalNetwork(): Promise<FoundOnLocalNetworkGql[]> {
    return (await getProcessPrivateNetwork().found.onLocalNetwork()).map((node) => ({ ...node }));
  }

  /** "Use this network" (autobyteus-736 C-5): the routed provider in use uses the VPN at `address`; the card's VPN part after it. */
  @Mutation(() => PrivateNetworkVpnGql)
  async useVpnNetwork(@Arg("address", () => String) address: string): Promise<PrivateNetworkVpnGql> {
    const role = getProcessPrivateNetwork().role;
    return refusedVpn(async () => {
      await role.useNetwork(address);
      return toVpn(await role.vpnOverview());
    });
  }

  /** "Stop using this network". */
  @Mutation(() => PrivateNetworkVpnGql)
  async stopUsingVpnNetwork(): Promise<PrivateNetworkVpnGql> {
    const role = getProcessPrivateNetwork().role;
    return refusedVpn(async () => {
      await role.stopUsing();
      return toVpn(await role.vpnOverview());
    });
  }

  /** Changes one or both switches; turning the local one on needs local-network connections allowed first. */
  @Mutation(() => NodeVisibilityGql)
  async setNodeVisibility(
    @Arg("privateNetwork", () => Boolean, { nullable: true }) privateNetwork: boolean | null,
    @Arg("localNetwork", () => Boolean, { nullable: true }) localNetwork: boolean | null,
  ): Promise<NodeVisibilityGql> {
    try {
      return { ...await getProcessPrivateNetwork().visibility.set({ privateNetwork, localNetwork }) };
    } catch (error) {
      if (error instanceof NodeVisibilityError) throw new GraphQLError(error.message, { extensions: { code: error.code } });
      throw error;
    }
  }
}
