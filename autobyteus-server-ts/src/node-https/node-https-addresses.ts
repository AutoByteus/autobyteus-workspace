import { isIpv4TailscaleRange, parseIpv4Address } from "../server-addressing/ip-address-ranges.js";
import type { NodeNetwork } from "../remote-access/domain/models.js";

export type NodeHttpsReach = "docker-same-computer" | "same-computer" | "local-network" | "private-network" | "https";
type Address = { reach: NodeHttpsReach; address: string };

const origin = (address?: string | null) => {
  try {
    const url = new URL(address ?? "");
    if (url.username || url.password || !["http:", "https:"].includes(url.protocol)) return null;
    return url;
  } catch { return null; }
};
const local = (url: URL) => ["localhost", "127.0.0.1", "[::1]", "0.0.0.0"].includes(url.hostname);

/**
 * Where this node's https port is reached, by who asks. Display suggestions only: never destinations for an outbound
 * call or a change to network admission.
 */
export const nodeHttpsAddresses = (network: NodeNetwork, windowAddress?: string, configured?: string) => {
  const window = origin(windowAddress);
  const host = origin(configured ?? network.configuredBaseUrl);
  const addresses: Address[] = [];
  const add = (reach: NodeHttpsReach, address: string) => {
    if (!addresses.some(item => item.address === address)) addresses.push({ reach, address });
  };
  const base = window ?? host;
  if (base) {
    const port = base.port || (base.protocol === "https:" ? "443" : "80");
    const at = (hostname: string) => "https://" + (hostname.includes(":") ? "[" + hostname + "]" : hostname) + ":" + port;
    if (local(base)) {
      if (network.runsInContainer) add("same-computer", at("localhost"));
      else add("docker-same-computer", at("host.docker.internal"));
    }
    const ip = window && parseIpv4Address(window.hostname);
    if (!network.runsInContainer) {
      for (const address of network.localNetwork?.addresses ?? []) add("local-network", at(address));
      if (network.tailscale) add("private-network", at(network.tailscale.address));
      for (const vpn of network.vpnAddresses) add("private-network", at(vpn));
    } else if (window && ((ip && isIpv4TailscaleRange(ip)) || window.hostname.endsWith(".ts.net"))) {
      add("private-network", at(window.hostname));
    }
  }
  for (const url of [window, host]) if (url?.protocol === "https:" && !local(url)) add("https", url.origin);
  const reachable = addresses.some(({ reach }) => !reach.endsWith("same-computer"));
  return { addresses, noOtherComputersReason: reachable ? null : network.runsInContainer ? "CONTAINER_CANNOT_TELL" : "NO_NETWORK" };
};
