import { describe, expect, it, vi } from "vitest";
import { PeerClient } from "../../../../src/remote-collaboration/channel/peer-client.js";
import { OFFLINE_TEXT, POSSIBLY_BLOCKED_TEXT, PrivateNetworkReachability } from "../../../../src/remote-collaboration/channel/private-network-reachability.js";
import { PeerNodeDiscovery } from "../../../../src/remote-collaboration/discovery/peer-node-discovery.js";
import type { PeerNode } from "../../../../src/remote-collaboration/domain/peer-node.js";
import { PeerConnector } from "../../../../src/remote-collaboration/channel/peer-connector.js";
import { testSigner } from "../../../helpers/peer-node-keys.js";

/**
 * autobyteus-661 REQ-017 (Solution Designer CR-T5-001 (b)): a peer paired over the private network that does not answer
 * through the relay is told apart by its machine's state on the network (the scripted program's machine list): online
 * → `possiblyBlocked` (a guess: an access rule drop looks like a dial timeout), offline → `offline`, not listed → the
 * transport's reason. A peer that answers is normal and leaves the possibly-blocked list.
 */
const SELF = "srv_selfSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS";
const HOSTS: Record<string, number> = { blocked: 11, off: 12, gone: 13, fine: 14, lan: 15 }
const peerOn = (name: string, machine: string | null): PeerNode => ({ nodeId: `srv_${name}`.padEnd(40, "N"), name, address: `http://100.88.1.${HOSTS[name]}:8000`,
  addedAt: "2026-11-30T09:00:00.000Z", paired: true, machine, account: "alex@example.com", provider: machine ? "private-network-tailscale" : null, relation: "own", computer: false });

const setup = (machines: Record<string, boolean>, answers: Set<string>) => {
  const peers = [peerOn("blocked", "mBlocked"), peerOn("off", "mOff"), peerOn("gone", "mGone"), peerOn("fine", "mFine"), peerOn("lan", null)];
  const directory = {
    list: async () => peers,
    findByName: async (name: string) => peers.find((candidate) => candidate.name === name) ?? null,
    findByNodeId: async (nodeId: string) => peers.find((candidate) => candidate.nodeId === nodeId) ?? null,
  };
  // The scripted program's machine list: online, offline, or not listed.
  const machineOnline = vi.fn(async (machine: string) => machines[machine]);
  const reachability = new PrivateNetworkReachability(machineOnline);
  const fetch = vi.fn(async (url: string) => {
    const peer = peers.find((candidate) => url.startsWith(candidate.address));
    if (peer && answers.has(peer.name)) return new Response(JSON.stringify({ nodeId: peer.nodeId, accepted: true, entries: [] }), { status: 200 });
    // A relay dial that never completes: the request runs into its bound.
    throw Object.assign(new Error("The operation was aborted due to timeout"), { name: "TimeoutError" });
  });
    // The node's relay (the scripted program's `relay`): the private-network peers are reached through it.
  const connector = new PeerConnector({ networkRelay: async () => ({ port: 1, credential: "made-up-relay-credential" }),
    networkProvider: { providerId: async () => "private-network-tailscale", providerName: async () => "Tailscale", kindOf: async () => "overlay" as const } })
  const client = new PeerClient({ peers: directory, signer: testSigner(), connector, ownNodeId: async () => SELF, timeoutMs: 50,
    fetch: fetch as never, reachability });
  return { peers, reachability, machineOnline, discovery: new PeerNodeDiscovery({ peers: directory, client }) };
};

