import "reflect-metadata";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { composePrivateNetwork, currentPrivateNetworkContext, type PrivateNetwork } from "../../../src/compositions/private-network-composition.js";
import { THIS_COMPUTER_NETWORK_ID, type NodeNetwork } from "../../../src/remote-access/domain/models.js";
import { getNodeNetworkService } from "../../../src/remote-access/services/node-network-service.js";
import { testExtensionManager } from "../../helpers/test-extension-manager.js";

/**
 * autobyteus-945 (contract 6 `host()`): what the extension that provides `private-network` hears of this computer. A
 * network is named by its gateway; where the gateway could not be read it is unknown (""), so that the provider never
 * takes two such networks for the same one.
 */

let composed: PrivateNetwork | null = null;
let dataDir = "";
afterEach(async () => { await composed?.close(); composed = null; if (dataDir) fs.rmSync(dataDir, { recursive: true, force: true }); vi.restoreAllMocks(); });

const hostWith = async (facts: Pick<NodeNetwork, "runsInContainer" | "localNetwork"> & Partial<Pick<NodeNetwork, "wslNetworking">>) => {
  dataDir = fs.mkdtempSync(path.join("/tmp", "pnh-"));
  composed = await composePrivateNetwork({ dataDir, httpServer: () => http.createServer(), extensions: testExtensionManager(),
    remoteCollaboration: { peers: { list: async () => [] }, client: { fetchNodeInfo: async () => null } } });
  vi.spyOn(getNodeNetworkService(), "getNodeNetwork").mockResolvedValue({
    computerName: "Home Mac", wslNetworking: null, configuredBaseUrl: null, tailscale: null, vpnAddresses: [], ...facts });
  return currentPrivateNetworkContext().host();
};

const network = (networkId: string) => ({ networkId, addresses: ["198.51.100.7"], allowed: false });

describe.skipIf(process.platform === "win32")("The computer as the network provider hears of it", () => {
  it("names the local network and this computer's address on it", async () => {
    await expect(hostWith({ runsInContainer: false, localNetwork: network("gateway-1") })).resolves.toEqual(
      { name: "Home Mac", runsInContainer: false, inWindowsApp: false, localNetwork: { id: "gateway-1", address: "198.51.100.7" } });
  });

  // AC-014: the Windows app's node runs in WSL. NAT hides its local network; mirrored mode shows it.
  it.each([["nat", null], ["mirrored", "gateway-1"]] as const)("says the node runs in the Windows app, WSL networking %s", async (mode, id) => {
    await expect(hostWith({ runsInContainer: false, wslNetworking: mode, localNetwork: id ? network(id) : null })).resolves.toEqual(
      { name: "Home Mac", runsInContainer: false, inWindowsApp: true, localNetwork: id ? { id, address: "198.51.100.7" } : null });
  });

  it("says a network whose gateway could not be read is unknown, never \"this computer\"", async () => {
    await expect(hostWith({ runsInContainer: false, localNetwork: network(THIS_COMPUTER_NETWORK_ID) })).resolves.toMatchObject(
      { localNetwork: { id: "", address: "198.51.100.7" } });
  });

  it("tells of no local network from inside a container", async () => {
    await expect(hostWith({ runsInContainer: true, localNetwork: network(THIS_COMPUTER_NETWORK_ID) })).resolves.toEqual(
      { name: "Home Mac", runsInContainer: true, inWindowsApp: false, localNetwork: null });
  });
});
