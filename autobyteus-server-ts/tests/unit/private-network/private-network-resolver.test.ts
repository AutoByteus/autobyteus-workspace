import "reflect-metadata";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import http from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PrivateNetworkResolver } from "../../../src/api/graphql/types/private-network.js";
import { composePrivateNetwork, type PrivateNetwork } from "../../../src/compositions/private-network-composition.js";
import { testExtensionManager } from "../../helpers/test-extension-manager.js";
import { PrivateNetworkReachability } from "../../../src/remote-collaboration/channel/private-network-reachability.js";
import { bindProcessRemoteCollaboration, releaseProcessRemoteCollaboration } from "../../../src/remote-collaboration/remote-collaboration-services.js";

/** autobyteus-661: the visibility switches through GraphQL are owner actions (NA-7); a refusal keeps its code. */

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
        machine: { id: "m", name: "linux", account: "ryan@example.com", sharedBy: null }, mine: true }] },
      localNetwork: [{ nodeId: "srv_c", name: "office-pc", address: "http://192.168.2.40:29695" }],
    });
    await expect(resolver.foundNodes(context("owner"))).resolves.toMatchObject({
      privateNetwork: { state: "joined", nodes: [{ nodeId: "srv_b", mine: true, machine: { account: "ryan@example.com" } }] },
      localNetwork: [{ nodeId: "srv_c", address: "http://192.168.2.40:29695" }] });
  });

  it("NAS-08 the private network's overview is the owner's: a phone is refused; the owner reads state and machines", async () => {
    dataDir = fs.mkdtempSync(path.join("/tmp", "pnr-"));
    composed = await composePrivateNetwork({ dataDir, httpServer: () => http.createServer(), extensions: testExtensionManager(),
      remoteCollaboration: { peers: { list: async () => [] }, client: { fetchNodeInfo: async () => null } } });
    const resolver = new PrivateNetworkResolver();
    await expect(resolver.privateNetwork(context("phone"))).rejects.toMatchObject({ extensions: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    // Not joined: no peer is read as possibly blocked (REQ-017).
    await expect(resolver.privateNetwork(context("owner"))).resolves.toEqual({ state: "notSetUp", message: "Private Network is not set up on this node.",
      machine: null, machines: [], possiblyBlocked: [] });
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
        machine, machines: [], possiblyBlocked: [{ nodeId: "srv_b", name: "linux-box" }] });
    } finally {
      releaseProcessRemoteCollaboration(services);
    }
  });
});

