import http from "node:http";
import type net from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { WebSocketServer } from "ws";
import { NodeKeyPeerVerifier } from "../../../../src/remote-collaboration/channel/node-key-peer-verifier.js";
import { PeerClient } from "../../../../src/remote-collaboration/channel/peer-client.js";
import { fetchOptionsOf, PeerConnector } from "../../../../src/remote-collaboration/channel/peer-connector.js";
import { Agent } from "undici";
import { PeerPairingClient } from "../../../../src/remote-collaboration/channel/peer-pairing-client.js";
import { openPeerRunObservation } from "../../../../src/remote-collaboration/channel/peer-run-observation-client.js";
import type { PeerNode } from "../../../../src/remote-collaboration/domain/peer-node.js";
import { startFakeNetworkRelay, type FakeNetworkRelay } from "../../../helpers/fake-network-relay.js";
import { testNodeKey, testSigner } from "../../../helpers/peer-node-keys.js";

/**
 * autobyteus-661 AR-003, DS-6: `PeerConnector` is the only owner of the route to a peer. A peer paired over the private
 * network (a record with a `machine`) is reached only through this node's network relay, an HTTP CONNECT tunnel with
 * the relay's credential; every sender (requests, pairing messages, the run-observation upgrade) goes the same way.
 */

const SELF = "srv_self_node_000000000000000000000000";
const SELF_MACHINE = "machine-self";
const PRIVATE_ADDRESS = "http://100.88.80.80:8000";
const TS = "private-network-tailscale";
const PEER: PeerNode = { nodeId: "srv_peer_node_000000000000000000000000", name: "linux-box", address: PRIVATE_ADDRESS, machine: "machine-peer",
  account: "ryan@example.com", provider: TS, relation: "own", computer: false, addedAt: "2026-11-27T09:00:00.000Z", paired: true };
const SELF_KEY = testNodeKey();
/** The peer's verifier: it holds this node's key and machine, and sees the caller the network proved. */
const VERIFIER = new NodeKeyPeerVerifier({ ownNodeId: async () => PEER.nodeId,
  peerKey: async (nodeId) => (nodeId === SELF ? { publicKey: SELF_KEY.publicKeyText, provider: TS, machine: SELF_MACHINE } : null) });
const verified = (method: string, pathWithQuery: string, headers: http.IncomingHttpHeaders) => VERIFIER.verify({
  method, pathWithQuery, headers: headers as Record<string, string>, privateNetworkCaller: { provider: TS, machine: SELF_MACHINE, account: "ryan@example.com" } });

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => { for (const cleanup of cleanups.splice(0).reverse()) await cleanup(); });

