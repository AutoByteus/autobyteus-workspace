import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NodeKeyPeerVerifier } from "../../../../src/remote-collaboration/channel/node-key-peer-verifier.js";
import type { PeerPairingAnswer, PeerPairingClient } from "../../../../src/remote-collaboration/channel/peer-pairing-client.js";
import type { NetworkMachine, PeerRoute } from "../../../../src/remote-collaboration/channel/peer-connector.js";
import {
  RemoteCollaborationSettingsError,
  type RemoteCollaborationSettingsErrorCode,
  type RemoteCollaborationSettingsErrorDetails,
} from "../../../../src/remote-collaboration/domain/remote-collaboration-settings-error.js";
import { PeerPairing, PENDING_PAIR_REQUESTS_MAX, type PairingResponse } from "../../../../src/remote-collaboration/pairing/peer-pairing.js";
import { PeerDirectory } from "../../../../src/remote-collaboration/settings/peer-directory.js";
import { PeerStore } from "../../../../src/remote-collaboration/settings/peer-store.js";
import { testNodeKey, testSigner, type TestNodeKey } from "../../../helpers/peer-node-keys.js";

/**
 * autobyteus-661 contract §2, §3 (DS-4, DS-5): pairing between real `PeerPairing`s, each with its own peers file and node
 * key. The pairing messages travel in-process to the node at the address (only the HTTP hop is left out); the signed ones
 * (`pair-confirm`, `unpaired`) are signed with the sender's key and admitted only by the receiver's real verifier.
 */

const roots: string[] = [];
afterEach(async () => { await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true }))); });

/** A node's machine on the private network (DS-3): its ID, the account that added it, and its private address. */
type TestMachine = Readonly<{ id: string; account: string | null; privateAddress: string }>;
type TestNode = Readonly<{
  label: string; nodeId: string; address: string; key: TestNodeKey; peers: PeerDirectory; pairing: PeerPairing; verifier: NodeKeyPeerVerifier; file: string;
  machine: TestMachine | null; probes: Array<{ address: string; machine: string | null }>;
}>;
const network = new Map<string, TestNode>();
afterEach(() => network.clear());

/** The provider whose network the test's private network is. */
const TS = "private-network-tailscale";
const nodeIdOf = (label: string) => `srv_${label}_${"0".repeat(36 - label.length)}`;

/**
 * The in-process transport: the message goes to the node at the route's address, as its routes would hand it over. A
 * route with a machine goes over the private network: it arrives with the sender's machine as its proven caller.
 */
const transport = (sender: () => TestNode): Pick<PeerPairingClient, "send" | "sendSigned"> => {
  const callerOf = (route: PeerRoute) => (route.machine && sender().machine ? { provider: TS, machine: sender().machine!.id, account: sender().machine!.account } : null);
  const deliver = async (route: PeerRoute, handle: (node: TestNode) => Promise<PairingResponse> | PairingResponse): Promise<PeerPairingAnswer> => {
    const node = network.get(route.address);
    if (!node) throw new RemoteCollaborationSettingsError("PEER_UNREACHABLE", `${route.address} could not be reached.`, { reason: "refused", address: route.address });
    const response = await handle(node);
    return { status: response.status, body: response.answer };
  };
  return {
    send: (route, routePath, body) => deliver(route, (node) => {
      if (routePath === "/rest/remote/pair") return node.pairing.receivePair(body, callerOf(route));
      if (routePath === "/rest/remote/pair-accepted") return node.pairing.receivePairAccepted(body, callerOf(route));
      if (routePath === "/rest/remote/pair-rejected") return node.pairing.receivePairRejected(body);
      throw new Error(`unsigned ${routePath}`);
    }),
    sendSigned: (route, routePath, body, nodes) => deliver(route, async (node) => {
      const headers = await testSigner(sender().key).headers({ method: "POST", pathWithQuery: routePath, ...nodes, body: JSON.stringify(body) });
      const verified = await node.verifier.verify({ method: "POST", pathWithQuery: routePath, headers, privateNetworkCaller: callerOf(route) });
      if (!verified.ok) return { status: 401, answer: { code: verified.refusal.code } };
      if (routePath === "/rest/remote/pair-confirm") return node.pairing.receivePairConfirm(body, verified.identity);
      if (routePath === "/rest/remote/unpaired") return node.pairing.receiveUnpaired(verified.identity);
      throw new Error(`signed ${routePath}`);
    }),
  };
};

/** autobyteus-736: the routed provider, and the VPN range its stand-in accepts in these tests. */
const OWN_VPN = "private-network-own-vpn";
const inTestVpn = (address: string): boolean => new URL(address).hostname.startsWith("10.77.0.");

