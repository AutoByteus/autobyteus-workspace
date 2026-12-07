import os from "node:os";
import {
  formatIpv4Network,
  ipv4Network,
  ipv4ToNumber,
  minimalIpv4Networks,
  parseIpv4Network,
  PRIVATE_IPV4_NETWORKS,
  privatePartOf,
  subtractIpv4Networks,
  type Ipv4Network,
} from "./ipv4-networks.js";
import { flattenNetworkInterfaces, isVpnInterfaceAddress, type InterfaceAddress } from "./network-interface-classifier.js";
import { readIpv4Routes, type Ipv4Route } from "./vpn-routes.js";

/**
 * One VPN this computer is connected to (autobyteus-736 C-1 `HostVpn`):
 * - `interface`: the VPN's interface (its name may change between connections: macOS renumbers `utun`);
 * - `address`: this computer's address on it;
 * - `range`: the VPN's network as the user sees it: the interface's own network when it is wider than one address,
 *   else the single private route through the interface, else `null` (not known);
 * - `acceptedRanges`: what a node using this VPN may accept connections from: private networks only, never a public
 *   one or `0.0.0.0/0`, and never a subnet of another interface of this computer (the home LAN), whether or not its
 *   routes can be read.
 */
export type HostVpn = Readonly<{ interface: string; address: string; range: string | null; acceptedRanges: readonly string[] }>;

const DEFAULT_ROUTE = parseIpv4Network("0.0.0.0/0")!;
const LOWER_HALF = parseIpv4Network("0.0.0.0/1")!;
const UPPER_HALF = parseIpv4Network("128.0.0.0/1")!;

const same = (a: Ipv4Network, b: Ipv4Network): boolean => a.base === b.base && a.prefix === b.prefix;
const isDefaultOrHalf = (network: Ipv4Network): boolean => network.prefix <= 1;

type ParsedRoute = Readonly<{ network: Ipv4Network; interfaceName: string }>;

/**
 * Every VPN of this computer, from its interfaces and its routes (pure; DEC-736-03). A full tunnel (the default route,
 * or its two halves, through the VPN) accepts the private ranges minus every subnet of another interface; any other VPN
 * accepts its own network and the private routes through it, minus the same subnets. Those subnets come from the other
 * interfaces' own networks first (always known) and from the routes through them (code review CR-001): a LAN stays
 * refused even when the routes cannot be read (`readIpv4Routes` answers `[]` on a failure or a timeout).
 */
export const describeVpns = (entries: readonly InterfaceAddress[], routes: readonly Ipv4Route[]): HostVpn[] => {
  const parsed: ParsedRoute[] = routes.flatMap((route) => {
    const network = parseIpv4Network(route.destination);
    return network ? [{ network, interfaceName: route.interfaceName }] : [];
  });
  const interfaceNetworks: ParsedRoute[] = entries.flatMap((entry) => {
    const network = entry.cidr ? parseIpv4Network(entry.cidr) : null;
    return network && !isDefaultOrHalf(network) ? [{ network, interfaceName: entry.interfaceName }] : [];
  });
  const seen = new Set<string>();
  return entries.filter(isVpnInterfaceAddress).flatMap((entry) => {
    if (seen.has(entry.interfaceName)) return [];
    seen.add(entry.interfaceName);
    return [describeVpn(entry, parsed, interfaceNetworks)];
  });
};

const describeVpn = (entry: InterfaceAddress, routes: readonly ParsedRoute[], interfaceNetworks: readonly ParsedRoute[]): HostVpn => {
  const address = ipv4ToNumber(entry.address)!;
  const prefix = Number(entry.cidr?.split("/")[1] ?? 32);
  const own = routes.filter((route) => route.interfaceName === entry.interfaceName).map((route) => route.network);
  const fullTunnel = own.some((network) => same(network, DEFAULT_ROUTE))
    || (own.some((network) => same(network, LOWER_HALF)) && own.some((network) => same(network, UPPER_HALF)));
  const ownNetwork = Number.isInteger(prefix) && prefix < 32 ? ipv4Network(address, prefix) : null;
  // The private networks routed through the VPN, other than this computer's own address on it.
  const routedPrivate = own.filter((network) => !isDefaultOrHalf(network) && !(network.prefix === 32 && network.base === address))
    .flatMap(privatePartOf);
  const wider = routedPrivate.filter((network) => network.prefix < 32);
  const range = ownNetwork ?? (wider.length === 1 ? wider[0]! : null);
  const holes = [...interfaceNetworks, ...routes]
    .filter((route) => route.interfaceName !== entry.interfaceName && !isDefaultOrHalf(route.network)).map((route) => route.network);
  const candidates = fullTunnel ? [...PRIVATE_IPV4_NETWORKS] : [...(ownNetwork ? privatePartOf(ownNetwork) : []), ...routedPrivate];
  // A subnet of another interface (its own network, or routed through it) never comes back through the VPN, even inside a routed one.
  const accepted = minimalIpv4Networks(candidates.flatMap((network) => subtractIpv4Networks(network, holes)));
  return Object.freeze({
    interface: entry.interfaceName,
    address: entry.address,
    range: range ? formatIpv4Network(range) : null,
    acceptedRanges: Object.freeze(accepted.map(formatIpv4Network)),
  });
};

/** How long one reading of the VPNs is reused: the card, the list and admission ask in bursts. */
const VPN_FACTS_REUSE_MS = 2_000;
let lastReading: Readonly<{ at: number; vpns: Promise<HostVpn[]> }> | null = null;

/**
 * The VPNs this computer is connected to now (read-only: its interfaces, then its routes when it has a VPN). The one
 * owner of "which VPNs this computer is on" (autobyteus-736); a container sees only its own interfaces and is never
 * asked (the provider is not offered there).
 */
export const readHostVpns = (now: number = Date.now()): Promise<HostVpn[]> => {
  if (lastReading && now - lastReading.at < VPN_FACTS_REUSE_MS) return lastReading.vpns;
  const vpns = (async () => {
    const entries = flattenNetworkInterfaces(os.networkInterfaces());
    if (!entries.some(isVpnInterfaceAddress)) return [];
    return describeVpns(entries, await readIpv4Routes());
  })();
  lastReading = Object.freeze({ at: now, vpns });
  vpns.catch(() => { if (lastReading?.vpns === vpns) lastReading = null; });
  return vpns;
};