type Received = { method: string; url: string; headers: http.IncomingHttpHeaders; body: string };
/** The peer node (on the tailnet in reality; here a local server the relay routes its private address to). */
const startPeer = async () => {
  const received: Received[] = [];
  const upgrades: Array<{ url: string; headers: http.IncomingHttpHeaders; firstMessage: Promise<string> }> = [];
  const server = http.createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      received.push({ method: request.method!, url: request.url!, headers: request.headers, body });
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify({ accepted: true, nodeId: PEER.nodeId }));
    });
  });
  const sockets = new WebSocketServer({ server });
  sockets.on("connection", (socket, request) => {
    upgrades.push({ url: request.url!, headers: request.headers, firstMessage: new Promise((resolve) => socket.once("message", (data) => resolve(String(data)))) });
    socket.send(JSON.stringify({ nodeId: PEER.nodeId, accepted: true }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  cleanups.push(() => new Promise<void>((resolve) => { sockets.close(); server.closeAllConnections(); server.close(() => resolve()); }));
  return { port: (server.address() as net.AddressInfo).port, received, upgrades };
};

const relayTo = async (peerPort: number, credential?: string): Promise<FakeNetworkRelay> => {
  const relay = await startFakeNetworkRelay({ credential, route: (authority) => (authority === "100.88.80.80:8000" ? peerPort : null) });
  cleanups.push(() => relay.close());
  return relay;
};

/** The installed providers' names (`PrivateNetworkRole.providerName`): the id for one this node does not know. */
const PROVIDER_NAMES: Record<string, string> = { [TS]: "Tailscale", "private-network-wireguard": "WireGuard", "private-network-own-vpn": "Your VPN" };
/** The installed providers' kinds: Your VPN is the routed one (autobyteus-736). */
const PROVIDER_KINDS: Record<string, "routed" | "overlay"> = { [TS]: "overlay", "private-network-wireguard": "overlay", "private-network-own-vpn": "routed" };
const connectorWith = (networkRelay?: () => Promise<{ port: number; credential: string }>, on: { id: string | null } = { id: TS }) => {
  const connector = new PeerConnector(networkRelay ? {
    networkRelay, networkProvider: { providerId: async () => on.id, providerName: async (id) => PROVIDER_NAMES[id] ?? id,
      kindOf: async (id) => PROVIDER_KINDS[id] ?? null },
  } : {});
  cleanups.push(() => connector.close());
  return connector;
};

describe("PeerConnector", () => {
  it("reaches a private-network peer only through the network relay: CONNECT to its private address with the relay credential; request, pairing message and run-view upgrade arrive signed and unchanged", async () => {
    const peer = await startPeer();
    const relay = await relayTo(peer.port);
    const connector = connectorWith(async () => ({ port: relay.port, credential: relay.credential }));

    const client = new PeerClient({ peers: { findByName: async () => PEER, findByNodeId: async () => PEER }, signer: testSigner(SELF_KEY), connector, ownNodeId: async () => SELF });
    await expect(client.checkAvailability(PEER.nodeId)).resolves.toEqual({ accepted: true });
    expect(peer.received[0]).toMatchObject({ method: "POST", url: "/rest/remote/availability", headers: { host: "100.88.80.80:8000" } });
    await expect(verified("POST", "/rest/remote/availability", peer.received[0]!.headers)).resolves.toMatchObject({ ok: true, identity: { kind: "peer", nodeId: SELF } });

    const pairing = new PeerPairingClient({ signer: testSigner(SELF_KEY), connector });
    await expect(pairing.sendSigned(PEER, "/rest/remote/unpaired", {}, { fromNodeId: SELF, toNodeId: PEER.nodeId })).resolves.toMatchObject({ status: 200 });
    await expect(verified("POST", "/rest/remote/unpaired", peer.received[1]!.headers)).resolves.toMatchObject({ ok: true });

    const ended: string[] = [];
    const stream = openPeerRunObservation({
      resolvePeer: async () => PEER, signer: testSigner(SELF_KEY), connector, ownNodeId: async () => SELF, path: "/ws/peer-run",
      targetRoot: { kind: "agent", runId: "publisher_7f3" }, observer: { onFrame: () => undefined, onEnd: () => ended.push("end") }, openingTimeoutMs: 5_000,
    });
    cleanups.push(() => stream.close());
    await expect.poll(() => peer.upgrades.length).toBe(1);
    expect(peer.upgrades[0]).toMatchObject({ url: "/ws/peer-run", headers: { host: "100.88.80.80:8000" } });
    await expect(verified("GET", "/ws/peer-run", peer.upgrades[0]!.headers)).resolves.toMatchObject({ ok: true });
    expect(JSON.parse(await peer.upgrades[0]!.firstMessage)).toMatchObject({ fromNodeId: SELF, toNodeId: PEER.nodeId, targetRoot: { kind: "agent", runId: "publisher_7f3" } });
    expect(ended).toEqual([]);

    // Every connection went through the relay, to the peer's private address; none around it.
    expect(relay.asked.length).toBeGreaterThanOrEqual(2);
    expect(new Set(relay.asked)).toEqual(new Set(["100.88.80.80:8000"]));
    expect(relay.refusedCredentials()).toBe(0);
  });

  it("one dispatcher per relay start; a stale credential is refused by the relay and the request fails; a peer paired by plain address goes directly", async () => {
    const peer = await startPeer();
    const relay = await relayTo(peer.port, "current-credential");
    let credential = "current-credential";
    const connector = connectorWith(async () => ({ port: relay.port, credential }));
    const first = await connector.target(PEER, "/rest/remote/availability");
    expect(first).toMatchObject({ kind: "relayed", pathWithQuery: "/rest/remote/availability" });
    expect((await connector.target(PEER, "/rest/remote/x")).kind === "relayed" && (await connector.target(PEER, "/rest/remote/x") as { dispatcher: unknown }).dispatcher)
      .toBe((first as { dispatcher: unknown }).dispatcher);

    credential = "stale-credential";
    const stale = await connector.target(PEER, "/rest/remote/availability");
    expect((stale as { dispatcher: unknown }).dispatcher).not.toBe((first as { dispatcher: unknown }).dispatcher);
    const client = new PeerClient({ peers: { findByName: async () => PEER, findByNodeId: async () => PEER }, signer: testSigner(SELF_KEY), connector, ownNodeId: async () => SELF });
    await expect(client.checkAvailability(PEER.nodeId)).resolves.toMatchObject({ accepted: false, code: "PEER_UNREACHABLE" });
    expect(relay.refusedCredentials()).toBe(1);
    expect(peer.received).toEqual([]);

    const direct = await connector.target({ address: "http://192.168.2.124:29695", machine: null, provider: null }, "/rest/remote/availability?x=1");
    expect(direct).toMatchObject({ kind: "direct", pathWithQuery: "/rest/remote/availability?x=1" });
    expect((direct as { dispatcher: unknown }).dispatcher).not.toBe((stale as { dispatcher: unknown }).dispatcher);
  });

  it("without the relay a private-network peer is unavailable with the reason, never reached directly", async () => {
    await expect(connectorWith().target(PEER, "/rest/remote/availability")).resolves.toEqual({
      kind: "unavailable", detail: "it is on the private network, and this node's private network is not on" });
    const notSetUp = Object.assign(new Error("No private network is set up on this node."), { code: "PRIVATE_NETWORK_NOT_SET_UP" });
    await expect(connectorWith(async () => { throw notSetUp; }).target(PEER, "/rest/remote/availability")).resolves.toEqual({
      kind: "unavailable", detail: "it is on the private network, and this node's private network is not on" });
    await expect(connectorWith(async () => { throw new Error("the program is not running"); }).target(PEER, "/rest/remote/availability")).resolves.toEqual({
      kind: "unavailable", detail: "this node's network relay is not available (the program is not running)" });
  });

  it("AC-017: a peer paired over Tailscale while Tailscale is not on is unavailable, the reason naming its provider; the relay is never asked", async () => {
    let asked = 0;
    const relay = async () => { asked += 1; return { port: 1, credential: "c" }; };
    const on: { id: string | null } = { id: "private-network-wireguard" };
    await expect(connectorWith(relay, on).target(PEER, "/rest/remote/availability")).resolves.toEqual({ kind: "unavailable", detail: "Tailscale is not on" });
    on.id = null;
    await expect(connectorWith(relay, on).target(PEER, "/rest/remote/availability")).resolves.toEqual({ kind: "unavailable", detail: "Tailscale is not on" });
    // A provider this node does not know (removed) is named by its id.
    await expect(connectorWith(relay, on).target({ ...PEER, provider: "private-network-other" }, "/x")).resolves.toEqual({
      kind: "unavailable", detail: "private-network-other is not on" });
    expect(asked).toBe(0);
    on.id = TS;
    await expect(connectorWith(relay, on).target(PEER, "/rest/remote/availability")).resolves.toMatchObject({ kind: "relayed" });
    expect(asked).toBe(1);
  });

  it("autobyteus-736 C-4: a peer paired over Your VPN (provider, no machine) is reached directly while Your VPN is on, never through the relay; otherwise it is unavailable", async () => {
    let asked = 0;
    const relay = async () => { asked += 1; return { port: 1, credential: "c" }; };
    const OWN_VPN = "private-network-own-vpn";
    const overVpn = { address: "http://10.77.0.3:29695", machine: null, provider: OWN_VPN };
    const on: { id: string | null } = { id: OWN_VPN };
    await expect(connectorWith(relay, on).target(overVpn, "/rest/remote/availability")).resolves.toMatchObject({
      kind: "direct", pathWithQuery: "/rest/remote/availability" });
    on.id = TS;
    await expect(connectorWith(relay, on).target(overVpn, "/x")).resolves.toEqual({ kind: "unavailable", detail: "Your VPN is not on" });
    on.id = null;
    await expect(connectorWith(relay, on).target(overVpn, "/x")).resolves.toEqual({ kind: "unavailable", detail: "Your VPN is not on" });
    // A provider-alone row whose provider is not routed (written by nothing; read as unavailable, never direct).
    on.id = TS;
    await expect(connectorWith(relay, on).target({ ...overVpn, provider: TS }, "/x")).resolves.toEqual({
      kind: "unavailable", detail: "it is on the private network, and this node's private network is not on" });
    // Without a provider lookup a provider-alone row is unavailable too.
    await expect(connectorWith().target(overVpn, "/x")).resolves.toMatchObject({ kind: "unavailable" });
    expect(asked).toBe(0);
  });
});

/**
 * autobyteus-685 E-9 (FU-A4): a peer paired by plain address is reached with one dispatcher without keep-alive, so every
 * direct request opens its own connection and none reuses a pooled socket to a peer process restarted on the same port.
 */
describe("direct peers' dispatcher", () => {
  /** A local keep-alive server that counts the connections its requests came on. */
  const countingServer = async () => {
    const sockets = new Set<net.Socket>();
    const server = http.createServer((request, response) => { sockets.add(request.socket); response.setHeader("content-type", "application/json"); response.end("{}"); });
    server.keepAliveTimeout = 60_000;
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    cleanups.push(() => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }));
    return { address: `http://127.0.0.1:${(server.address() as net.AddressInfo).port}`, connections: () => sockets.size };
  };

  /** A direct target (a peer paired by plain address); anything else fails the case. */
  const directTarget = async (connector: PeerConnector, address: string, routePath: string, options: Readonly<{ webSocket?: boolean }> = {}) => {
    const target = await connector.target({ address, machine: null, provider: null }, routePath, options);
    if (target.kind !== "direct") throw new Error(`expected a direct target, got ${target.kind}`);
    return target;
  };

  it("a direct target's fetch options carry one no-keep-alive dispatcher, the same for every direct target, never a relay's", async () => {
    const connector = new PeerConnector();
    cleanups.push(() => connector.close());
    const first = await directTarget(connector, "http://192.168.2.124:29695", "/rest/remote/messages");
    const second = await directTarget(connector, "http://10.0.0.7:8000", "/rest/remote/availability");
    const options = fetchOptionsOf(first) as { dispatcher?: unknown };
    expect(options.dispatcher).toBeInstanceOf(Agent);
    expect(second.dispatcher).toBe(options.dispatcher);
  });

  it("each direct request opens its own connection; Node's shared dispatcher reuses one (the control)", async () => {
    const connector = new PeerConnector();
    cleanups.push(() => connector.close());
    const direct = await countingServer();
    const target = await directTarget(connector, direct.address, "/rest/remote/availability");
    for (let i = 0; i < 3; i += 1) await (await fetch(target.url, { ...fetchOptionsOf(target), method: "POST", body: "{}" })).text();
    expect(direct.connections()).toBe(3);
    const pooled = await countingServer();
    for (let i = 0; i < 3; i += 1) await (await fetch(`${pooled.address}/rest/remote/availability`, { method: "POST", body: "{}" })).text();
    expect(pooled.connections(), "the shared dispatcher reuses a pooled connection").toBeLessThan(3);
  });

  it("a peer WebSocket still opens directly through it", async () => {
    const connector = new PeerConnector();
    cleanups.push(() => connector.close());
    const peer = await startPeer();
    const target = await directTarget(connector, `http://127.0.0.1:${peer.port}`, "/rest/remote/run-observations", { webSocket: true });
    const opened = await new Promise<string>((resolve, reject) => {
      const socket = new WebSocket(target.url.toString(), { dispatcher: target.dispatcher } as unknown as string[]);
      socket.onmessage = (event) => { resolve(String(event.data)); socket.close(); };
      socket.onerror = () => reject(new Error("the WebSocket did not open"));
    });
    expect(JSON.parse(opened)).toMatchObject({ nodeId: PEER.nodeId });
  });

  it("closes with the connector", async () => {
    const connector = new PeerConnector();
    const direct = await countingServer();
    const target = await directTarget(connector, direct.address, "/rest/remote/availability");
    await connector.close();
    await expect(fetch(target.url, { ...fetchOptionsOf(target), method: "POST", body: "{}" })).rejects.toThrow();
  });
});