const makeNode = async (label: string, options: { now?: () => number; addresses?: string[]; machine?: TestMachine; vpnAddress?: string;
  /** Replaces the identity probe: what each address this node asks answers. */
  probe?: (at: string) => Promise<string>;
  /** Replaces this node's own addresses, told the address a pair is asked at. */
  ownAddresses?: (toward?: string) => string[] } = {}): Promise<TestNode> => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), `pairing-${label}-`)); roots.push(dir);
  const nodeId = nodeIdOf(label);
  const address = `http://${label}:29700`;
  const key = testNodeKey();
  const peers = new PeerDirectory({ store: new PeerStore({ getAppDataDir: () => dir }), probe: { fetchNodeId: async () => nodeId },
    ownNodeId: async () => nodeId, runsInContainer: () => false });
  let self: TestNode | null = null;
  const probes: TestNode["probes"] = [];
  const machines = () => [...new Set(network.values())].flatMap((node) => (node.machine ? [node.machine] : []));
  const pairing = new PeerPairing({ peers, client: transport(() => self!), nodeKey: key, ownNodeId: async () => nodeId, ownName: async () => label,
    // A private address answers only through the relay (with the machine there); a plain one only directly.
    probe: { fetchNodeId: async (at: string, _timeoutMs?: number, on: NetworkMachine | null = null) => {
      const machine = on?.machine ?? null;
      if (on && on.provider !== TS) throw new Error("not this network");
      probes.push({ address: at, machine });
      if (options.probe) return options.probe(at);
      const there = network.get(at);
      if (!there || (there.machine?.privateAddress === at) !== (machine !== null) || (machine !== null && there.machine!.id !== machine)) throw new Error("refused");
      return there.nodeId;
    } },
    ownAddresses: options.ownAddresses ?? (() => options.addresses ?? (options.vpnAddress ? [options.vpnAddress, address] : [address])), ...(options.now ? { now: options.now } : {}),
    privateNetwork: {
      providerId: async () => TS,
      ownAddress: async () => options.machine?.privateAddress ?? null,
      machineAccount: async (id) => { const found = machines().find((machine) => machine.id === id); return found ? found.account : undefined; },
      machineAddress: async (id) => machines().find((machine) => machine.id === id)?.privateAddress,
      // Your VPN in use on this node: an address inside its range is reached over it.
      routedProviderFor: async (at) => (options.vpnAddress && inTestVpn(at) ? OWN_VPN : null),
    } });
  const verifier = new NodeKeyPeerVerifier({ ownNodeId: async () => nodeId, peerKey: (id) => peers.peerKey(id) });
  const node: TestNode = { label, nodeId, address, key, peers, pairing, verifier, file: path.join(dir, "remote-collaboration", "peers.json"),
    machine: options.machine ?? null, probes };
  self = node;
  network.set(address, node);
  if (options.machine) network.set(options.machine.privateAddress, node);
  if (options.vpnAddress) network.set(options.vpnAddress, node);
  return node;
};

/**
 * Whether `from` can make a signed request that `to` admits (the pair works for collaboration, contract §5); with
 * `overNetwork`, the request arrives over the private network from `from`'s machine.
 */
const signedRequestWorks = async (from: TestNode, to: TestNode, overNetwork = false): Promise<boolean> => {
  const headers = await testSigner(from.key).headers({ method: "POST", pathWithQuery: "/rest/remote/availability", fromNodeId: from.nodeId, toNodeId: to.nodeId, body: "{}" });
  const privateNetworkCaller = overNetwork && from.machine ? { provider: TS, machine: from.machine.id, account: from.machine.account } : null;
  return (await to.verifier.verify({ method: "POST", pathWithQuery: "/rest/remote/availability", headers, privateNetworkCaller })).ok;
};

