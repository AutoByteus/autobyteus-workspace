import { ipv4NetworkContains, ipv4ToNumber, numberToIpv4, parseIpv4Network } from "../remote-access/services/ipv4-networks.js";

/** The ports AutoByteus nodes listen on by default (the desktop's node, then a server's): only these are asked (UIS-004). */
export const VPN_SCAN_PORTS: readonly number[] = Object.freeze([29695, 8000]);
/** How long one address and port may take to answer "who are you" (autobyteus-736 evidence 06: 254 addresses in ~1.6 s). */
export const VPN_SCAN_TIMEOUT_MS = 1_500;
/** At most this many questions at once: a /24 on both ports is asked in one round. */
export const VPN_SCAN_CONCURRENCY = 512;
/** The widest range that is looked through (REQ-004): a /24 or smaller. */
export const VPN_SCAN_WIDEST_PREFIX = 24;

/** A node that answered on the VPN: who it is and where ("{name} at {address}"). */
export type FoundOnVpn = Readonly<{ nodeId: string; name: string; address: string }>;

const mapLimited = async <T, R>(items: readonly T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> => {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await work(items[index]!);
    }
  }));
  return results;
};

/** Every host address of `range` (without its network and broadcast addresses below /31) but `own`; none above /24. */
export const vpnScanAddresses = (range: string, own: string | null): string[] => {
  const network = parseIpv4Network(range);
  if (!network || network.prefix < VPN_SCAN_WIDEST_PREFIX) return [];
  const size = 2 ** (32 - network.prefix);
  const first = network.prefix >= 31 ? 0 : 1;
  const last = network.prefix >= 31 ? size - 1 : size - 2;
  const ownNumber = own ? ipv4ToNumber(own) : null;
  const addresses: string[] = [];
  for (let offset = first; offset <= last; offset += 1) {
    const address = (network.base + offset) >>> 0;
    if (address !== ownNumber && ipv4NetworkContains(network, address)) addresses.push(numberToIpv4(address));
  }
  return addresses;
};

/**
 * "Found on your VPN" (autobyteus-736 DS-3, REQ-004): asks every address of the VPN's range (a /24 or smaller) on the
 * known ports who answers there (`POST /rest/remote/info`, directly over the computer's VPN, bounded), on a click. Only
 * nodes visible on their VPN answer, with their name and node ID; a node that answers on both ports is listed once, at
 * the first port.
 */
export class VpnScanner {
  constructor(private readonly dependencies: Readonly<{
    /** `PeerClient.fetchNodeInfo` without a network machine: directly at the address. */
    info: Readonly<{ fetchNodeInfo(address: string, on: null, timeoutMs: number): Promise<Readonly<{ nodeId: string; name: string }> | null> }>;
    timeoutMs?: number;
  }>) {}

  async scan(range: string, own: string | null): Promise<readonly FoundOnVpn[]> {
    const targets = vpnScanAddresses(range, own).flatMap((host) => VPN_SCAN_PORTS.map((port) => `http://${host}:${port}`));
    const answers = await mapLimited(targets, VPN_SCAN_CONCURRENCY, (address) =>
      this.dependencies.info.fetchNodeInfo(address, null, this.dependencies.timeoutMs ?? VPN_SCAN_TIMEOUT_MS).catch(() => null)
        .then((answer) => (answer ? { ...answer, address } : null)));
    const seen = new Set<string>();
    return Object.freeze(answers.flatMap((answer) => {
      if (!answer || seen.has(answer.nodeId)) return [];
      seen.add(answer.nodeId);
      return [Object.freeze(answer)];
    }));
  }
}
