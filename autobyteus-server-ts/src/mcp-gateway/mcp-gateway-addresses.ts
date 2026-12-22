/**
 * The addresses the MCP Gateway page offers for other AutoByteus nodes (autobyteus-916): those of the node's https
 * addresses the gateway accepts, each naming the node's certificate. The page builds its own window's http address.
 * Network admission and the token are not decided here; an address it would refuse is left out.
 */
import { withCertificateFingerprint } from "autobyteus-ts/node-certificate/certificate-fingerprint.js";
import type { NodeCertificate } from "../node-https/node-certificate.js";
import { nodeHttpsAddresses, type NodeHttpsReach } from "../node-https/node-https-addresses.js";
import type { NodeNetwork } from "../remote-access/domain/models.js";
import { listensOn, type ListenAddress } from "../server-addressing/listen-address.js";

export type McpGatewayReach = Extract<NodeHttpsReach, "docker-same-computer" | "local-network" | "private-network">;

export type McpGatewayAddressList = Readonly<{
  addresses: readonly Readonly<{ reach: McpGatewayReach; url: string }>[];
  /** The node listens on its local network but does not accept it: allowing it brings that address. */
  localNetworkRefused: boolean;
}>;

export type McpGatewayAddressSources = Readonly<{
  certificate: Pick<NodeCertificate, "ensure">;
  network: () => Promise<NodeNetwork>;
  /** Where the node's server listens. Without it, a node outside a container offers no address. */
  listen: ListenAddress | null;
  /** Whether a container on this computer reaches the gateway as this computer does (Docker Desktop on macOS). */
  dockerArrivesAsThisComputer: boolean;
}>;

/** The address the https list starts from. The window's address says how the owner reaches the node. */
const baseAddress = (network: NodeNetwork, listen: ListenAddress | null, windowAddress: string): string | null => {
  let window: URL;
  try { window = new URL(windowAddress); } catch { return null; }
  if (window.protocol !== "http:" && window.protocol !== "https:") return null;
  // In a container only the window's address has the published port; an https one there is another certificate's.
  if (network.runsInContainer) return window.protocol === "http:" ? windowAddress : null;
  return listen ? `http://${window.hostname}:${listen.port}` : null;
};

/** The network report with only what this gateway answers: an accepted, listened-on network, and no VPN address. */
const answeredNetwork = (network: NodeNetwork, listened: (address: string) => boolean): NodeNetwork => ({
  ...network,
  localNetwork: network.localNetwork?.allowed
    ? { ...network.localNetwork, addresses: network.localNetwork.addresses.filter(listened) }
    : null,
  tailscale: network.tailscale && listened(network.tailscale.address) ? network.tailscale : null,
  vpnAddresses: [],
});

export const mcpGatewayAddresses = async (
  sources: McpGatewayAddressSources,
  windowAddress: string,
): Promise<McpGatewayAddressList> => {
  const network = await sources.network();
  const { listen } = sources;
  const listened = (address: string) => listen !== null && listensOn(listen.host, address);
  const base = baseAddress(network, listen, windowAddress);
  const offered = base === null ? [] : nodeHttpsAddresses(answeredNetwork(network, listened), base).addresses
    .filter((item): item is { reach: McpGatewayReach; address: string } =>
      item.reach === "local-network" || item.reach === "private-network" ||
      (item.reach === "docker-same-computer" && sources.dockerArrivesAsThisComputer));
  // The certificate is made only when there is an address to name it (the node's port then answers https too).
  const fingerprint = offered.length > 0 ? sources.certificate.ensure() : "";
  return {
    addresses: offered.map(({ reach, address }) =>
      ({ reach, url: withCertificateFingerprint(`${address}/mcp/gateway`, fingerprint) })),
    // A container reports no addresses of its own, so it never offers the line.
    localNetworkRefused: !network.runsInContainer && network.localNetwork?.allowed === false &&
      network.localNetwork.addresses.some(listened),
  };
};