describe("PeerPairing: your own nodes, one click (contract §3 case 1)", () => {
  it("NAS-48 AC-004 a grant from B pairs A and B at once: both store the other's key, relation own; signed requests work both ways", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta");
    const { grant, expiresAt, addresses } = b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId });
    expect(addresses).toEqual([b.address]);
    expect(Date.parse(expiresAt)).toBeGreaterThan(Date.now());
    await expect(a.pairing.pair({ address: b.address, grant, nodeId: b.nodeId })).resolves.toMatchObject({
      state: "paired", peer: { nodeId: b.nodeId, name: "beta", address: b.address, relation: "own", paired: true, machine: null, account: null } });
    await expect(b.peers.findByNodeId(a.nodeId)).resolves.toMatchObject({ name: "alpha", address: a.address, relation: "own", paired: true });
    expect(JSON.parse(await fs.readFile(b.file, "utf8")).peers[0].publicKey).toBe(a.key.publicKeyText);
    expect(await signedRequestWorks(a, b)).toBe(true);
    expect(await signedRequestWorks(b, a)).toBe(true);
  });

  it("autobyteus-944 AC-005 a pair without a machine offers this node's addresses toward the address it asks at, so B keeps the one on that network", async () => {
    const asked: Array<string | undefined> = [];
    const onEachNetwork = ["http://alpha-private:29700", "http://alpha:29700"];
    const a = await makeNode("alpha", { ownAddresses: (toward) => {
      asked.push(toward);
      return toward === "http://beta:29700" ? [...onEachNetwork].reverse() : onEachNetwork;
    } });
    const b = await makeNode("beta");
    network.set("http://alpha-private:29700", a);
    const { grant } = b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId });
    await a.pairing.pair({ address: b.address, grant, nodeId: b.nodeId });
    expect(asked).toEqual([b.address]);
    await expect(b.peers.findByNodeId(a.nodeId)).resolves.toMatchObject({ address: "http://alpha:29700" });
  });

  it("NAS-48 a grant works once; a used, expired, unknown or other-machine grant is refused and nothing is stored", async () => {
    let now = Date.parse("2026-11-27T10:00:00.000Z");
    const a = await makeNode("alpha"); const b = await makeNode("beta", { now: () => now });
    const c = await makeNode("gamma", { machine: { id: "machine-gamma", account: "ryan@example.com", privateAddress: "http://100.88.10.12:8000" } });
    const { grant } = b.pairing.createGrant({ relation: "own", forNodeId: c.nodeId });
    // CR-001: a grant is for one node: another node presenting it is refused, and the grant stays for its node.
    await expect(a.pairing.pair({ address: b.address, grant })).rejects.toMatchObject({ code: "PEER_PAIRING_REFUSED", message: expect.stringContaining("not valid") });
    await c.pairing.pair({ address: b.address, grant });
    await expect(c.pairing.unpair(b.nodeId)).resolves.toBeUndefined();
    await expect(c.pairing.pair({ address: b.address, grant })).rejects.toMatchObject({ code: "PEER_PAIRING_REFUSED", message: expect.stringContaining("not valid") });
    const expiring = b.pairing.createGrant({ relation: "own", forNodeId: c.nodeId });
    now += 10 * 60 * 1000 + 1;
    await expect(c.pairing.pair({ address: b.address, grant: expiring.grant })).rejects.toMatchObject({ code: "PEER_PAIRING_REFUSED" });
    await expect(c.pairing.pair({ address: b.address, grant: "made-up" })).rejects.toMatchObject({ code: "PEER_PAIRING_REFUSED" });
    // A grant for a machine on the private network is not used from a plain address (no caller); over the private
    // network, B reaches the asking machine back at its private address through its own relay.
    const forMachine = b.pairing.createGrant({ relation: "own", forNodeId: c.nodeId, forMachine: "machine-gamma" });
    const overNetwork = { nodeId: c.nodeId, name: "gamma", publicKey: c.key.publicKeyText, addresses: [c.machine!.privateAddress], grant: forMachine.grant };
    await expect(b.pairing.receivePair(overNetwork, null)).resolves.toMatchObject({ status: 403, answer: { code: "PAIRING_GRANT_INVALID" } });
    await expect(b.pairing.receivePair(overNetwork, { provider: TS, machine: "machine-gamma", account: "ryan@example.com" })).resolves.toMatchObject({ status: 200 });
    expect((await b.peers.findByNodeId(c.nodeId))).toMatchObject({ machine: "machine-gamma", account: "ryan@example.com", provider: TS });
    expect((await b.peers.list()).map((peer) => peer.nodeId)).toEqual([c.nodeId]);
    expect(await a.peers.list()).toEqual([]);
  });

  it("NAS-46 a host pairs its computer's node: that node names it `host`, the host saves it marked `computer`", async () => {
    const host = await makeNode("host"); const computerNode = await makeNode("cmp");
    const { grant } = computerNode.pairing.createGrant({ relation: "own", forNodeId: host.nodeId, nameForAsker: "host" });
    await expect(host.pairing.pair({ address: computerNode.address, grant, name: "cmp_0a1b2c3d4e", computer: true }))
      .resolves.toMatchObject({ state: "paired", peer: { name: "cmp_0a1b2c3d4e", computer: true, relation: "own" } });
    await expect(computerNode.peers.findByNodeId(host.nodeId)).resolves.toMatchObject({ name: "host", computer: false });
    expect(JSON.parse(await fs.readFile(host.file, "utf8")).peers[0]).toMatchObject({ computer: true });
  });

  it("refuses another node answering at the address, and pairing with this node itself", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta");
    // Another node answers at the address: with the node ID expected, nothing answers as it there, so nothing is sent.
    await expect(a.pairing.pair({ address: b.address, grant: b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId }).grant, nodeId: nodeIdOf("other") }))
      .rejects.toMatchObject({ code: "PEER_UNREACHABLE" });
    await expect(a.pairing.receivePair({ nodeId: a.nodeId, name: "alpha", publicKey: a.key.publicKeyText, addresses: [a.address], requestId: "r".repeat(22) }, null))
      .resolves.toMatchObject({ status: 409, answer: { code: "PEER_IS_THIS_NODE" } });
    for (const bad of [{}, { nodeId: b.nodeId, name: "beta", publicKey: "not-a-key", addresses: [b.address], requestId: "r".repeat(22) },
      { nodeId: b.nodeId, name: "beta", publicKey: b.key.publicKeyText, addresses: ["ftp://x"], requestId: "r".repeat(22) },
      { nodeId: b.nodeId, name: "beta", publicKey: b.key.publicKeyText, address: b.address, requestId: "r".repeat(22) },
      { nodeId: b.nodeId, name: "beta", publicKey: b.key.publicKeyText, addresses: [b.address] }]) {
      await expect(a.pairing.receivePair(bad, null)).resolves.toMatchObject({ status: 400 });
    }
    expect(await a.peers.list()).toEqual([]);
  });

  it("contract §2: B keeps the first offered address that answers as A, skipping one that does not answer or answers as another node", async () => {
    const other = await makeNode("other");
    const nowhere = "http://nowhere:1";
    const a = await makeNode("alpha", { addresses: [nowhere, other.address, "http://alpha:29700"] });
    const b = await makeNode("beta");
    await a.pairing.pair({ address: b.address, grant: b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId }).grant });
    await expect(b.peers.findByNodeId(a.nodeId)).resolves.toMatchObject({ address: a.address });
    // The same on a request without a grant: the pending request shows the answering address.
    const c = await makeNode("gamma", { addresses: [nowhere, "http://gamma:29700"] });
    await c.pairing.pair({ address: b.address });
    expect(b.pairing.pendingRequests()).toEqual([expect.objectContaining({ nodeId: c.nodeId, address: c.address })]);
  });

  it("contract §2: when A answers at none of its addresses, B refuses and stores nothing; the grant stays unused", async () => {
    const other = await makeNode("other");
    const a = await makeNode("alpha", { addresses: ["http://nowhere:1", other.address] });
    const b = await makeNode("beta");
    const { grant } = b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId });
    // The asking node keeps the other node's code and why each of its addresses did not answer there (autobyteus-27).
    await expect(a.pairing.pair({ address: b.address, grant })).rejects.toMatchObject({ code: "PEER_PAIRING_REFUSED",
      message: "This node reaches the asking node at none of the addresses it gave: "
        + `http://nowhere:1 could not be reached: refused.; A different node answered at ${other.address}.`,
      details: { address: b.address, refusedCode: "PAIR_ADDRESS_UNREACHABLE", addresses: [
        { address: "http://nowhere:1", code: "PEER_UNREACHABLE", message: "http://nowhere:1 could not be reached: refused." },
        { address: other.address, code: "PEER_IDENTITY_MISMATCH", message: `A different node answered at ${other.address}.` },
      ] } });
    // Without a grant the other node says only that it did not reach the asker (CR27-003).
    const asked = await a.pairing.pair({ address: b.address }).catch((error: unknown) => error);
    expect(asked).toMatchObject({ code: "PEER_PAIRING_REFUSED", message: "This node reaches the asking node at none of the addresses it gave." });
    expect((asked as RemoteCollaborationSettingsError).details).toStrictEqual({ address: b.address, refusedCode: "PAIR_ADDRESS_UNREACHABLE" });
    expect([...await a.peers.list(), ...await b.peers.list(), ...b.pairing.pendingRequests(), ...a.pairing.outstandingRequests()]).toEqual([]);
    // The grant was not spent by the refused request: offered an address that answers as A, it still pairs.
    await expect(b.pairing.receivePair({ nodeId: a.nodeId, name: "alpha", publicKey: a.key.publicKeyText, addresses: ["http://alpha:29700"], grant }, null))
      .resolves.toMatchObject({ status: 200 });
  });

  it("CR-002 one click: A pairs at the first of the window's address and B's own addresses that answers as B", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta");
    const granted = b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId });
    // The window reaches B at an address A cannot use (another computer's loopback): A finds B in B's own list.
    await expect(a.pairing.pair({ address: "http://127.0.0.1:1", addresses: ["http://nowhere:2", ...granted.addresses], grant: granted.grant, nodeId: b.nodeId }))
      .resolves.toMatchObject({ state: "paired", peer: { nodeId: b.nodeId, address: b.address } });
    const c = await makeNode("gamma");
    await expect(c.pairing.pair({ address: "http://127.0.0.1:1", addresses: ["http://nowhere:2"], grant: b.pairing.createGrant({ relation: "own", forNodeId: c.nodeId }).grant, nodeId: b.nodeId }))
      .rejects.toMatchObject({ code: "PEER_UNREACHABLE", details: { address: "http://127.0.0.1:1" } });
  });

  it("NAS-53 CR-001 a node held with a key is not taken over: another key is refused with or without a grant, no pending request; the same key pairs again", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta");
    await a.pairing.pair({ address: b.address, grant: b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId }).grant });
    const impostor = testNodeKey();
    const claim = { nodeId: a.nodeId, name: "alpha", publicKey: impostor.publicKeyText, addresses: [a.address] };
    await expect(b.pairing.receivePair({ ...claim, requestId: "r".repeat(22) }, null)).resolves.toEqual({ status: 409,
      answer: { code: "PEER_KEY_CONFLICT", message: "This node is already paired with that node under another key: Unpair it first." } });
    expect(b.pairing.pendingRequests()).toEqual([]);
    const grant = b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId }).grant;
    await expect(b.pairing.receivePair({ ...claim, grant }, null)).resolves.toMatchObject({ status: 409, answer: { code: "PEER_KEY_CONFLICT" } });
    expect(await signedRequestWorks(a, b)).toBe(true);
    // The same key pairs again (for example after Leave, on a new machine): the record is kept, renewed.
    await expect(a.pairing.pair({ address: b.address, grant })).resolves.toMatchObject({ state: "paired" });
    await expect(b.peers.findByNodeId(a.nodeId)).resolves.toMatchObject({ paired: true, name: "alpha" });
    // Unpair first, then a pair with another key is a new pair.
    await a.pairing.unpair(b.nodeId);
    await expect(b.pairing.receivePair({ ...claim, requestId: "s".repeat(22) }, null)).resolves.toMatchObject({ status: 202 });
  });

  it("NAS-23 Pair again: a pair made before node keys is replaced in place, its name kept", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta");
    await fs.mkdir(path.dirname(a.file), { recursive: true });
    await fs.writeFile(a.file, JSON.stringify({ peers: [{ nodeId: b.nodeId, name: "nas", address: "http://old:8001", addedAt: "2026-10-01T09:00:00.000Z" }] }));
    expect(await signedRequestWorks(b, a)).toBe(false);
    await a.pairing.pair({ address: b.address, grant: b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId }).grant });
    await expect(a.peers.list()).resolves.toEqual([expect.objectContaining({ nodeId: b.nodeId, name: "nas", address: b.address, paired: true })]);
    expect(await signedRequestWorks(b, a)).toBe(true);
  });

  it("autobyteus-950 AC-015 unpairing a pair made before node keys removes this node's record and sends nothing", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta");
    await fs.mkdir(path.dirname(a.file), { recursive: true });
    await fs.writeFile(a.file, JSON.stringify({ peers: [{ nodeId: b.nodeId, name: "nas", address: b.address, addedAt: "2026-10-01T09:00:00.000Z" }] }));
    const reached = vi.spyOn(network, "get");
    await expect(a.pairing.unpair(b.nodeId)).resolves.toBeUndefined();
    expect(reached).not.toHaveBeenCalled();
    reached.mockRestore();
    await expect(a.peers.list()).resolves.toEqual([]);
  });
});

