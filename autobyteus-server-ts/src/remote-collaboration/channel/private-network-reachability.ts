import type { TransportFailureReason } from "./transport-failure-reason.js";

/**
 * Why a peer got no answer, as the Nodes page reads it: the transport's reason, or for a peer on the private network
 * (autobyteus-661 REQ-017, Solution Designer CR-T5-001 (b)):
 * - `possiblyBlocked`: its machine is online on the private network, but its node does not answer through the relay.
 *   This is a guess, not proof: a tailnet access rule drops the connection, which tsnet shows as a dial timeout.
 * - `offline`: its machine is offline on the private network.
 * A machine the network does not list keeps the transport's reason.
 */
export type PeerUnreachableReason = TransportFailureReason | "possiblyBlocked" | "offline";

/** A machine's state on this node's private network: `undefined` when the network does not list it (or none is set up). */
export type NetworkMachineOnline = (machine: string) => Promise<boolean | undefined>;

type PeerOnNetwork = Readonly<{ nodeId: string; name: string; machine: string | null }>;

/**
 * Tells a peer that does not answer over the private network apart (REQ-017), and keeps the peers that last looked
 * blocked, for the Private Network page's notice. A peer is no longer listed once it answers again, goes offline or
 * leaves the network's list. In memory only: the Nodes page asks every peer when it opens.
 */
export class PrivateNetworkReachability {
  private readonly blocked = new Map<string, Readonly<{ nodeId: string; name: string }>>();

  constructor(private readonly machineOnline: NetworkMachineOnline | null) {}

  async classify(peer: PeerOnNetwork, reason: TransportFailureReason): Promise<PeerUnreachableReason> {
    if (!peer.machine || !this.machineOnline || reason === "not_found") return reason;
    const online = await this.machineOnline(peer.machine).catch(() => undefined);
    if (online === true) {
      this.blocked.set(peer.nodeId, Object.freeze({ nodeId: peer.nodeId, name: peer.name }));
      return "possiblyBlocked";
    }
    this.blocked.delete(peer.nodeId);
    return online === false ? "offline" : reason;
  }

  /** The peer answered: it is not blocked. */
  reached(nodeId: string): void {
    this.blocked.delete(nodeId);
  }

  possiblyBlocked(): readonly Readonly<{ nodeId: string; name: string }>[] {
    return Object.freeze([...this.blocked.values()]);
  }
}
