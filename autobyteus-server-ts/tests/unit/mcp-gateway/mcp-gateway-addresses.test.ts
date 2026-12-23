// The https addresses the MCP Gateway page offers other nodes (autobyteus-916 AC-001, AC-004): only what the gateway
// accepts, each naming the node's certificate, by where the node runs, what it listens on and what it accepts.
import { certificateFingerprintOf } from "autobyteus-ts/node-certificate/certificate-fingerprint.js";
import { describe, expect, it, vi } from "vitest";
import { mcpGatewayAddresses, type McpGatewayAddressSources } from "../../../src/mcp-gateway/mcp-gateway-addresses.js";
import type { NodeNetwork } from "../../../src/remote-access/domain/models.js";

const FINGERPRINT = "f".repeat(43);
const WINDOW = "http://127.0.0.1:29695";
const gateway = (host: string, port = 29695) => `https://${host}:${port}/mcp/gateway#cert-sha256=${FINGERPRINT}`;

const computer = (over: Partial<NodeNetwork> = {}): NodeNetwork => ({
  computerName: "Test computer", runsInContainer: false, wslNetworking: null, configuredBaseUrl: null,
  localNetwork: { networkId: "lan", addresses: ["192.168.2.158"], allowed: true },
  tailscale: { address: "100.127.30.107", dnsName: null }, vpnAddresses: ["10.8.0.2"], ...over,
});
const container = (): NodeNetwork => computer({
  runsInContainer: true, tailscale: null, vpnAddresses: [],
  localNetwork: { networkId: "this-computer", addresses: [], allowed: false },
});

const offer = async (input: {
  network?: NodeNetwork; window?: string; listen?: McpGatewayAddressSources["listen"]; mac?: boolean;
  /** Admission's answer per local-network address. Default: the report's Phone Setup answer. */
  accepts?: McpGatewayAddressSources["acceptsNetworkOf"];
} = {}) => {
  const ensure = vi.fn(() => FINGERPRINT);
  const network = input.network ?? computer();
  const list = await mcpGatewayAddresses({
    certificate: { ensure },
    network: async () => network,
    acceptsNetworkOf: input.accepts ?? (async () => network.localNetwork?.allowed ?? false),
    listen: input.listen === undefined ? { host: "0.0.0.0", port: 29695 } : input.listen,
    dockerArrivesAsThisComputer: input.mac ?? true,
  }, input.window ?? WINDOW);
  return { ...list, certificateMade: ensure.mock.calls.length > 0 };
};

const docker = { reach: "docker-same-computer", url: gateway("host.docker.internal") };
const localRow = { reach: "local-network", url: gateway("192.168.2.158") };
const privateRow = { reach: "private-network", url: gateway("100.127.30.107") };