describe("PeerPairing: a node this app does not control (contract §3 case 2)", () => {
  it("NAS-49 AC-005 AC-007 Pair waits for the other owner; Accept stores both sides as teammates after A confirms", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta");
    const asked = await a.pairing.pair({ address: b.address, name: "bob-laptop" });
    expect(asked).toMatchObject({ state: "waiting", requestId: expect.stringMatching(/^[A-Za-z0-9_-]{22}$/) });
    expect(a.pairing.outstandingRequests()).toEqual([expect.objectContaining({ address: b.address, state: "waiting" })]);
    expect(await b.peers.list()).toEqual([]);
    const [pending] = b.pairing.pendingRequests();
    expect(pending).toMatchObject({ nodeId: a.nodeId, name: "alpha", address: a.address, machine: null, account: null });
    expect(JSON.stringify(b.pairing.pendingRequests())).not.toContain(a.key.publicKeyText);
    await expect(b.pairing.accept(pending!.id)).resolves.toMatchObject({ nodeId: a.nodeId, relation: "teammate", paired: true });
    await expect(a.peers.findByNodeId(b.nodeId)).resolves.toMatchObject({ name: "bob-laptop", address: b.address, relation: "teammate", paired: true });
    expect(a.pairing.outstandingRequests()).toEqual([]);
    expect(b.pairing.pendingRequests()).toEqual([]);
    expect(await signedRequestWorks(a, b)).toBe(true);
    expect(await signedRequestWorks(b, a)).toBe(true);
  });

  it("AC-005 Reject: A shows declined and nothing is stored; Cancel: a later Accept is refused and B keeps nothing", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta");
    await a.pairing.pair({ address: b.address });
    await b.pairing.reject(b.pairing.pendingRequests()[0]!.id);
    expect(a.pairing.outstandingRequests()).toEqual([expect.objectContaining({ state: "declined" })]);
    expect([...await a.peers.list(), ...await b.peers.list()]).toEqual([]);

    const again = await a.pairing.pair({ address: b.address });
    expect(again.state === "waiting" && a.pairing.cancel(again.requestId)).toBe(true);
    await expect(b.pairing.accept(b.pairing.pendingRequests()[0]!.id)).rejects.toMatchObject({ code: "PEER_PAIRING_REFUSED" });
    expect([...await a.peers.list(), ...await b.peers.list()]).toEqual([]);
    await expect(b.pairing.accept("no-such-request")).rejects.toMatchObject({ code: "PAIR_REQUEST_NOT_FOUND" });
  });

  it("NAS-50 an acceptance or rejection this node did not ask for is refused, and nothing is stored", async () => {
    const a = await makeNode("alpha"); const c = await makeNode("gamma");
    const identity = { nodeId: c.nodeId, name: "gamma", publicKey: c.key.publicKeyText };
    await expect(a.pairing.receivePairAccepted({ ...identity, requestId: "r".repeat(22) }, null)).resolves.toMatchObject({ status: 403, answer: { code: "PAIR_REQUEST_NOT_FOUND" } });
    await expect(a.pairing.receivePairRejected({ requestId: "r".repeat(22) })).toMatchObject({ status: 403 });
    expect(await a.peers.list()).toEqual([]);
  });

  it("NAS-51 a forged acceptance naming A's request is not confirmed by the node A asked: nothing stored, the real Accept still works", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta"); const mallory = await makeNode("mallory");
    const asked = await a.pairing.pair({ address: b.address });
    const requestId = asked.state === "waiting" ? asked.requestId : "";
    // Mallory learned the request ID and answers as itself: A confirms, signed to Mallory, at the address it asked (B).
    await expect(a.pairing.receivePairAccepted({ nodeId: mallory.nodeId, name: "beta", publicKey: mallory.key.publicKeyText, requestId }, null))
      .resolves.toMatchObject({ status: 403, answer: { code: "PAIR_NOT_CONFIRMED" } });
    expect(await a.peers.list()).toEqual([]);
    await b.pairing.accept(b.pairing.pendingRequests()[0]!.id);
    await expect(a.peers.findByNodeId(b.nodeId)).resolves.toMatchObject({ paired: true });
  });

  it("keeps at most 20 pending requests, one per asking node: a repeat replaces it and the oldest is dropped", async () => {
    const b = await makeNode("beta");
    const ask = async (label: string, name = label) => {
      const key = testNodeKey();
      // The asking node answers as itself at the address it gives.
      network.set(`http://${label}:1`, { nodeId: nodeIdOf(label) } as TestNode);
      return b.pairing.receivePair({ nodeId: nodeIdOf(label), name, publicKey: key.publicKeyText, addresses: [`http://${label}:1`], requestId: `${label}`.padEnd(22, "x") }, null);
    };
    await expect(ask("n0")).resolves.toMatchObject({ status: 202, answer: { pending: true } });
    await ask("n0", "renamed");
    expect(b.pairing.pendingRequests()).toEqual([expect.objectContaining({ nodeId: nodeIdOf("n0"), name: "renamed" })]);
    for (let index = 1; index <= PENDING_PAIR_REQUESTS_MAX; index += 1) await ask(`n${index}`);
    const pending = b.pairing.pendingRequests();
    expect(pending).toHaveLength(PENDING_PAIR_REQUESTS_MAX);
    expect(pending.map((request) => request.nodeId)).not.toContain(nodeIdOf("n0"));
    expect(pending.at(-1)!.nodeId).toBe(nodeIdOf(`n${PENDING_PAIR_REQUESTS_MAX}`));
  });
});

