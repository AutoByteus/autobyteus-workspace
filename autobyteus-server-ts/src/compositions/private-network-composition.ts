import type http from "node:http";
import type { AddressInfo } from "node:net";
import type { PrivateNetworkContext } from "../extensions/server-parts/server-part-host.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";
import { FoundNodes } from "../private-network/found-nodes.js";
import { LocalNetworkAnnouncer } from "../private-network/local-network-announcer.js";
import { LocalNetworkBrowser } from "../private-network/local-network-browser.js";
import { NodeInfoResponder } from "../private-network/node-info-responder.js";
import { NodeVisibility } from "../private-network/node-visibility.js";
import { PrivateNetworkListener } from "../private-network/private-network-listener.js";
import { PrivateNetworkRole, PrivateNetworkUnavailableError, privateNetworkAddressOf, type PrivateNetworkRelay } from "../private-network/private-network-role.js";
import type { NetworkProviderLookup } from "../remote-collaboration/channel/peer-connector.js";
import type { PairingPrivateNetwork } from "../remote-collaboration/pairing/peer-pairing.js";
import { readComputerName } from "../remote-access/services/computer-name.js";
import { getNodeIdentityService } from "../remote-access/services/node-identity-service.js";
import { getNodeNetworkService } from "../remote-access/services/node-network-service.js";
import { getServerSettingsService } from "../services/server-settings-service.js";

export type PrivateNetwork = Readonly<{
  listener: PrivateNetworkListener;
  visibility: NodeVisibility;
  info: NodeInfoResponder;
  /** The `private-network` role: the extension that is on and provides it, resolved at each call. */
  role: PrivateNetworkRole;
  /** The Nodes tab's Found lists (private and local network). */
  found: FoundNodes;
  /** "Visible on my local network": the DNS-SD announcement that follows the switch. */
  announcer: LocalNetworkAnnouncer;
  httpServer(): http.Server;
  close(): Promise<void>;
}>;

let processPrivateNetwork: PrivateNetwork | null = null;

/**
 * What the extension that provides `private-network` receives as `ctx.privateNetwork`: where its program hands
 * connections over, and the node's port. Both `null` until the node composed its private network and listens.
 */
export const currentPrivateNetworkContext = (): PrivateNetworkContext => {
  const address = processPrivateNetwork?.httpServer().address();
  return Object.freeze({
    callerSocketPath: processPrivateNetwork?.listener.socketPath() ?? null,
    nodePort: address && typeof address === "object" ? (address as AddressInfo).port : null,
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
});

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
});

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
  extensions: Pick<ExtensionManager, "enabledProvider" | "callAction" | "list">;
  /** The node's peers (left out of Found) and its outbound client (asks a private address who answers there). */
  remoteCollaboration: Readonly<{ peers: ConstructorParameters<typeof FoundNodes>[0]["peers"]; client: ConstructorParameters<typeof FoundNodes>[0]["info"] }>;
}>): Promise<PrivateNetwork> => {
  const role = new PrivateNetworkRole({ extensions: input.extensions });
  const listener = new PrivateNetworkListener({ dataDir: input.dataDir, httpServer: input.httpServer, providerId: () => role.providerId() });
  await listener.start();
  const localNetworkAllowed = async () => (await getNodeNetworkService().readAdmissionFacts()).localNetwork?.allowed === true;
  const ownNodeId = () => getNodeIdentityService().getNodeId();
  let announcer: LocalNetworkAnnouncer | null = null;
  const visibility = new NodeVisibility({ settings: getServerSettingsService(), localNetworkAllowed, changed: () => void announcer?.sync() });
  announcer = new LocalNetworkAnnouncer({
    visibility, localNetworkAllowed, ownNodeId, ownName: () => readComputerName(),
    port: () => { const address = input.httpServer().address(); return address && typeof address === "object" ? address.port : null; },
  });
  const announcing = announcer;
  const resync = setInterval(() => void announcing.sync(), 60_000);
  resync.unref();
  const onListening = () => void announcing.sync();
  input.httpServer().on("listening", onListening);
  if (input.httpServer().listening) onListening();
  const browser = new LocalNetworkBrowser();
  const info = new NodeInfoResponder({ visibility, ownNodeId, ownName: () => readComputerName() });
  const composed: PrivateNetwork = Object.freeze({
    listener, visibility, info, role, httpServer: input.httpServer, announcer: announcing,
    found: new FoundNodes({ role, info: input.remoteCollaboration.client, peers: input.remoteCollaboration.peers, ownNodeId, localNetwork: browser }),
    close: async () => {
      if (processPrivateNetwork === composed) processPrivateNetwork = null;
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