describe("MCP gateway addresses for other nodes", () => {
  it("offers Docker, the local network and the private network on macOS, and no VPN address", async () => {
    const result = await offer();

    expect(result).toEqual({ addresses: [docker, localRow, privateRow], localNetworkRefused: false, certificateMade: true });
    // The form the connecting node reads back.
    expect(result.addresses.map(({ url }) => certificateFingerprintOf(url))).toEqual([FINGERPRINT, FINGERPRINT, FINGERPRINT]);
  });

  it("offers no Docker address where a container arrives as another computer (Linux, the Windows app)", async () => {
    await expect(offer({ mac: false })).resolves.toMatchObject({ addresses: [localRow, privateRow] });
    await expect(offer({ mac: false, network: computer({ wslNetworking: "mirrored" }) }))
      .resolves.toMatchObject({ addresses: [localRow, privateRow] });
  });

  it("offers nothing on a Windows app whose node cannot be reached (WSL NAT), and makes no certificate", async () => {
    await expect(offer({
      mac: false, network: computer({ wslNetworking: "nat", localNetwork: null, tailscale: null, vpnAddresses: [] }),
    })).resolves.toEqual({ addresses: [], localNetworkRefused: false, certificateMade: false });
  });

  it("leaves a local network the node does not accept out, and says so", async () => {
    const network = computer({ localNetwork: { networkId: "lan", addresses: ["192.168.2.158"], allowed: false } });

    await expect(offer({ network })).resolves.toMatchObject({
      addresses: [docker, privateRow], localNetworkRefused: true,
    });
  });

  it("lists a local network accepted by AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS alone, and says nothing about it", async () => {
    const network = computer({ localNetwork: { networkId: "lan", addresses: ["192.168.2.158"], allowed: false } });

    await expect(offer({ network, accepts: async () => true })).resolves.toMatchObject({
      addresses: [docker, localRow, privateRow], localNetworkRefused: false,
    });
  });

  it("lists only the accepted one of two local networks, and no line beside it", async () => {
    const network = computer({ localNetwork: { networkId: "lan", addresses: ["192.168.2.158", "10.0.0.5"], allowed: false } });
    const accepts = vi.fn(async (address: string) => address === "10.0.0.5");

    await expect(offer({ network, accepts, mac: false })).resolves.toMatchObject({
      addresses: [{ reach: "local-network", url: gateway("10.0.0.5") }, privateRow], localNetworkRefused: false,
    });
    expect(accepts.mock.calls.map(([address]) => address)).toEqual(["192.168.2.158", "10.0.0.5"]);
  });

  it("offers no network address, and no line about one, for a server that listens on loopback only", async () => {
    const network = computer({ localNetwork: { networkId: "lan", addresses: ["192.168.2.158"], allowed: false } });
    const listen = { host: "127.0.0.1", port: 29695 };

    // Docker on macOS still reaches a loopback listener, as this computer.
    await expect(offer({ network, listen })).resolves.toMatchObject({ addresses: [docker], localNetworkRefused: false });
    await expect(offer({ network, listen, mac: false })).resolves.toEqual(
      { addresses: [], localNetworkRefused: false, certificateMade: false });
  });

  it("offers only the addresses a server bound to one address listens on", async () => {
    const network = computer({ localNetwork: { networkId: "lan", addresses: ["192.168.2.158", "192.168.3.7"], allowed: true } });

    await expect(offer({ network, listen: { host: "192.168.3.7", port: 29695 }, mac: false }))
      .resolves.toMatchObject({ addresses: [{ reach: "local-network", url: gateway("192.168.3.7") }] });
  });

  it("brackets an IPv6 address", async () => {
    const network = computer({ localNetwork: { networkId: "lan", addresses: ["fd00::1"], allowed: true }, tailscale: null });

    await expect(offer({ network, listen: { host: "::", port: 29695 }, mac: false }))
      .resolves.toMatchObject({ addresses: [{ reach: "local-network", url: gateway("[fd00::1]") }] });
  });

  it("takes the port from the server, not from an https window", async () => {
    await expect(offer({ window: "https://node.tail1234.ts.net", mac: false }))
      .resolves.toMatchObject({ addresses: [localRow, privateRow] });
  });

  it("offers nothing without a known listen address or a usable window address", async () => {
    const nothing = { addresses: [], localNetworkRefused: false, certificateMade: false };

    await expect(offer({ listen: null })).resolves.toEqual(nothing);
    for (const window of ["", "not an address", "ftp://192.168.2.158"]) {
      await expect(offer({ window })).resolves.toEqual(nothing);
    }
  });

  it("offers nothing for a container opened at a loopback address, and makes no certificate", async () => {
    await expect(offer({ network: container(), window: "http://localhost:8001", listen: { host: "0.0.0.0", port: 8000 } }))
      .resolves.toEqual({ addresses: [], localNetworkRefused: false, certificateMade: false });
  });

  it("offers a container the published private network address of its window", async () => {
    await expect(offer({ network: container(), window: "http://100.101.2.3:8001", listen: { host: "0.0.0.0", port: 8000 } }))
      .resolves.toMatchObject({ addresses: [{ reach: "private-network", url: gateway("100.101.2.3", 8001) }] });
  });

  it("offers a container nothing for an https window: another certificate answers there", async () => {
    await expect(offer({ network: container(), window: "https://node.tail1234.ts.net", listen: { host: "0.0.0.0", port: 8000 } }))
      .resolves.toEqual({ addresses: [], localNetworkRefused: false, certificateMade: false });
  });
});
