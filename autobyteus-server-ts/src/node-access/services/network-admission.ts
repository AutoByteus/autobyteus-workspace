import { normalizeClientAddress } from "../domain/client-address.js";
import {
  createIpNetworkSet,
  ipNetworksOverlap,
  parseIpNetwork,
  TAILSCALE_NETWORKS,
  type IpNetwork,
  type IpNetworkSet,
} from "../domain/ip-network.js";
import type {
  ConnectionAddresses,
  NetworkAdmissionCheck,
  NetworkAdmissionFacts,
  NetworkAdmissionFactsSource,
} from "../domain/network-admission-facts.js";

const REFRESH_INTERVAL_MS = 30_000;
const REFUSAL_REFRESH_MIN_INTERVAL_MS = 5_000;

type AdmissionSnapshot = Readonly<{
  runsInContainer: boolean;
  tailscaleAddresses: ReadonlySet<string>;
  allowedLocalNetwork: IpNetworkSet;
  /** The subnets of the local network this computer is on, allowed or not. */
  localSubnets: readonly IpNetwork[];
  localNetworkAllowed: boolean;
  /** autobyteus-736: the private ranges of the routed provider's VPN in use. */
  vpnNetwork: IpNetworkSet;
}>;

const tailscaleNetworks = createIpNetworkSet(TAILSCALE_NETWORKS);

/**
 * An address seen from this computer (autobyteus-944): on none of its local networks (`none`: also this computer itself
 * and any Tailscale address), or on one, where connections from it are admitted (`accepted`) or refused.
 */
export type LocalNetworkAnswer = "none" | "accepted" | "notAccepted";

const EMPTY_SNAPSHOT: AdmissionSnapshot = Object.freeze({
  runsInContainer: false,
  tailscaleAddresses: new Set<string>(),
  allowedLocalNetwork: createIpNetworkSet([]),
  localSubnets: [],
  localNetworkAllowed: false,
  vpnNetwork: createIpNetworkSet([]),
});

const networksOf = (values: readonly string[]): IpNetwork[] =>
  values.map(parseIpNetwork).filter((network): network is IpNetwork => network !== null);

const normalizedAddressSet = (addresses: readonly string[]): ReadonlySet<string> =>
  new Set(addresses.map((address) => normalizeClientAddress(address)?.normalized).filter((value): value is string => Boolean(value)));

const toSnapshot = (facts: NetworkAdmissionFacts): AdmissionSnapshot => ({
  runsInContainer: facts.runsInContainer,
  tailscaleAddresses: normalizedAddressSet(facts.tailscaleAddresses),
  allowedLocalNetwork: createIpNetworkSet(facts.localNetwork?.allowed ? networksOf(facts.localNetwork.subnets) : []),
  localSubnets: networksOf(facts.localNetwork?.subnets ?? []),
  localNetworkAllowed: facts.localNetwork?.allowed === true,
  // Only private IPv4 networks come from the VPN facts; a malformed range is left out (it never widens admission).
  vpnNetwork: createIpNetworkSet(networksOf(facts.vpnNetwork?.acceptedRanges ?? []).filter((network) => network.family === "ipv4" && network.prefix > 0)),
});

/**
 * Network admission (NA-3, NA-4; design M-6, DS-007): whether a connection arrived from a network this node accepts,
 * by its client address. A request is matched against an in-memory snapshot only; the snapshot is read every 30 s,
 * when the owner allows or disallows a local network or a routed provider's VPN changes (autobyteus-736), and when a
 * refused address arrives (at most every 5 s, so a Wi-Fi switch or a VPN coming back is noticed at once).
 */
export class NetworkAdmission implements NetworkAdmissionCheck {
  private snapshot: AdmissionSnapshot | null = null;
  private refreshing: Promise<AdmissionSnapshot> | null = null;
  /** The facts changed while a read was running: that read may be stale, so another follows it. */
  private changedWhileReading = false;
  private lastRefreshAt = 0;
  private timer: NodeJS.Timeout | null = null;
  private readonly unsubscribe: () => void;
  private readonly configuredNetworks: IpNetworkSet;
  private readonly listedNetworks: readonly IpNetwork[];

  constructor(
    private readonly factsSource: NetworkAdmissionFactsSource,
    /** `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`. */
    configuredNetworks: readonly IpNetwork[],
    private readonly now: () => number = Date.now,
  ) {
    this.configuredNetworks = createIpNetworkSet(configuredNetworks);
    this.listedNetworks = configuredNetworks;
    this.unsubscribe = factsSource.onAdmissionFactsChanged(() => {
      if (this.refreshing) this.changedWhileReading = true;
      void this.refresh().catch(() => undefined);
    });
  }

