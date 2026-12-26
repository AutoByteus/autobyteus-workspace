import type http from "node:http";
import type { AddressInfo } from "node:net";
import type { PrivateNetworkAccess, PrivateNetworkHost } from "../extensions/server-parts/server-part-host.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";
import { FoundNodes } from "../private-network/found-nodes.js";
import { LocalNetworkAnnouncer } from "../private-network/local-network-announcer.js";
import { LocalNetworkBrowser } from "../private-network/local-network-browser.js";
import { NodeInfoResponder } from "../private-network/node-info-responder.js";
import { NodeVisibility } from "../private-network/node-visibility.js";
import { PrivateNetworkPhones } from "../private-network/private-network-phones.js";
import { PrivateNetworkListener } from "../private-network/private-network-listener.js";
import { PrivateNetworkRole, PrivateNetworkUnavailableError, privateNetworkAddressOf, type PrivateNetworkRelay } from "../private-network/private-network-role.js";
import { ProviderSwitch } from "../private-network/provider-switch.js";
import { VpnScanner } from "../private-network/vpn-scanner.js";
import { normalizeClientAddress } from "../node-access/domain/client-address.js";
import { createIpNetworkSet, parseIpNetwork, type IpNetwork } from "../node-access/domain/ip-network.js";
import type { PeerDirectory } from "../remote-collaboration/settings/peer-directory.js";
import type { PeerClient } from "../remote-collaboration/channel/peer-client.js";
import { readHostVpns } from "../remote-access/services/vpn-facts.js";
import { runsInContainer } from "../server-addressing/runs-in-container.js";
import type { NetworkProviderLookup } from "../remote-collaboration/channel/peer-connector.js";
import type { PairingPrivateNetwork } from "../remote-collaboration/pairing/peer-pairing.js";
import { readComputerName } from "../remote-access/services/computer-name.js";
import { getNodeIdentityService } from "../remote-access/services/node-identity-service.js";
import { getNodeNetworkService } from "../remote-access/services/node-network-service.js";
import { getPairedDeviceService } from "../remote-access/services/paired-device-service.js";
import { getRemoteAccessPairingService } from "../remote-access/services/remote-access-pairing-service.js";
import { getRemoteAccessSettingsService } from "../remote-access/services/remote-access-settings-service.js";
import { THIS_COMPUTER_NETWORK_ID } from "../remote-access/domain/models.js";
import { getServerSettingsService } from "../services/server-settings-service.js";

export type PrivateNetwork = Readonly<{
  listener: PrivateNetworkListener;
  visibility: NodeVisibility;
  info: NodeInfoResponder;
  /** The `private-network` role: the extension that is on and provides it, resolved at each call. */
  role: PrivateNetworkRole;
  /** The Nodes tab's Found lists (private and local network). */
  found: FoundNodes;
  /** autobyteus-736 C-6: the one place that turns one network provider off and another on. */
  providerSwitch: ProviderSwitch;
  /** autobyteus-945: the phones of an owner-run network whose server is this computer. */
  phones: PrivateNetworkPhones;
  /** "Visible on my local network": the DNS-SD announcement that follows the switch. */
  announcer: LocalNetworkAnnouncer;
  httpServer(): http.Server;
  close(): Promise<void>;
}>;

let processPrivateNetwork: PrivateNetwork | null = null;

/** The computer as the network provider hears of it (contract 6 `host()`). */
const readPrivateNetworkHost = async (): Promise<PrivateNetworkHost> => {
  const network = await getNodeNetworkService().getNodeNetwork();
  const local = network.runsInContainer ? null : network.localNetwork;
  const address = local?.addresses[0];
  return Object.freeze({
    name: network.computerName,
    runsInContainer: network.runsInContainer,
    // Only the Windows app's node runs in WSL; other devices usually cannot reach it there.
    inWindowsApp: network.wslNetworking !== null,
    // A network that cannot be told apart from another (its gateway could not be read) is unknown, never "this computer".
    localNetwork: local && address
      ? Object.freeze({ id: local.networkId === THIS_COMPUTER_NETWORK_ID ? "" : local.networkId, address }) : null,
  });
};

const composedNetwork = (): PrivateNetwork => {
  if (!processPrivateNetwork) throw new Error("The node is still starting: its private network is not ready yet.");
  return processPrivateNetwork;
};

/**
 * What the extension that provides `private-network` receives as `ctx.privateNetwork`: where its program hands
 * connections over, and the node's port, both `null` until the node composed its private network and listens; the
 * computer it runs on, where a removed device and an added phone are told, and which phones are connected. Those reject
 * until then, and the part asks again.
 */
