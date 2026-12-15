import type { NeedsLaunchEntry, RemoteChannelRefusal } from "../../agent-collaboration/execution/remote/remote-run-channel.js";
import type { PeerUnreachableReason } from "../channel/private-network-reachability.js";

/**
 * A refusal about a peer as this node's client produced it: the port's refusal plus, for `PEER_UNREACHABLE` caused by
 * the transport, the classified `reason` (one-nodes-tab REQ-707; over the private network also `possiblyBlocked` or
 * `offline`, autobyteus-661 REQ-017). The reason is for the Nodes page; the agents read
 * the refusal's message, unchanged.
 */
export type PeerRefusal = RemoteChannelRefusal & Readonly<{ reason?: PeerUnreachableReason;
  /** autobyteus-771: a start refused for want of a launch names every agent that needs one. */
  needsLaunch?: readonly NeedsLaunchEntry[] }>;
