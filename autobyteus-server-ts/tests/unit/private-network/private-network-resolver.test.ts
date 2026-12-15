import "reflect-metadata";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import http from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PrivateNetworkResolver } from "../../../src/api/graphql/types/private-network.js";
import { composePrivateNetwork, type PrivateNetwork } from "../../../src/compositions/private-network-composition.js";
import { testExtensionManager } from "../../helpers/test-extension-manager.js";
import type { RemovedExtension } from "../../../src/extensions/services/extension-manager.js";
import { PrivateNetworkReachability } from "../../../src/remote-collaboration/channel/private-network-reachability.js";
import { bindProcessRemoteCollaboration, releaseProcessRemoteCollaboration } from "../../../src/remote-collaboration/remote-collaboration-services.js";

// This server asks whether it runs in a container (/.dockerenv): for the VPN overview, the admission facts and the
// peer directory. These tests are about the resolver, not the machine, so the whole file runs as on an ordinary
// machine; the container state has its own test (private-network-role.test.ts).
vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }));

/** autobyteus-661: the visibility switches through GraphQL are owner actions (NA-7); a refusal keeps its code. */

const NOT_ROUTED = { state: "notRouted", vpns: [], inUse: null, previous: null };

let composed: PrivateNetwork | null = null;
let dataDir = "";
afterEach(async () => { await composed?.close(); composed = null; if (dataDir) fs.rmSync(dataDir, { recursive: true, force: true }); vi.restoreAllMocks(); });

const context = (kind: "owner" | "phone") => ({
  extensions: testExtensionManager(), requestAbortSignal: new AbortController().signal,
  clientIdentity: kind === "owner" ? { kind: "owner" as const, credentialId: "launch" } : { kind: "phone" as const, deviceId: "phone-1" },
}) as never;