export const currentPrivateNetworkContext = (): PrivateNetworkAccess => {
  const address = processPrivateNetwork?.httpServer().address();
  return Object.freeze({
    callerSocketPath: processPrivateNetwork?.listener.socketPath() ?? null,
    nodePort: address && typeof address === "object" ? (address as AddressInfo).port : null,
    host: async () => { composedNetwork(); return readPrivateNetworkHost(); },
    deviceRemoved: async (provider: string, device: string) => composedNetwork().phones.removed(provider, device),
    phoneAdded: async (provider: string, device: string) => composedNetwork().phones.added(provider, device),
    connectedPhones: async (provider: string) => composedNetwork().phones.connectedPhones(provider),
  });
};

/**
 * This node's network relay (role action `relay`), for the peer connector, which is composed before the private network
 * and reads it at use. Without a composed private network: "No private network is set up".
 */
export const processNetworkRelay = (): Promise<PrivateNetworkRelay> => processPrivateNetwork
  ? processPrivateNetwork.role.relay()
  : Promise.reject(new PrivateNetworkUnavailableError("PRIVATE_NETWORK_NOT_SET_UP", "No private network is set up on this node."));

/** Which network provider is on and how a provider is named, for the peer connector (read at use). */
export const processNetworkProvider: NetworkProviderLookup = Object.freeze({
  providerId: async () => processPrivateNetwork?.role.providerId() ?? null,
  providerName: async (id: string) => processPrivateNetwork?.role.providerName(id) ?? id,
  kindOf: async (id: string) => processPrivateNetwork?.role.kindOf(id) ?? null,
});

/** Whether an address (a client's, or a peer URL's host) lies inside the VPN the routed provider in use accepts. */
const insideVpnInUse = async (role: PrivateNetworkRole, address: string): Promise<string | null> => {
  const client = normalizeClientAddress(address);
  const inUse = client?.family === "ipv4" ? await role.vpnInUse().catch(() => null) : null;
  if (!client || !inUse) return null;
  const networks = inUse.acceptedRanges.map(parseIpNetwork).filter((network): network is IpNetwork => network !== null);
  return createIpNetworkSet(networks).contains(client.normalized, client.family) ? inUse.provider : null;
};

const hostOf = (url: string): string | null => {
  try { return new URL(url).hostname; } catch { return null; }
};

/** This node's private network as pairing reads it (read at use: it is composed after remote collaboration). */
export const processPairingPrivateNetwork: PairingPrivateNetwork = Object.freeze({
  providerId: async () => processPrivateNetwork?.role.providerId() ?? null,
  ownAddress: async () => processPrivateNetwork?.role.ownAddress() ?? null,
  machineAccount: async (machine: string) => {
    if (!processPrivateNetwork) return undefined;
    const found = await processPrivateNetwork.role.machine(machine);
    return found ? found.account : undefined;
  },
  machineOnline: async (machine: string) => {
    if (!processPrivateNetwork) return undefined;
    const found = await processPrivateNetwork.role.machine(machine);
    return found ? found.online : undefined;
  },
  machineAddress: async (machine: string) => {
    if (!processPrivateNetwork) return undefined;
    const found = await processPrivateNetwork.role.machine(machine);
    return found ? privateNetworkAddressOf(found.ip) : undefined;
  },
  routedProviderFor: async (address: string) => {
    const host = hostOf(address);
    return processPrivateNetwork && host ? insideVpnInUse(processPrivateNetwork.role, host) : null;
  },
});

/** autobyteus-736: this node's address on the VPN the routed provider in use uses; `null` when none is in use. */
export const processVpnInUseAddress = async (): Promise<string | null> =>
  (await processPrivateNetwork?.role.vpnInUse().catch(() => null))?.address ?? null;

/** The process's private network, for the GraphQL resolvers (framework edge); it throws where none is composed. */
export const getProcessPrivateNetwork = (): PrivateNetwork => {
  if (!processPrivateNetwork) throw new Error("The private network is not available on this server.");
  return processPrivateNetwork;
};

/**
 * autobyteus-661 (design DS-2, DS-3, DS-8; § Ownership `src/private-network/`): the node's end of the private network,
 * its visibility, the Found lists and the local network announcement. The caller socket opens with the server, so the
 * network extension's program can hand connections over as soon as it starts. The announcement follows the
 * switch from the moment the server listens, at every change and once a minute (the local network's own setting may
 * change meanwhile). All of it closes with the server.
 */
