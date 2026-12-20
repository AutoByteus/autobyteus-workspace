import { parseIpv4Address } from "../../server-addressing/ip-address-ranges.js";

/**
 * IPv4 networks as numbers (autobyteus-736, the VPN facts): parsing `a.b.c.d/n`, containment, and the two set
 * operations the accepted ranges need (keep only the private part; take out the subnets routed elsewhere).
 */
export type Ipv4Network = Readonly<{ base: number; prefix: number }>;

const MASKS = Array.from({ length: 33 }, (_, prefix) => (prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0));

const toNumber = (octets: readonly number[]): number => ((octets[0]! << 24) | (octets[1]! << 16) | (octets[2]! << 8) | octets[3]!) >>> 0;

/** The address `a.b.c.d` as a number; `null` when it is not one. */
export const ipv4ToNumber = (address: string): number | null => {
  const octets = parseIpv4Address(address);
  return octets ? toNumber(octets) : null;
};

export const numberToIpv4 = (value: number): string => [24, 16, 8, 0].map((shift) => (value >>> shift) & 0xff).join(".");

/** The network `address/prefix` (any host address in it); `null` when it is not an IPv4 network. */
export const parseIpv4Network = (value: string): Ipv4Network | null => {
  const [address = "", prefixText, extra] = value.trim().split("/");
  if (extra !== undefined || prefixText === undefined || !/^\d{1,2}$/.test(prefixText)) return null;
  const prefix = Number(prefixText);
  const number = ipv4ToNumber(address);
  return number === null || prefix > 32 ? null : ipv4Network(number, prefix);
};

export const ipv4Network = (address: number, prefix: number): Ipv4Network =>
  Object.freeze({ base: (address & MASKS[prefix]!) >>> 0, prefix });

export const formatIpv4Network = (network: Ipv4Network): string => `${numberToIpv4(network.base)}/${network.prefix}`;

export const ipv4NetworkContains = (network: Ipv4Network, address: number): boolean =>
  ((address & MASKS[network.prefix]!) >>> 0) === network.base;

/** Whether `inner` lies wholly inside `outer`. */
export const ipv4NetworkCovers = (outer: Ipv4Network, inner: Ipv4Network): boolean =>
  outer.prefix <= inner.prefix && ipv4NetworkContains(outer, inner.base);

/** RFC 1918: the only ranges a VPN's accepted ranges may lie in. */
export const PRIVATE_IPV4_NETWORKS: readonly Ipv4Network[] = Object.freeze(["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"]
  .map((value) => parseIpv4Network(value)!));

/** The part of `network` inside the private ranges (one network, several, or none). */
export const privatePartOf = (network: Ipv4Network): Ipv4Network[] => PRIVATE_IPV4_NETWORKS.flatMap((privateNetwork) => {
  if (ipv4NetworkCovers(privateNetwork, network)) return [network];
  if (ipv4NetworkCovers(network, privateNetwork)) return [privateNetwork];
  return [];
});

/** `network` without every one of `holes`: the smallest list of networks that covers exactly what is left. */
export const subtractIpv4Networks = (network: Ipv4Network, holes: readonly Ipv4Network[]): Ipv4Network[] => {
  const inside = holes.filter((hole) => ipv4NetworkCovers(network, hole) || ipv4NetworkCovers(hole, network));
  if (inside.some((hole) => ipv4NetworkCovers(hole, network))) return [];
  if (!inside.length) return [network];
  const half = network.prefix + 1;
  const lower = ipv4Network(network.base, half);
  const upper = ipv4Network((network.base | (1 << (31 - network.prefix))) >>> 0, half);
  return [...subtractIpv4Networks(lower, inside), ...subtractIpv4Networks(upper, inside)];
};

/** Each network once, without any that another one of the list already covers, in address order. */
export const minimalIpv4Networks = (networks: readonly Ipv4Network[]): Ipv4Network[] => {
  const sorted = [...networks].sort((a, b) => a.base - b.base || a.prefix - b.prefix);
  return sorted.filter((network, index) => !sorted.some((other, otherIndex) => otherIndex !== index
    && ipv4NetworkCovers(other, network) && (other.prefix < network.prefix || otherIndex < index)));
};