describe("PeerPairing: Unpair (contract §2)", () => {
  it("NAS-52 AC-008 Unpair tells the other node with a signed message; both records are gone and requests are refused", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta");
    await a.pairing.pair({ address: b.address, grant: b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId }).grant });
    await a.pairing.unpair(b.nodeId);
    expect(await a.peers.list()).toEqual([]);
    expect(await b.peers.list()).toEqual([]);
    expect(await signedRequestWorks(a, b)).toBe(false);
    await expect(a.pairing.unpair(b.nodeId)).rejects.toMatchObject({ code: "PEER_NOT_FOUND" });
  });

  it("an unreachable peer is still unpaired here; its own record stays until its next request is refused", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta");
    await a.pairing.pair({ address: b.address, grant: b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId }).grant });
    network.delete(b.address);
    await a.pairing.unpair(b.nodeId);
    expect(await a.peers.list()).toEqual([]);
    expect(await b.peers.list()).toHaveLength(1);
    expect(await signedRequestWorks(b, a)).toBe(false);
  });

  it("an unsigned unpaired or pair-confirm is not taken (the routes are PEER; the handlers need the peer identity)", async () => {
    const b = await makeNode("beta");
    await expect(b.pairing.receiveUnpaired(null)).resolves.toMatchObject({ status: 403 });
    await expect(b.pairing.receivePairConfirm({ nodeId: nodeIdOf("alpha") }, { kind: "peer", nodeId: nodeIdOf("other") })).resolves.toMatchObject({ status: 403 });
  });
});