export const composePrivateNetwork = async (input: Readonly<{
  dataDir: string;
  httpServer(): http.Server;
  extensions: Pick<ExtensionManager, "enabledProvider" | "callAction" | "list" | "installedDescription" | "setEnabled" | "onRemoved">;
  /** The node's peers (left out of Found; a switch names those paired over the old provider) and its outbound client. */
  remoteCollaboration: Readonly<{ peers: Pick<PeerDirectory, "list">; client: Pick<PeerClient, "fetchNodeInfo"> }>;
}>): Promise<PrivateNetwork> => {
  const network = getNodeNetworkService();
  const changed = () => network.admissionFactsChanged();
  const role = new PrivateNetworkRole({ extensions: input.extensions, hostVpns: () => readHostVpns(), runsInContainer, changed });
  const listener = new PrivateNetworkListener({ dataDir: input.dataDir, httpServer: input.httpServer, providerId: () => role.providerId() });
  await listener.start();
  const localNetworkAllowed = async () => (await getNodeNetworkService().readAdmissionFacts()).localNetwork?.allowed === true;
  const ownNodeId = () => getNodeIdentityService().getNodeId();
  let announcer: LocalNetworkAnnouncer | null = null;
  const visibility = new NodeVisibility({ settings: getServerSettingsService(), localNetworkAllowed,
    ownerRunNetworkOn: async () => (await role.ownerRunProvider()) !== null, changed: () => void announcer?.sync() });
  announcer = new LocalNetworkAnnouncer({
    visibility, localNetworkAllowed, ownNodeId, ownName: () => readComputerName(),
    localAddresses: () => getNodeNetworkService().localAddresses(),
    port: () => { const address = input.httpServer().address(); return address && typeof address === "object" ? address.port : null; },
  });
  const announcing = announcer;
  const resync = setInterval(() => void announcing.sync(), 60_000);
  resync.unref();
  const onListening = () => void announcing.sync();
  input.httpServer().on("listening", onListening);
  if (input.httpServer().listening) onListening();
  const browser = new LocalNetworkBrowser();
  const info = new NodeInfoResponder({ visibility, ownNodeId, ownName: () => readComputerName(),
    onVpnInUse: async (clientAddress) => (await insideVpnInUse(role, clientAddress)) !== null });
  const providerSwitch = new ProviderSwitch({ extensions: input.extensions, role, peers: input.remoteCollaboration.peers, visibility, changed });
  // REQ-008: removing the routed provider that was on stops using its VPN (its choice goes with its folder) and turns
  // visibility off. Removing an owner-run network puts its own switch back to its default.
  const offRemoved = input.extensions.onRemoved(({ description, wasOn }) => {
    if (description.ownerRun) { visibility.resetOwn(); return; }
    if (!wasOn || description.provides !== "private-network" || description.networkKind !== "routed") return;
    visibility.resetShared();
    changed();
  });
  // C-3: admission accepts the VPN in use, and during a switch the old routed provider's VPN (the hold).
  network.setVpnAdmissionSource(async () => {
    const inUse = await role.vpnInUse().catch(() => null);
    const ranges = [...(providerSwitch.heldRanges() ?? []), ...(inUse?.acceptedRanges ?? [])];
    return ranges.length ? Object.freeze({ acceptedRanges: Object.freeze([...new Set(ranges)]) }) : null;
  });
  const phones = new PrivateNetworkPhones({ role, pairing: getRemoteAccessPairingService(), devices: getPairedDeviceService(),
    phoneAccessEnabled: async () => (await getRemoteAccessSettingsService().getSettings()).phoneAccessEnabled,
    ownName: () => readComputerName() });
  const composed: PrivateNetwork = Object.freeze({
    listener, visibility, info, role, providerSwitch, phones, httpServer: input.httpServer, announcer: announcing,
    found: new FoundNodes({ role, info: input.remoteCollaboration.client, peers: input.remoteCollaboration.peers, ownNodeId, localNetwork: browser,
      vpn: new VpnScanner({ info: input.remoteCollaboration.client }) }),
    close: async () => {
      if (processPrivateNetwork === composed) {
        processPrivateNetwork = null;
        network.setVpnAdmissionSource(null);
      }
      offRemoved();
      clearInterval(resync);
      input.httpServer().off("listening", onListening);
      browser.close();
      await announcing.close();
      await listener.close();
    },
  });
  processPrivateNetwork ??= composed;
  return composed;
};
