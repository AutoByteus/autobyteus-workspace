import { isIP } from "node:net";
import { TAILSCALE_NETWORKS, createIpNetworkSet } from "../../node-access/domain/ip-network.js";
import {
  isIpv4LinkLocal,
  isIpv4Private,
  isIpv4TailscaleRange,
  parseIpv4Address,
} from "../../server-addressing/ip-address-ranges.js";

/** One IPv4 or IPv6 address of one interface, as `os.networkInterfaces()` reports it. */
export type InterfaceAddress = {
  interfaceName: string;
  address: string;
  family: string;
  internal: boolean;
  /** `00:00:00:00:00:00` when the interface has no hardware address (a tunnel). */
  mac: string;
  /** `address/prefix`, or `null` when the OS reports no prefix length. */
  cidr: string | null;
};

export type ClassifiedInterfaces = {
  tailscale: { address: string; dnsName: string | null } | null;
  vpnAddresses: string[];
  /** Default-route interface's address first, then OS order. */
  localAddresses: string[];
  /** The local addresses' subnets (`address/prefix`), for network admission. */
  localSubnets: string[];
};

/** Bridges, virtual machines, containers and Apple peer-to-peer links: never a way a phone reaches this computer. */
const EXCLUDED_INTERFACE_PREFIXES = [
  "docker",
  "br-",
  "veth",
  "virbr",
  "vmnet",
  "vmenet",
  "vboxnet",
  "vnic",
  "lxcbr",
  "lxdbr",
  "incusbr",
  "cni",
  "flannel",
  "bridge",
  "awdl",
  "llw",
  "anpi",
];

const TAILSCALE_DNS_SUFFIX = ".ts.net";
const NO_HARDWARE_ADDRESS = "00:00:00:00:00:00";

const hasHardwareAddress = (entry: InterfaceAddress): boolean =>
  Boolean(entry.mac) && entry.mac !== NO_HARDWARE_ADDRESS;

/** The Windows app's WSL networking mode when it is `mirrored`; `null` everywhere else (`nat`, macOS, Linux, Docker). */
export type MirroredWsl = "mirrored" | null;

/**
 * Whether a `100.64/10` address may be Tailscale's at all: one without a hardware address (a tunnel), or, only in the
 * Windows app's mirrored WSL, a single address (`/32`, as Tailscale assigns) with one: there Windows' Tailscale
 * adapter, a tunnel on Windows, shows up as an `ethN` with a hardware address. Anywhere else a hardware address means
 * the network the interface is joined to (carrier-grade NAT, a Wi-Fi) supplies the reverse names and router
 * advertisements the marks are read from, so no mark is read: the address is excluded. A `cidr` of `null` is not `/32`.
 */
const isTailscaleCandidate = (entry: InterfaceAddress, wslNetworking: MirroredWsl): boolean =>
  !hasHardwareAddress(entry) || (wslNetworking === "mirrored" && entry.cidr?.endsWith("/32") === true);

const isExcludedInterfaceName = (name: string): boolean => {
  const lower = name.toLowerCase();
  return EXCLUDED_INTERFACE_PREFIXES.some((prefix) => lower.startsWith(prefix));
};

const isTailscaleDnsName = (name: string | null | undefined): name is string =>
  Boolean(name) && name!.toLowerCase().replace(/\.$/, "").endsWith(TAILSCALE_DNS_SUFFIX);

/** IPv4 addresses that may be considered at all (rule 1 minus the range rules): not internal, link-local or on an excluded interface. */
const isConsidered = (entry: InterfaceAddress): boolean =>
  entry.family === "IPv4"
  && !entry.internal
  && !isExcludedInterfaceName(entry.interfaceName)
  && parseIpv4Address(entry.address) !== null
  && !isIpv4LinkLocal(parseIpv4Address(entry.address)!);

/**
 * A VPN address (rule 3): a considered, private IPv4 address of an interface without a hardware address. Tailscale's
 * `100.64/10` addresses are not private, so they are never one. The VPN facts (`vpn-facts.ts`) take each VPN's address
 * from this rule.
 */
export const isVpnInterfaceAddress = (entry: InterfaceAddress): boolean =>
  isConsidered(entry) && !hasHardwareAddress(entry) && isIpv4Private(parseIpv4Address(entry.address)!);

const tailscaleNetworks = createIpNetworkSet(TAILSCALE_NETWORKS);

/**
 * The addresses of one interface that lie in Tailscale's own ranges (`TAILSCALE_NETWORKS`: its IPv4 and IPv6 ranges),
 * without a `%zone` suffix, in OS order. The one check of "this interface carries Tailscale's addresses": the
 * classifier uses it as a mark, the node's admission facts as the addresses to admit.
 */