  /** Starts the periodic refresh; `stop` ends it. */
  start(): void {
    this.timer ??= setInterval(() => { void this.refresh().catch(() => undefined); }, REFRESH_INTERVAL_MS);
    this.timer.unref();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.unsubscribe();
  }

  async admits(connection: ConnectionAddresses): Promise<boolean> {
    const snapshot = this.snapshot ?? await this.refresh();
    if (this.matches(snapshot, connection)) return true;
    if (this.now() - this.lastRefreshAt < REFUSAL_REFRESH_MIN_INTERVAL_MS) return false;
    return this.matches(await this.refresh(), connection);
  }

  /**
   * Whether this node accepts computers of the local network that `localAddress`, an address of this computer, is on
   * (autobyteus-916): the owner allowed it, or a network in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` overlaps it (also in
   * part: those computers get in). The facts are read again first. A question only: what is admitted does not change.
   */
  async acceptsNetworkOf(localAddress: string): Promise<boolean> {
    const snapshot = await this.refresh();
    const address = normalizeClientAddress(localAddress);
    if (!address) return false;
    return snapshot.localSubnets
      .filter((subnet) => createIpNetworkSet([subnet]).contains(address.normalized, address.family))
      .some((subnet) => snapshot.localNetworkAllowed ||
        this.listedNetworks.some((listed) => ipNetworksOverlap(listed, subnet)));
  }

  /**
   * Whether `address` is another computer's on a local network this computer is on, and whether it is admitted from
   * there (autobyteus-944). The facts are read again first. A question only: what is admitted does not change.
   */
  async localNetworkOf(address: string): Promise<LocalNetworkAnswer> {
    const snapshot = await this.refresh();
    const client = normalizeClientAddress(address);
    // A tunnel that is not recognized as Tailscale's can be among the local subnets.
    if (!client || tailscaleNetworks.contains(client.normalized, client.family)) return "none";
    const subnets = snapshot.localSubnets.filter((subnet) => createIpNetworkSet([subnet]).contains(client.normalized, client.family));
    // Each local subnet keeps this computer's own address in it: what answers there runs on this computer.
    if (!subnets.length || subnets.some((subnet) => normalizeClientAddress(subnet.address)?.normalized === client.normalized)) return "none";
    return this.matches(snapshot, { clientAddress: client.normalized, localAddress: subnets[0]!.address }) ? "accepted" : "notAccepted";
  }

  private matches(snapshot: AdmissionSnapshot, connection: ConnectionAddresses): boolean {
    // autobyteus-661 REQ-003: the network program proved the caller; the node's private network is its own admission.
    if (connection.privateNetwork) return true;
    const client = normalizeClientAddress(connection.clientAddress);
    if (!client) return false;
    const local = normalizeClientAddress(connection.localAddress)?.normalized;
    // This computer (NA-3, phone-setup-lan-self-admission): loopback, or the client address is this computer's own
    // address, the one the connection arrived at (e.g. Phone Setup checking this computer's Wi-Fi address before the
    // network is allowed). No new party is trusted: a local program, or anything it forwards (NAS-14), already
    // reaches the node as this computer over loopback; a remote device cannot complete a TCP connection with this
    // computer's own address as its source (the reply is delivered locally, not to it).
    if ((client.family === "ipv4" ? client.normalized.startsWith("127.") : client.normalized === "::1") || client.normalized === local) return true;
    if (tailscaleNetworks.contains(client.normalized, client.family)) {
      if (local && snapshot.tailscaleAddresses.has(local)) return true;
    }
    if (snapshot.allowedLocalNetwork.contains(client.normalized, client.family)) return true;
    // autobyteus-736 C-3: the VPN of the routed network provider in use ("Use this network"), without a restart.
    if (snapshot.vpnNetwork.contains(client.normalized, client.family)) return true;
    if (this.configuredNetworks.contains(client.normalized, client.family)) return true;
    return snapshot.runsInContainer;
  }

  private refresh(): Promise<AdmissionSnapshot> {
    this.refreshing ??= this.factsSource.readAdmissionFacts()
      .then((facts) => {
        this.snapshot = toSnapshot(facts);
        return this.snapshot;
      }, (error: unknown) => {
        // Fail closed: the previous snapshot, or only this computer and the configured networks.
        console.warn(`Node access: network facts could not be read: ${String(error)}`);
        this.snapshot ??= EMPTY_SNAPSHOT;
        return this.snapshot;
      })
      .finally(() => {
        this.lastRefreshAt = this.now();
        this.refreshing = null;
        // autobyteus-736: a change raised during the read (a switch's hold set and released) is read again at once.
        if (this.changedWhileReading) {
          this.changedWhileReading = false;
          void this.refresh().catch(() => undefined);
        }
      });
    return this.refreshing;
  }
}
