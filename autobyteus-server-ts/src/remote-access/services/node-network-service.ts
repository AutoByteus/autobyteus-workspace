import { promises as dns } from "node:dns";
import { EventEmitter } from "node:events";
import os from "node:os";
import type {
  NetworkAdmissionFacts,
  NetworkAdmissionFactsSource,
} from "../../node-access/domain/network-admission-facts.js";
import { appConfigProvider } from "../../config/app-config-provider.js";
import { runsInContainer } from "../../server-addressing/runs-in-container.js";
import {
  RemoteAccessError,
  THIS_COMPUTER_NETWORK_ID,
  type NodeNetwork,
  type TailscaleServeStatus,
} from "../domain/models.js";
import {
  getAllowedLocalNetworkStore,
  type AllowedLocalNetworkStore,
} from "../stores/allowed-local-network-store.js";
import { readComputerName } from "./computer-name.js";
import { localNetworkIdFor, readDefaultRoute, type DefaultRoute } from "./default-route.js";
import {
  classifyInterfaces,
  flattenNetworkInterfaces,
  listTailscaleRangeAddresses,
  tailscaleRangeAddressesOf,
  type ClassifiedInterfaces,
  type InterfaceAddress,
} from "./network-interface-classifier.js";
import { isPhoneUnreachableLocalOnlyHost } from "./pairing-url-policy.js";
import { readTailscaleServeStatus } from "./tailscale-serve-status.js";
import { normalizeNodeBaseUrl } from "../../server-addressing/url-normalization.js";

const NETWORK_ID_PATTERN = /^(?:gw_[0-9a-f]{16}|this-computer)$/;

/**
 * autobyteus-736 C-3: the VPN the routed network provider in use accepts connections from (`null`: none in use), asked
 * when admission reads its facts; set by the private network's composition.
 */
type VpnAdmissionSource = () => Promise<Readonly<{ acceptedRanges: readonly string[] }> | null>;

/** The facts this service reads from the computer; replaced in tests. */
export type NodeNetworkFactsSource = {
  runsInContainer(): boolean;
  /** The Windows app's WSL networking mode, or `null` outside it: read once here for the network report, admission and the classifier. */
  wslNetworking(): NodeNetwork["wslNetworking"];
  configuredBaseUrl(): string;
  networkInterfaces(): InterfaceAddress[];
  reverseLookup(address: string): Promise<string | null>;
  defaultRoute(): Promise<DefaultRoute>;
  computerName(): Promise<string>;
  tailscaleServeStatus(): Promise<TailscaleServeStatus>;
};

const reverseLookupWithShortTimeout = async (address: string): Promise<string | null> => {
  const resolver = new dns.Resolver({ timeout: 1000, tries: 1 });
  try {
    const names = await resolver.reverse(address);
    return names[0] ?? null;
  } catch {
    return null;
  }
};

/** The start script's `AUTOBYTEUS_WSL_NETWORKING`: `mirrored` or `nat`; any other value (or none) is not a WSL mode. */
export const parseWslNetworking = (value: string | undefined): NodeNetwork["wslNetworking"] =>
  value === "mirrored" || value === "nat" ? value : null;

const systemFactsSource: NodeNetworkFactsSource = {
  runsInContainer,
  wslNetworking: () => parseWslNetworking(process.env.AUTOBYTEUS_WSL_NETWORKING),
  configuredBaseUrl: () => appConfigProvider.config.getBaseUrl(),
  networkInterfaces: () => flattenNetworkInterfaces(os.networkInterfaces()),
  reverseLookup: reverseLookupWithShortTimeout,
  defaultRoute: () => readDefaultRoute(),
  computerName: () => readComputerName(),
  tailscaleServeStatus: () => readTailscaleServeStatus(),
};

/** The configured base URL, unless it is one a phone can never reach (loopback, `localhost`, `host.docker.internal`). */
const phoneReachableConfiguredBaseUrl = (raw: string): string | null => {
  try {
    const normalized = normalizeNodeBaseUrl(raw);
    return isPhoneUnreachableLocalOnlyHost(new URL(normalized).hostname) ? null : normalized;
  } catch {
    return null;
  }
};

/** Every address of the interface that carries this computer's Tailscale IPv4 address, in the Tailscale ranges. */
const tailscaleInterfaceAddresses = (entries: InterfaceAddress[], tailscaleAddress: string): string[] => {
  const interfaceName = entries.find((entry) => entry.address === tailscaleAddress)?.interfaceName;
  return interfaceName === undefined ? [] : tailscaleRangeAddressesOf(entries, interfaceName);
};

type ComputerInterfaces = Readonly<{
  entries: InterfaceAddress[];
  classified: ClassifiedInterfaces;
  localNetworkId: string;
}>;

/**
 * This computer's network facts as one node sees them, and the local networks the owner allowed phones on; also the
 * facts network admission matches client addresses against (NA-3).
 * It runs one Tailscale command, read-only (`serve status --json`, through its facts source), and changes nothing
 * on the network.
 */
export class NodeNetworkService implements NetworkAdmissionFactsSource {
  private readonly events = new EventEmitter();
  private vpnAdmission: VpnAdmissionSource | null = null;

  constructor(
    private readonly facts: NodeNetworkFactsSource = systemFactsSource,
    private readonly allowedStore: AllowedLocalNetworkStore = getAllowedLocalNetworkStore(),
  ) {}