describe.skipIf(process.platform === "win32")("PrivateNetworkResolver", () => {
  it("NAS-08 a phone is refused; the owner reads and changes the switches, and the local one names why it cannot turn on", async () => {
    dataDir = fs.mkdtempSync(path.join("/tmp", "pnr-"));
    composed = await composePrivateNetwork({ dataDir, httpServer: () => http.createServer(), extensions: testExtensionManager(),
      remoteCollaboration: { peers: { list: async () => [] }, client: { fetchNodeInfo: async () => null } } });
    const state = { privateNetwork: false, localNetwork: false };
    vi.spyOn(composed.visibility, "state").mockImplementation(() => ({ ...state }));
    vi.spyOn(composed.visibility, "set").mockImplementation(async (change) => {
      if (change.localNetwork === true) throw new (await import("../../../src/private-network/node-visibility.js")).NodeVisibilityError("LOCAL_NETWORK_NOT_ALLOWED", "allow first");
      if (typeof change.privateNetwork === "boolean") state.privateNetwork = change.privateNetwork;
      return { ...state };
    });
    const resolver = new PrivateNetworkResolver();
    expect(() => resolver.nodeVisibility(context("phone"))).toThrow(expect.objectContaining({ extensions: { code: "NODE_ROUTE_NOT_PERMITTED" } }));
    await expect(resolver.setNodeVisibility(true, null, context("phone"))).rejects.toMatchObject({ extensions: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    expect(resolver.nodeVisibility(context("owner"))).toEqual({ privateNetwork: false, localNetwork: false });
    await expect(resolver.setNodeVisibility(true, null, context("owner"))).resolves.toEqual({ privateNetwork: true, localNetwork: false });
    await expect(resolver.setNodeVisibility(null, true, context("owner"))).rejects.toMatchObject({ message: "allow first", extensions: { code: "LOCAL_NETWORK_NOT_ALLOWED" } });
  });

  it("NAS-08 Found is the owner's: a phone is refused; the owner reads both lists", async () => {
    dataDir = fs.mkdtempSync(path.join("/tmp", "pnr-"));
    composed = await composePrivateNetwork({ dataDir, httpServer: () => http.createServer(), extensions: testExtensionManager(),
      remoteCollaboration: { peers: { list: async () => [] }, client: { fetchNodeInfo: async () => null } } });
    const resolver = new PrivateNetworkResolver();
    await expect(resolver.foundNodes(context("phone"))).rejects.toMatchObject({ extensions: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    vi.spyOn(composed.found, "list").mockResolvedValue({
      privateNetwork: { state: "joined", message: "Connected.", nodes: [{ nodeId: "srv_b", name: "linux-box", address: "http://100.88.80.80:8000",
        machine: { id: "m", name: "linux", account: "ryan@example.com", sharedBy: null }, provider: "private-network-tailscale", mine: true },
        { nodeId: "srv_v", name: "vpn-box", address: "http://10.77.0.3:29695", machine: null, provider: "private-network-own-vpn", mine: false }] },
      localNetwork: [{ nodeId: "srv_c", name: "office-pc", address: "http://192.168.2.40:29695" }],
    });
    await expect(resolver.foundNodes(context("owner"))).resolves.toMatchObject({
      privateNetwork: { state: "joined", nodes: [{ nodeId: "srv_b", mine: true, machine: { account: "ryan@example.com" } },
        { nodeId: "srv_v", machine: null, provider: "private-network-own-vpn" }] },
      localNetwork: [{ nodeId: "srv_c", address: "http://192.168.2.40:29695" }] });
  });

  it("NAS-08 the private network's overview is the owner's: a phone is refused; the owner reads state and machines", async () => {
    dataDir = fs.mkdtempSync(path.join("/tmp", "pnr-"));
    composed = await composePrivateNetwork({ dataDir, httpServer: () => http.createServer(), extensions: testExtensionManager(),
      remoteCollaboration: { peers: { list: async () => [] }, client: { fetchNodeInfo: async () => null } } });
    const resolver = new PrivateNetworkResolver();
    await expect(resolver.privateNetwork(context("phone"))).rejects.toMatchObject({ extensions: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    // Not joined: no peer is read as possibly blocked (REQ-017).
    await expect(resolver.privateNetwork(context("owner"))).resolves.toEqual({ state: "notSetUp", message: "No private network is set up on this node.",
      machine: null, machines: [], possiblyBlocked: [], vpn: NOT_ROUTED });
  });

  it("NAS-08 REQ-017 joined: the overview names the peers that last looked blocked, read against the current peers", async () => {
    dataDir = fs.mkdtempSync(path.join("/tmp", "pnr-"));
    composed = await composePrivateNetwork({ dataDir, httpServer: () => http.createServer(), extensions: testExtensionManager(),
      remoteCollaboration: { peers: { list: async () => [] }, client: { fetchNodeInfo: async () => null } } });
    const machine = { name: "this-mac", ip: "100.64.0.2", id: "m-a", account: "owner@example.com" };
    vi.spyOn(composed.role, "overview").mockResolvedValue({ state: "joined", message: "Connected.", machine, machines: [] });
    // Two peers did not answer while their machines were online; since then one was unpaired and one renamed.
    const reachability = new PrivateNetworkReachability(async () => true);
    await reachability.classify({ nodeId: "srv_b", name: "old name", machine: "m-b" }, "timeout");
    await reachability.classify({ nodeId: "srv_gone", name: "gone", machine: "m-g" }, "timeout");
    const peers = [
      { nodeId: "srv_b", name: "linux-box", paired: true, machine: "m-b" },
      { nodeId: "srv_gone", name: "gone", paired: false, machine: "m-g" },
    ];
    const services = { reachability, peers: { list: async () => peers } } as never;
    bindProcessRemoteCollaboration(services);
    try {
      await expect(new PrivateNetworkResolver().privateNetwork(context("owner"))).resolves.toEqual({ state: "joined", message: "Connected.",
        machine, machines: [], possiblyBlocked: [{ nodeId: "srv_b", name: "linux-box" }], vpn: NOT_ROUTED });
    } finally {
      releaseProcessRemoteCollaboration(services);
    }
  });

  it("autobyteus-736 C-5 NAS-67: Use / Stop using this network are the owner's and answer the card's VPN part; a refusal keeps its code", async () => {
    dataDir = fs.mkdtempSync(path.join("/tmp", "pnr-"));
    composed = await composePrivateNetwork({ dataDir, httpServer: () => http.createServer(), extensions: testExtensionManager(),
      remoteCollaboration: { peers: { list: async () => [] }, client: { fetchNodeInfo: async () => null } } });
    const { PrivateNetworkUnavailableError } = await import("../../../src/private-network/private-network-role.js");
    const useNetwork = vi.spyOn(composed.role, "useNetwork").mockImplementation(async (address) => {
      if (address !== "10.77.0.2") throw new PrivateNetworkUnavailableError("VPN_NOT_CONNECTED", `No VPN is connected at ${address} on this computer.`);
      return { state: "joined", message: "", chosen: { range: "10.77.0.0/24" }, network: { address, range: "10.77.0.0/24", interface: "utun4" } };
    });
    const stopUsing = vi.spyOn(composed.role, "stopUsing").mockResolvedValue({ state: "notJoined", message: "", chosen: null, network: null });
    vi.spyOn(composed.role, "vpnOverview").mockResolvedValue({ state: "vpnChanged", vpns: [{ address: "10.9.0.4", range: "10.9.0.0/24", interface: "utun5" }],
      inUse: null, previous: { range: "10.77.0.0/24" } });
    const resolver = new PrivateNetworkResolver();
    await expect(resolver.useVpnNetwork("10.77.0.2", context("phone"))).rejects.toMatchObject({ extensions: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    await expect(resolver.stopUsingVpnNetwork(context("phone"))).rejects.toMatchObject({ extensions: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    expect(useNetwork).not.toHaveBeenCalled();
    await expect(resolver.useVpnNetwork("10.77.0.2", context("owner"))).resolves.toEqual({ state: "vpnChanged",
      vpns: [{ address: "10.9.0.4", range: "10.9.0.0/24", interface: "utun5" }], inUse: null, previous: { range: "10.77.0.0/24", address: null } });
    await expect(resolver.useVpnNetwork("10.1.1.1", context("owner"))).rejects.toMatchObject({ extensions: { code: "VPN_NOT_CONNECTED" } });
    await expect(resolver.stopUsingVpnNetwork(context("owner"))).resolves.toMatchObject({ state: "vpnChanged" });
    expect(stopUsing).toHaveBeenCalledOnce();
  });

  it("autobyteus-736 REQ-008 NAS-65: removing the routed provider that was on turns visibility off; removing anything else changes nothing", async () => {
    dataDir = fs.mkdtempSync(path.join("/tmp", "pnr-"));
    const extensions = testExtensionManager();
    let removed: (entry: RemovedExtension) => void = () => undefined;
    vi.spyOn(extensions, "onRemoved").mockImplementation((listener) => { removed = listener; return () => undefined; });
    composed = await composePrivateNetwork({ dataDir, httpServer: () => http.createServer(), extensions,
      remoteCollaboration: { peers: { list: async () => [] }, client: { fetchNodeInfo: async () => null } } });
    const set = vi.spyOn(composed.visibility, "set").mockResolvedValue({ privateNetwork: false, localNetwork: false });
    const description = (networkKind: "routed" | null, provides: "private-network" | null = "private-network") =>
      ({ provides, networkKind }) as never;
    removed({ id: "private-network-tailscale", description: description(null), wasOn: true });
    removed({ id: "private-network-own-vpn", description: description("routed"), wasOn: false });
    removed({ id: "hello", description: description(null, null), wasOn: true });
    expect(set).not.toHaveBeenCalled();
    removed({ id: "private-network-own-vpn", description: description("routed"), wasOn: true });
    expect(set).toHaveBeenCalledExactlyOnceWith({ privateNetwork: false });
  });
});