describe("PeerPairing: a node found on the private network (design DS-3, contract §4)", () => {
  const onNetwork = (label: string, account: string | null, ip: string) => ({ id: `machine-${label}`, account, privateAddress: `http://${ip}:8000` });

  it("one click for an own node: A asks B through its relay and offers only its private address; B reaches A back through its relay; both records keep the other's machine and account", async () => {
    const a = await makeNode("alpha", { machine: onNetwork("alpha", "ryan@example.com", "100.88.10.10") });
    const b = await makeNode("beta", { machine: onNetwork("beta", "ryan@example.com", "100.88.80.80") });
    const { grant } = b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId, forMachine: "machine-alpha" });
    await expect(a.pairing.pair({ address: "http://100.88.80.80:8000", nodeId: b.nodeId, machine: "machine-beta", grant })).resolves.toMatchObject({
      state: "paired", peer: { nodeId: b.nodeId, address: "http://100.88.80.80:8000", machine: "machine-beta", account: "ryan@example.com", provider: TS, relation: "own" } });
    expect(a.probes).toEqual([{ address: "http://100.88.80.80:8000", machine: "machine-beta" }]);
    // B was offered only A's private address, and asked it through its own relay, at A's machine.
    expect(b.probes).toEqual([{ address: "http://100.88.10.10:8000", machine: "machine-alpha" }]);
    await expect(b.peers.findByNodeId(a.nodeId)).resolves.toMatchObject({ address: "http://100.88.10.10:8000", machine: "machine-alpha", account: "ryan@example.com", provider: TS });
    // Requests are taken only over the private network, from the paired machine (NAS-47).
    expect(await signedRequestWorks(a, b, true)).toBe(true);
    expect(await signedRequestWorks(b, a, true)).toBe(true);
    expect(await signedRequestWorks(a, b, false)).toBe(false);
  });

  it("PC-F2 one click with a machine, where the window and the grant name only plain addresses: A asks first at B's private address from its own machine list, through its relay; both records keep the machine", async () => {
    const a = await makeNode("alpha", { machine: onNetwork("alpha", "ryan@example.com", "100.88.10.10") });
    const b = await makeNode("beta", { machine: onNetwork("beta", "ryan@example.com", "100.88.80.80") });
    const { grant, addresses } = b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId, forMachine: "machine-alpha" });
    expect(addresses).toEqual([b.address]);
    await expect(a.pairing.pair({ address: b.address, addresses, nodeId: b.nodeId, machine: "machine-beta", grant })).resolves.toMatchObject({
      state: "paired", peer: { nodeId: b.nodeId, address: "http://100.88.80.80:8000", machine: "machine-beta", account: "ryan@example.com" } });
    expect(a.probes[0]).toEqual({ address: "http://100.88.80.80:8000", machine: "machine-beta" });
    await expect(b.peers.findByNodeId(a.nodeId)).resolves.toMatchObject({ address: "http://100.88.10.10:8000", machine: "machine-alpha", account: "ryan@example.com", provider: TS });
    expect(await signedRequestWorks(a, b, true)).toBe(true);
    expect(await signedRequestWorks(b, a, true)).toBe(true);
  });

  it("someone else's node: Pair, then their Accept, both over the private network; the records say who added the machine", async () => {
    const a = await makeNode("alpha", { machine: onNetwork("alpha", "ryan@example.com", "100.88.10.10") });
    const bob = await makeNode("bob", { machine: onNetwork("bob", "bob@example.com", "100.88.80.81") });
    await expect(a.pairing.pair({ address: "http://100.88.80.81:8000", nodeId: bob.nodeId, machine: "machine-bob" })).resolves.toMatchObject({ state: "waiting" });
    const [pending] = bob.pairing.pendingRequests();
    expect(pending).toMatchObject({ nodeId: a.nodeId, address: "http://100.88.10.10:8000", machine: "machine-alpha", account: "ryan@example.com" });
    await expect(bob.pairing.accept(pending!.id)).resolves.toMatchObject({ machine: "machine-alpha", account: "ryan@example.com", provider: TS, relation: "teammate" });
    await expect(a.peers.findByNodeId(bob.nodeId)).resolves.toMatchObject({ address: "http://100.88.80.81:8000",
      machine: "machine-bob", account: "bob@example.com", relation: "teammate", paired: true });
    expect(await signedRequestWorks(a, bob, true)).toBe(true);
    expect(await signedRequestWorks(bob, a, true)).toBe(true);
  });

  it("refuses pairing over the private network while this node has not joined it, or with a machine the network does not list; nothing is sent", async () => {
    const a = await makeNode("alpha");
    const b = await makeNode("beta", { machine: onNetwork("beta", "ryan@example.com", "100.88.80.80") });
    await expect(a.pairing.pair({ address: "http://100.88.80.80:8000", nodeId: b.nodeId, machine: "machine-beta" })).rejects.toMatchObject({ code: "PRIVATE_NETWORK_NOT_JOINED" });
    const joined = await makeNode("gamma", { machine: onNetwork("gamma", "ryan@example.com", "100.88.10.11") });
    await expect(joined.pairing.pair({ address: "http://100.88.80.80:8000", nodeId: b.nodeId, machine: "machine-gone" })).rejects.toMatchObject({ code: "PEER_UNREACHABLE" });
    expect([...a.probes, ...joined.probes]).toEqual([]);
    expect(b.pairing.pendingRequests()).toEqual([]);
  });
});