describe("PrivateNetworkReachability with the peer client (REQ-017)", () => {
  it("online but not answering → possiblyBlocked; offline → offline; not listed → timeout; answering → normal", async () => {
    const f = setup({ mBlocked: true, mOff: false, mFine: true }, new Set(["fine"]));
    const reasonOf = async (name: string) => {
      const peer = f.peers.find((candidate) => candidate.name === name)!;
      const answer = await f.discovery.checkAvailabilityOf(peer.nodeId);
      return "accepted" in answer && answer.accepted ? "answers" : (answer as { reason?: string; message: string });
    };
    const blocked = await reasonOf("blocked");
    expect(blocked).toMatchObject({ reason: "possiblyBlocked" });
    expect((blocked as { message: string }).message).toContain("online on the private network but does not answer AutoByteus");
    await expect(reasonOf("off")).resolves.toMatchObject({ reason: "offline" });
    await expect(reasonOf("gone")).resolves.toMatchObject({ reason: "timeout" });
    await expect(reasonOf("fine")).resolves.toBe("answers");
    expect(f.reachability.possiblyBlocked(f.peers)).toEqual([{ nodeId: f.peers[0]!.nodeId, name: "blocked" }]);
  });

  it("a peer not on the private network is never asked about; a blocked peer that answers again leaves the list", async () => {
    const answers = new Set<string>();
    const f = setup({ mBlocked: true }, answers);
    await expect(f.discovery.checkAvailabilityOf(f.peers[4]!.nodeId)).resolves.toMatchObject({ reason: "timeout" });
    expect(f.machineOnline).not.toHaveBeenCalled();
    await f.discovery.checkAvailabilityOf(f.peers[0]!.nodeId);
    expect(f.reachability.possiblyBlocked(f.peers)).toHaveLength(1);
    answers.add("blocked");
    await expect(f.discovery.checkAvailabilityOf(f.peers[0]!.nodeId)).resolves.toMatchObject({ accepted: true });
    expect(f.reachability.possiblyBlocked(f.peers)).toEqual([]);
  });

  it("CR-T5-003: the list is read against the current peers: renamed → the new name; unpaired, removed or off the network → gone", async () => {
    const f = setup({ mBlocked: true }, new Set());
    await f.discovery.checkAvailabilityOf(f.peers[0]!.nodeId);
    const blocked = f.peers[0]!;
    expect(f.reachability.possiblyBlocked([{ ...blocked, name: "studio" }])).toEqual([{ nodeId: blocked.nodeId, name: "studio" }]);
    expect(f.reachability.possiblyBlocked([{ ...blocked, paired: false }])).toEqual([]);
    await f.discovery.checkAvailabilityOf(blocked.nodeId);
    expect(f.reachability.possiblyBlocked([])).toEqual([]);
    await f.discovery.checkAvailabilityOf(blocked.nodeId);
    expect(f.reachability.possiblyBlocked([{ ...blocked, machine: null }])).toEqual([]);
    // Dropped for good: the peer back as it was is not listed until it looks blocked again.
    expect(f.reachability.possiblyBlocked(f.peers)).toEqual([]);
  });

  it("without a private network the transport's reason stays", async () => {
    const reachability = new PrivateNetworkReachability(null);
    await expect(reachability.classify({ nodeId: "srv_x", name: "x", machine: "m" }, "timeout")).resolves.toBe("timeout");
  });

  it("CR-661-01: explain gives the reason with the words an agent reads; the transport's own detail stands otherwise", async () => {
    const reachability = new PrivateNetworkReachability(async (machine) => ({ mOn: true, mOff: false } as Record<string, boolean>)[machine]);
    await expect(reachability.explain({ nodeId: "srv_a", name: "a", machine: "mOn" }, "timeout")).resolves.toEqual({ reason: "possiblyBlocked", detail: POSSIBLY_BLOCKED_TEXT });
    await expect(reachability.explain({ nodeId: "srv_b", name: "b", machine: "mOff" }, "timeout")).resolves.toEqual({ reason: "offline", detail: OFFLINE_TEXT });
    await expect(reachability.explain({ nodeId: "srv_c", name: "c", machine: "mGone" }, "refused")).resolves.toEqual({ reason: "refused", detail: null });
    await expect(reachability.explain({ nodeId: "srv_d", name: "d", machine: null }, "timeout")).resolves.toEqual({ reason: "timeout", detail: null });
    expect(POSSIBLY_BLOCKED_TEXT).toBe("it is online on the private network but does not answer AutoByteus; the tailnet's access rules may block it");
    expect(OFFLINE_TEXT).toBe("it is offline on the private network");
  });
});