export const tailscaleRangeAddressesOf = (entries: InterfaceAddress[], interfaceName: string): string[] =>
  entries
    .filter((entry) => entry.interfaceName === interfaceName && (entry.family === "IPv4" || entry.family === "IPv6"))
    .map((entry) => ({ address: entry.address.split("%", 1)[0] ?? entry.address, family: entry.family === "IPv6" ? "ipv6" as const : "ipv4" as const }))
    .filter((entry) => tailscaleNetworks.contains(entry.address, entry.family))
    .map((entry) => entry.address);

/**
 * Every considered `100.64/10` address that may be Tailscale's (`isTailscaleCandidate`): the ones whose reverse name can
 * confirm it. The caller looks each up once and passes the names to `classifyInterfaces`.
 */
export const listTailscaleRangeAddresses = (entries: InterfaceAddress[], wslNetworking: MirroredWsl): string[] =>
  entries
    .filter((entry) => isConsidered(entry) && isIpv4TailscaleRange(parseIpv4Address(entry.address)!) && isTailscaleCandidate(entry, wslNetworking))
    .map((entry) => entry.address);

/**
 * Classifies this computer's IPv4 addresses (IPv6 is never offered):
 * 1. excluded: internal, link-local, public, excluded interface names, a `100.64/10` address with a hardware address
 *    unless it is a mirrored-WSL `/32` Tailscale candidate that a mark confirms (carrier-grade NAT, a network's own
 *    lease: no mark is read from it);
 * 2. Tailscale: a `100.64/10` candidate (`isTailscaleCandidate`), confirmed by any one mark: a `tailscale*` interface,
 *    a Tailscale IPv6 address on the same interface, or a `.ts.net` reverse name (the first confirmed address wins);
 * 3. VPN: private with no hardware address;
 * 4. local network: private with a hardware address, plus unconfirmed `100.64/10` addresses without one.
 */
export const classifyInterfaces = (input: {
  entries: InterfaceAddress[];
  reverseNames: ReadonlyMap<string, string | null>;
  /** The same mode `listTailscaleRangeAddresses` got: the two must agree on which addresses are candidates. */
  wslNetworking: MirroredWsl;
  defaultRouteInterfaceName: string | null;
}): ClassifiedInterfaces => {
  let tailscale: ClassifiedInterfaces["tailscale"] = null;
  const vpnAddresses: string[] = [];
  const localEntries: InterfaceAddress[] = [];

  for (const entry of input.entries) {
    if (!isConsidered(entry)) {
      continue;
    }
    const octets = parseIpv4Address(entry.address)!;
    if (isIpv4TailscaleRange(octets)) {
      if (!isTailscaleCandidate(entry, input.wslNetworking)) {
        continue;
      }
      const reverseName = input.reverseNames.get(entry.address) ?? null;
      const confirmed = isTailscaleDnsName(reverseName)
        || entry.interfaceName.toLowerCase().startsWith("tailscale")
        || tailscaleRangeAddressesOf(input.entries, entry.interfaceName).some((address) => isIP(address) === 6);
      if (confirmed) {
        tailscale ??= {
          address: entry.address,
          dnsName: isTailscaleDnsName(reverseName) ? reverseName.toLowerCase().replace(/\.$/, "") : null,
        };
      } else if (!hasHardwareAddress(entry)) {
        localEntries.push(entry);
      }
      continue;
    }
    if (isVpnInterfaceAddress(entry)) {
      vpnAddresses.push(entry.address);
    } else if (isIpv4Private(octets)) {
      localEntries.push(entry);
    }
  }

  const defaultRouteFirst = [
    ...localEntries.filter((entry) => entry.interfaceName === input.defaultRouteInterfaceName),
    ...localEntries.filter((entry) => entry.interfaceName !== input.defaultRouteInterfaceName),
  ];
  return {
    tailscale,
    vpnAddresses: unique(vpnAddresses),
    localAddresses: unique(defaultRouteFirst.map((entry) => entry.address)),
    localSubnets: unique(defaultRouteFirst.map((entry) => entry.cidr).filter((cidr): cidr is string => Boolean(cidr))),
  };
};

const unique = (values: string[]): string[] => [...new Set(values)];

/** Flattens `os.networkInterfaces()` into one list, in OS order. */
export const flattenNetworkInterfaces = (
  interfaces: NodeJS.Dict<Array<{ address: string; family: string | number; internal: boolean; mac: string; cidr: string | null }>>,
): InterfaceAddress[] =>
  Object.entries(interfaces).flatMap(([interfaceName, addresses]) =>
    (addresses ?? []).map((info) => ({
      interfaceName,
      address: info.address,
      family: info.family === 4 ? "IPv4" : info.family === 6 ? "IPv6" : String(info.family),
      internal: info.internal,
      mac: info.mac,
      cidr: info.cidr ?? null,
    })),
  );