describe("PeerPairing: over Your VPN (autobyteus-736 C-4, DS-4)", () => {
  it("one click at a VPN address: both records keep the routed provider without a machine, and signed requests work both ways", async () => {
    const a = await makeNode("alpha", { vpnAddress: "http://10.77.0.2:29695" });
    const b = await makeNode("beta", { vpnAddress: "http://10.77.0.3:29695" });
    const { grant } = b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId });
    await expect(a.pairing.pair({ address: "http://10.77.0.3:29695", nodeId: b.nodeId, grant })).resolves.toMatchObject({
      state: "paired", peer: { nodeId: b.nodeId, address: "http://10.77.0.3:29695", machine: null, account: null, provider: OWN_VPN } });
    await expect(b.peers.findByNodeId(a.nodeId)).resolves.toMatchObject({ address: "http://10.77.0.2:29695", machine: null, provider: OWN_VPN });
    expect(await signedRequestWorks(a, b)).toBe(true);
    expect(await signedRequestWorks(b, a)).toBe(true);
  });

  it("Pair and Accept over the VPN: the waiting request and both records name the routed provider", async () => {
    const a = await makeNode("alpha", { vpnAddress: "http://10.77.0.2:29695" });
    const b = await makeNode("beta", { vpnAddress: "http://10.77.0.3:29695" });
    await expect(a.pairing.pair({ address: "http://10.77.0.3:29695", nodeId: b.nodeId })).resolves.toMatchObject({ state: "waiting" });
    const [pending] = b.pairing.pendingRequests();
    expect(pending).toMatchObject({ address: "http://10.77.0.2:29695", machine: null });
    await expect(b.pairing.accept(pending!.id)).resolves.toMatchObject({ machine: null, provider: OWN_VPN, relation: "teammate" });
    await expect(a.peers.findByNodeId(b.nodeId)).resolves.toMatchObject({ address: "http://10.77.0.3:29695", machine: null, provider: OWN_VPN, relation: "teammate" });
  });

  it("a pair at an address outside the VPN, while Your VPN is in use, records no provider (reached by plain address)", async () => {
    const a = await makeNode("alpha", { vpnAddress: "http://10.77.0.2:29695" });
    const b = await makeNode("beta");
    const { grant } = b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId });
    await expect(a.pairing.pair({ address: b.address, nodeId: b.nodeId, grant })).resolves.toMatchObject({
      state: "paired", peer: { address: b.address, machine: null, provider: null } });
  });
});

