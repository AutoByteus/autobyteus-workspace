import type { AvailableCollaboratorEntry } from "../../agent-collaboration/collaborators/available-collaborator-entry.js";
import { onNode, type RunningAgentEntry } from "../../agent-collaboration/running/running-agent-entry.js";
import type { PeerNodeStatus, PeerDiscoveryChannel } from "../../agent-collaboration/execution/remote/peer-discovery-channel.js";
import type { RemoteChannelRefusal } from "../../agent-collaboration/execution/remote/remote-run-channel.js";
import type { AvailableAgentRuntimesReport } from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import type { PeerClient } from "../channel/peer-client.js";
import type { PeerNode } from "../domain/peer-node.js";
import type { PeerRefusal } from "../domain/peer-refusal.js";

/**
 * This node's discovery of its peers (autobyteus-261 DS-001, DS-002), the `PeerDiscoveryChannel`. Nothing is
 * stored: every call asks the peers now (REQ-407).
 * - `listPeerNodes`: every peer in pairing order, all asked for *availability*
 *   at the same time, each within the peer request bound. `available` is an accepted answer; anything else
 *   (a refusal by the peer, the wrong node, an HTTP error such as an older build's 404, a transport failure or a
 *   timeout) is `unavailable`: `listAvailableAgents` with that node says why.
 * - `listAvailableAgents`: the peer by name (the same refusals as `delegate_task`), then its *available agents*.
 * - `listRunningAgents` (autobyteus-492): the peer by name, then its *running agents*.
 * - `listAvailableAgentRuntimes` (autobyteus-771 DEC-017): the peer by name, then what it can run now.
 * - `listAvailableAgentsOf`, `checkAvailabilityOf`: one peer by its node ID, for the Nodes page (autobyteus-267,
 *   one-nodes-tab DS-004); an unreachable peer's refusal carries the classified `reason`.
 */
export class PeerNodeDiscovery implements PeerDiscoveryChannel {
  constructor(private readonly dependencies: Readonly<{
    peers: Readonly<{ list(): Promise<readonly PeerNode[]> }>;
    client: Pick<PeerClient, "findPeer" | "checkAvailability" | "listAvailableAgents" | "runningAgents" | "availableAgentRuntimes">;
  }>) {}

  async listPeerNodes(): Promise<readonly PeerNodeStatus[] | RemoteChannelRefusal> {
    const peers = await this.dependencies.peers.list();
    const statuses = await Promise.all(peers.map((peer) => this.dependencies.client.checkAvailability(peer.nodeId)
      .then((answer) => answer.accepted ? "available" as const : "unavailable" as const, () => "unavailable" as const)));
    return Object.freeze(peers.map((peer, index) => Object.freeze({ name: peer.name, status: statuses[index]! })));
  }

  async listAvailableAgents(node: string): Promise<readonly AvailableCollaboratorEntry[] | RemoteChannelRefusal> {
    const peer = await this.dependencies.client.findPeer(node);
    if ("accepted" in peer) return peer;
    return this.listAvailableAgentsOf(peer.nodeId);
  }

  /**
   * autobyteus-492 DS-002: the peer by name (the same refusals as `listAvailableAgents`), then its running runs a person
   * started, asked now; each entry with `node`, this owner's name for the peer.
   */
  async listRunningAgents(node: string): Promise<readonly RunningAgentEntry[] | RemoteChannelRefusal> {
    const peer = await this.dependencies.client.findPeer(node);
    if ("accepted" in peer) return peer;
    const answer = await this.dependencies.client.runningAgents(peer.nodeId);
    return answer.accepted ? Object.freeze(answer.agents.map((entry) => onNode(entry, peer.name))) : answer;
  }

  async listAvailableAgentRuntimes(node: string, runtime?: string): Promise<AvailableAgentRuntimesReport | RemoteChannelRefusal> {
    const peer = await this.dependencies.client.findPeer(node);
    if ("accepted" in peer) return peer;
    const answer = await this.dependencies.client.availableAgentRuntimes(peer.nodeId, runtime);
    return answer.accepted ? answer.report : answer;
  }

  /**
   * A peer's offer by its node ID (autobyteus-267): the one path for the agent tools (after the name lookup above)
   * and for the Nodes page. The client applies the pairing, the 20 s bound and the refusal codes.
   */
  async listAvailableAgentsOf(nodeId: string): Promise<readonly AvailableCollaboratorEntry[] | PeerRefusal> {
    const answer = await this.dependencies.client.listAvailableAgents(nodeId);
    return answer.accepted ? answer.agents : answer;
  }

  /**
   * Whether a peer admits this node's requests now (one-nodes-tab DS-004: asked on the other node for the direction
   * "it → this node"). The same question `listPeerNodes` asks, for one peer, with the refusal that says why not.
   */
  checkAvailabilityOf(nodeId: string): Promise<Readonly<{ accepted: true }> | PeerRefusal> {
    return this.dependencies.client.checkAvailability(nodeId);
  }
}
