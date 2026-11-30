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

/** What an agent reads for a peer that looks blocked: a guess, worded as one (an access rule drop looks like a dial timeout). */
export const POSSIBLY_BLOCKED_TEXT = "it is online on the private network but does not answer AutoByteus; the tailnet's access rules may block it";
/** What an agent reads for a peer whose machine is offline on the private network. */
export const OFFLINE_TEXT = "it is offline on the private network";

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

  /**
   * `classify` with its words: the reason, and the text an agent reads for the two private-network reasons (`detail`
   * null: the transport's own detail stands). The peer client builds its refusal from it.
   */
  async explain(peer: PeerOnNetwork, reason: TransportFailureReason): Promise<Readonly<{ reason: PeerUnreachableReason; detail: string | null }>> {
    const classified = await this.classify(peer, reason);
    const detail = classified === "possiblyBlocked" ? POSSIBLY_BLOCKED_TEXT : classified === "offline" ? OFFLINE_TEXT : null;
    return Object.freeze({ reason: classified, detail });
  }

  /** The peer answered: it is not blocked. */
  reached(nodeId: string): void {
    this.blocked.delete(nodeId);
  }

  /**
   * The peers that last looked blocked, read against the current peers (CR-T5-003): only a peer still paired over the
   * private network, under its current name. One removed, unpaired or no longer on the network is dropped.
   */
  possiblyBlocked(current: readonly Readonly<{ nodeId: string; name: string; paired: boolean; machine: string | null }>[]):
    readonly Readonly<{ nodeId: string; name: string }>[] {
    const byId = new Map(current.map((peer) => [peer.nodeId, peer]));
    const listed: Readonly<{ nodeId: string; name: string }>[] = [];
    for (const nodeId of [...this.blocked.keys()]) {
      const peer = byId.get(nodeId);
      if (!peer || !peer.paired || !peer.machine) { this.blocked.delete(nodeId); continue; }
      listed.push(Object.freeze({ nodeId, name: peer.name }));
    }
    return Object.freeze(listed);
  }
}