describe("PeerPairing: why no address of the asking node answered (autobyteus-27 SR-036)", () => {
  const fails = (code: RemoteCollaborationSettingsErrorCode, message: string, details: RemoteCollaborationSettingsErrorDetails) =>
    async (): Promise<string> => { throw new RemoteCollaborationSettingsError(code, message, details); };

  it("B's 409 names each offered address with the probe's own code, reason and message, over the private network too", async () => {
    const slow = "http://slow:1"; const relayDown = "http://relay-down:1"; const another = "http://another:1";
    const notNode = "http://not-a-node:1"; const hostRefused = "http://host-refused:1"; const migrating = "http://migrating:1";
    const broken = "http://broken:1"; const odd = "http://odd:1";
    const probes: Record<string, () => Promise<string>> = {
      [slow]: fails("PEER_UNREACHABLE", `${slow} could not be reached: it did not answer in time.`, { reason: "timeout", address: slow }),
      [relayDown]: fails("PEER_UNREACHABLE", `${relayDown} could not be reached: the network relay is not running.`, { address: relayDown }),
      [another]: async () => nodeIdOf("another"),
      [notNode]: fails("PEER_NOT_AUTOBYTEUS", `${notNode} is not an AutoByteus node.`, { address: notNode }),
      [hostRefused]: fails("PEER_HOST_REFUSED", `${hostRefused} refuses the name host-refused.`, { address: hostRefused, host: "host-refused" }),
      [migrating]: fails("NODE_IDENTITY_NOT_MIGRATED", `${migrating}: its identity waits for its data migration.`, { address: migrating }),
      [broken]: async () => { throw new TypeError("Invalid URL"); },
      [odd]: async () => { throw "x".repeat(400); },
    };
    const a = await makeNode("alpha");
    const b = await makeNode("beta", { probe: (at) => probes[at]!() });
    const { grant } = b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId });
    const failures = [
      { address: slow, code: "PEER_UNREACHABLE", reason: "timeout", message: `${slow} could not be reached: it did not answer in time.` },
      { address: relayDown, code: "PEER_UNREACHABLE", message: `${relayDown} could not be reached: the network relay is not running.` },
      { address: another, code: "PEER_IDENTITY_MISMATCH", message: `A different node answered at ${another}.` },
      { address: notNode, code: "PEER_NOT_AUTOBYTEUS", message: `${notNode} is not an AutoByteus node.` },
      { address: hostRefused, code: "PEER_HOST_REFUSED", message: `${hostRefused} refuses the name host-refused.` },
      { address: migrating, code: "NODE_IDENTITY_NOT_MIGRATED", message: `${migrating}: its identity waits for its data migration.` },
      { address: broken, code: "PEER_UNREACHABLE", message: `${broken} could not be reached: Invalid URL.` },
      { address: odd, code: "PEER_UNREACHABLE", message: `${odd} could not be reached: ${"x".repeat(400)}.`.slice(0, 300) },
    ];
    await expect(b.pairing.receivePair({ nodeId: a.nodeId, name: "alpha", publicKey: a.key.publicKeyText, addresses: Object.keys(probes), grant },
      { provider: TS, machine: "machine-alpha", account: null })).resolves.toStrictEqual({ status: 409, answer: {
        code: "PAIR_ADDRESS_UNREACHABLE",
        message: `This node reaches the asking node at none of the addresses it gave: ${failures.map((failure) => failure.message).join("; ")}`,
        addresses: failures,
      } });
    expect(await b.peers.list()).toEqual([]);
  });

  it("CR27-003: only a grant holder learns why; a request-ID pair gets the fixed answer, on any connection, and nothing is kept", async () => {
    const slow = "http://slow:1"; const another = "http://another:1";
    const probes: Record<string, () => Promise<string>> = {
      [slow]: fails("PEER_UNREACHABLE", `${slow} could not be reached: it did not answer in time.`, { reason: "timeout", address: slow }),
      [another]: async () => nodeIdOf("another"),
    };
    const a = await makeNode("alpha");
    const b = await makeNode("beta", { probe: (at) => probes[at]!() });
    const asks = { nodeId: a.nodeId, name: "alpha", publicKey: a.key.publicKeyText, addresses: [slow, another] };
    const { grant } = b.pairing.createGrant({ relation: "own", forNodeId: a.nodeId });
    await expect(b.pairing.receivePair({ ...asks, grant }, null)).resolves.toStrictEqual({ status: 409, answer: {
      code: "PAIR_ADDRESS_UNREACHABLE",
      message: "This node reaches the asking node at none of the addresses it gave: "
        + `${slow} could not be reached: it did not answer in time.; A different node answered at ${another}.`,
      addresses: [
        { address: slow, code: "PEER_UNREACHABLE", reason: "timeout", message: `${slow} could not be reached: it did not answer in time.` },
        { address: another, code: "PEER_IDENTITY_MISMATCH", message: `A different node answered at ${another}.` },
      ],
    } });
    for (const caller of [null, { provider: TS, machine: "machine-alpha", account: null }]) {
      await expect(b.pairing.receivePair({ ...asks, requestId: "r".repeat(22) }, caller)).resolves.toStrictEqual({ status: 409, answer: {
        code: "PAIR_ADDRESS_UNREACHABLE", message: "This node reaches the asking node at none of the addresses it gave.",
      } });
    }
    // The two forms ask the same addresses; only what the answer says differs.
    expect(b.probes.map((probe) => probe.address)).toEqual([slow, another, slow, another, slow, another]);
    expect([...await b.peers.list(), ...b.pairing.pendingRequests()]).toEqual([]);
  });

  it("a grant that is not valid here is refused before any address is asked", async () => {
    const a = await makeNode("alpha"); const b = await makeNode("beta");
    const asks = { nodeId: a.nodeId, name: "alpha", publicKey: a.key.publicKeyText, addresses: ["http://nowhere:1"] };
    const forAnother = b.pairing.createGrant({ relation: "own", forNodeId: nodeIdOf("other") }).grant;
    for (const grant of ["not-a-grant", forAnother]) {
      await expect(b.pairing.receivePair({ ...asks, grant }, null)).resolves.toStrictEqual({ status: 403, answer: {
        code: "PAIRING_GRANT_INVALID", message: "This pairing grant is not valid here. Pair again.",
      } });
    }
    expect(b.probes).toEqual([]);
  });

  /** A node at `http://other:1` that answers every pair message 409 with `body`; A's refusal after asking it. */
  const refusalFrom = async (body: Record<string, unknown> | null) => {
    network.set("http://other:1", { machine: null, pairing: { receivePair: async () => ({ status: 409, answer: body }) } } as unknown as TestNode);
    const a = await makeNode("alpha");
    const refusal = await a.pairing.pair({ address: "http://other:1", grant: "g" }).catch((error: unknown) => error);
    expect(refusal).toBeInstanceOf(RemoteCollaborationSettingsError);
    expect(refusal).toMatchObject({ code: "PEER_PAIRING_REFUSED" });
    return refusal as RemoteCollaborationSettingsError;
  };
  const detailsAfter = async (body: Record<string, unknown> | null) => (await refusalFrom(body)).details;
  const ENTRY = { address: "http://x:1", code: "PEER_UNREACHABLE", reason: "timeout", message: "late" };

  it("A takes the other node's code and entries, cutting a long message and dropping an unknown reason or field", async () => {
    await expect(detailsAfter({ code: "PAIR_ADDRESS_UNREACHABLE", message: "No.", addresses: [
      ENTRY, { address: "http://y:1", code: "PEER_UNREACHABLE", reason: "sunspots", message: "m".repeat(400), secret: "s" },
    ] })).resolves.toStrictEqual({ address: "http://other:1", refusedCode: "PAIR_ADDRESS_UNREACHABLE", addresses: [
      ENTRY, { address: "http://y:1", code: "PEER_UNREACHABLE", message: "m".repeat(300) },
    ] });
    await expect(detailsAfter({ code: "C".repeat(64), addresses: Array(16).fill(ENTRY) }))
      .resolves.toMatchObject({ refusedCode: "C".repeat(64), addresses: Array(16).fill(ENTRY) });
  });

  it.each([
    ["not an array", "http://x:1"],
    ["an object", { 0: ENTRY }],
    ["17 entries", Array(17).fill(ENTRY)],
    ["an entry that is no object", [ENTRY, null]],
    ["an entry without a message string", [{ ...ENTRY, message: 1 }]],
    ["an entry without an address string", [{ ...ENTRY, address: undefined }]],
  ])("A drops `addresses` that are %s, and keeps the refusal and its code", async (_label, addresses) => {
    await expect(detailsAfter({ code: "PAIR_ADDRESS_UNREACHABLE", message: "No.", addresses }))
      .resolves.toStrictEqual({ address: "http://other:1", refusedCode: "PAIR_ADDRESS_UNREACHABLE" });
  });

  it.each(["PEER_ON_FIRE", "constructor"])("one entry with the unknown code %s drops `addresses`; the refusal keeps its code and message", async (code) => {
    const refusal = await refusalFrom({ code: "PAIR_ADDRESS_UNREACHABLE", message: "No.", addresses: [ENTRY, { ...ENTRY, code }] });
    expect(refusal.message).toBe("No.");
    expect(refusal.details).toStrictEqual({ address: "http://other:1", refusedCode: "PAIR_ADDRESS_UNREACHABLE" });
  });

  it("A drops a code that is no short string, and a refusal without a body still reads as refused", async () => {
    await expect(detailsAfter({ code: 42 })).resolves.toStrictEqual({ address: "http://other:1" });
    await expect(detailsAfter({ code: "C".repeat(65) })).resolves.toStrictEqual({ address: "http://other:1" });
    await expect(detailsAfter(null)).resolves.toStrictEqual({ address: "http://other:1" });
  });
});