  async getNodeNetwork(): Promise<NodeNetwork> {
    const configuredBaseUrl = phoneReachableConfiguredBaseUrl(this.facts.configuredBaseUrl());
    const computerName = await this.facts.computerName();

    if (this.facts.runsInContainer()) {
      // A container sees only its own interfaces; the desktop composes ways from the host's facts.
      return {
        computerName,
        runsInContainer: true,
        wslNetworking: null,
        configuredBaseUrl,
        tailscale: null,
        vpnAddresses: [],
        localNetwork: {
          networkId: THIS_COMPUTER_NETWORK_ID,
          addresses: [],
          allowed: await this.allowedStore.isAllowed(THIS_COMPUTER_NETWORK_ID),
        },
      };
    }

    // Only the active mode inside our Linux is authoritative. NAT addresses are not reachable from a phone.
    const mode = this.facts.wslNetworking();
    if (mode === "nat") {
      return {
        computerName, runsInContainer: false, wslNetworking: "nat", configuredBaseUrl: null,
        localNetwork: null, tailscale: null, vpnAddresses: [],
      };
    }
    const { classified, localNetworkId } = await this.readComputerInterfaces();
    let localNetwork: NodeNetwork["localNetwork"] = null;
    if (classified.localAddresses.length > 0) {
      localNetwork = {
        networkId: localNetworkId,
        addresses: classified.localAddresses,
        allowed: await this.allowedStore.isAllowed(localNetworkId),
      };
    }

    return {
      computerName,
      runsInContainer: false,
      wslNetworking: mode === "mirrored" ? mode : null,
      configuredBaseUrl,
      tailscale: classified.tailscale,
      vpnAddresses: classified.vpnAddresses,
      localNetwork,
    };
  }

  /**
   * The IPv4 addresses other computers on this computer's local network use, best first (bridges and tunnels left out);
   * none in a container. What an access code names and the node announces (autobyteus-944).
   */
  async localAddresses(): Promise<readonly string[]> {
    return (await this.getNodeNetwork()).localNetwork?.addresses ?? [];
  }

  /** PFU-004 (REQ-004…007): this computer's Tailscale Serve configuration, read-only. A container cannot see the
   * host's Tailscale state, so it answers `unreadable` without running anything (D-4 treats that as a safe default). */
  async getTailscaleServe(): Promise<TailscaleServeStatus> {
    if (this.facts.runsInContainer()) {
      return { status: "unreadable" };
    }
    return this.facts.tailscaleServeStatus();
  }

  async readAdmissionFacts(): Promise<NetworkAdmissionFacts> {
    if (this.facts.runsInContainer()) {
      return { runsInContainer: true, tailscaleAddresses: [], localNetwork: null, vpnNetwork: null };
    }
    const [{ entries, classified, localNetworkId }, vpnNetwork] = await Promise.all([
      this.readComputerInterfaces(),
      // A routed provider that cannot answer now accepts nothing (fail closed); the rest of the facts still count.
      this.vpnAdmission ? this.vpnAdmission().catch(() => null) : Promise.resolve(null),
    ]);
    return {
      runsInContainer: false,
      tailscaleAddresses: classified.tailscale ? tailscaleInterfaceAddresses(entries, classified.tailscale.address) : [],
      localNetwork: classified.localSubnets.length > 0
        ? { subnets: classified.localSubnets, allowed: await this.allowedStore.isAllowed(localNetworkId) }
        : null,
      vpnNetwork,
    };
  }

  /** autobyteus-736: where the routed provider's VPN comes from (the private network's composition sets it once). */
  setVpnAdmissionSource(source: VpnAdmissionSource | null): void {
    this.vpnAdmission = source;
  }

  /** The facts changed (a routed provider used or stopped using its VPN; a provider switch): admission reads them again now. */
  admissionFactsChanged(): void {
    this.events.emit("admissionFactsChanged");
  }

  onAdmissionFactsChanged(listener: () => void): () => void {
    this.events.on("admissionFactsChanged", listener);
    return () => this.events.off("admissionFactsChanged", listener);
  }

  async setLocalNetworkAllowed(networkId: string, allowed: boolean): Promise<void> {
    if (!NETWORK_ID_PATTERN.test(networkId)) {
      throw new RemoteAccessError("REMOTE_ACCESS_NETWORK_ID_INVALID", "Unknown local network ID.", 400);
    }
    await this.allowedStore.setAllowed(networkId, allowed);
    this.admissionFactsChanged();
  }

  private async readComputerInterfaces(): Promise<ComputerInterfaces> {
    const entries = this.facts.networkInterfaces();
    const wslNetworking = this.facts.wslNetworking() === "mirrored" ? "mirrored" : null;
    const rangeAddresses = listTailscaleRangeAddresses(entries, wslNetworking);
    const [defaultRoute, reverseNameList] = await Promise.all([
      this.facts.defaultRoute(),
      Promise.all(rangeAddresses.map((address) => this.facts.reverseLookup(address))),
    ]);
    const reverseNames = new Map(rangeAddresses.map((address, index) => [address, reverseNameList[index] ?? null]));
    const classified = classifyInterfaces({
      entries,
      reverseNames,
      wslNetworking,
      defaultRouteInterfaceName: defaultRoute.interfaceName,
    });
    return { entries, classified, localNetworkId: localNetworkIdFor(defaultRoute.gatewayHardwareAddress) };
  }
}

let singleton: NodeNetworkService | null = null;

export const getNodeNetworkService = (): NodeNetworkService => {
  singleton ??= new NodeNetworkService();
  return singleton;
};
