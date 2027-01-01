import { promises as dns } from "node:dns";
import { isIP } from "node:net";
import type { VaultSharing } from "../secret-management/sharing/vault-sharing.js";
import { NodeAccessGate } from "../api/security/node-access-gate.js";
import { getNodeBrowserAccess } from "../api/security/node-browser-access.js";
import { OpenSocketRegistry } from "../api/security/open-socket-registry.js";
import { McpGatewayAccessGate } from "../mcp-gateway/mcp-gateway-access.js";
import { mcpGatewayAddresses, type McpGatewayAddressList } from "../mcp-gateway/mcp-gateway-addresses.js";
import { McpGatewayTokenService } from "../mcp-gateway/mcp-gateway-token-service.js";
import { getMemoryHubCredentialService } from "../memory-sync/hub/memory-hub-credential-service.js";
import { launchCredential } from "../node-access/launch-credential-intake.js";
import { AccessCodeService, type ReachableAddresses } from "../node-access/services/access-code-service.js";
import { LocalControlSocket } from "../node-access/services/local-control-socket.js";
import { NetworkAdmission, type LocalNetworkAnswer } from "../node-access/services/network-admission.js";
import { NodeCredentialResolver } from "../node-access/services/node-credential-resolver.js";
import { OwnerCredentialService, type LaunchControllerFacts } from "../node-access/services/owner-credential-service.js";
import { readComputerName } from "../remote-access/services/computer-name.js";
import { SetupCodeService } from "../node-access/services/setup-code-service.js";
import { OwnerCredentialStore } from "../node-access/stores/owner-credential-store.js";
import { getNodeNetworkService } from "../remote-access/services/node-network-service.js";
import { PhoneCredentialVerifier } from "../remote-access/services/phone-credential-verifier.js";
import type { RemoteCollaborationServices } from "../remote-collaboration/remote-collaboration-services.js";
import { getNodeIdentityService } from "../remote-access/services/node-identity-service.js";
import type { PhonePagePassReader } from "../node-access/domain/credential-verification.js";
import type { NodeCertificate } from "../node-https/node-certificate.js";
import { getServerAddressCandidateService } from "../server-addressing/server-address-candidate-service.js";
import { hostPort, listensOn, type ListenAddress } from "../server-addressing/listen-address.js";
import type { ServerAddressCandidate } from "../server-addressing/server-address-candidate-types.js";
import { runsInContainer } from "../server-addressing/runs-in-container.js";
import { HeadlessVpnStart } from "../private-network/headless-vpn-start.js";
import { processPairingPrivateNetwork, processVpnInUseAddress } from "./private-network-composition.js";

/** What the choice of this node's addresses reads; the composition gives the process's own. */
export type ReachableAddressFacts = Readonly<{
  /** This node's private-network address while joined. */
  privateAddress(): Promise<string | null>;
  runsInContainer(): boolean;
  /** This node's address on the VPN Your VPN uses. */
  vpnAddress(): Promise<string | null>;
  /** This computer's addresses as `server-addressing` lists them, for its own Tailscale one. */
  candidates(): readonly Pick<ServerAddressCandidate, "kind" | "baseUrl">[];
  /** This computer's local-network IPv4 addresses, best first; bridges and tunnels are not among them. */
  localAddresses(): Promise<readonly string[]>;
  /** Whether connections from the local network that address is on are admitted (NA-3). */
  acceptsNetworkOf(localAddress: string): Promise<boolean>;
}>;

/**
 * Where another computer reaches this node, for an access code (pairing-contract §6). The default address is its
 * private-network address while joined (the program hands those callers over itself, whatever the node listens on),
 * else an address the node really listens on: on the VPN Your VPN uses (autobyteus-736 SCN-005), on the computer's own
 * Tailscale, or on its local network. The others are the local-network addresses it listens on and accepts connections
 * for (autobyteus-944). In a container (where the launcher knows where it published the node), or without a known
 * listen address, only the private-network address is known; a node listening on loopback only has no other.
 */
export const reachableAddressesFor = (listen: ListenAddress | null, facts: ReachableAddressFacts) =>
  async (): Promise<ReachableAddresses | null> => {
    const privateAddress = await facts.privateAddress().catch(() => null);
    if (facts.runsInContainer() || !listen) return privateAddress ? { address: privateAddress, otherAddresses: [] } : null;
    const urlOf = (host: string) => `http://${hostPort(host, listen.port)}`;
    const listened = (await facts.localAddresses()).filter((host) => listensOn(listen.host, host));
    const accepted = await Promise.all(listened.map((host) => facts.acceptsNetworkOf(host)));
    const local = listened.filter((_, index) => accepted[index]).map(urlOf);
    const vpn = async (): Promise<string | null> => {
      const host = await facts.vpnAddress();
      return host && listensOn(listen.host, host) ? urlOf(host) : null;
    };
    const tailnet = (): string | null => {
      const host = facts.candidates().filter((candidate) => candidate.kind === "tailnet_like")
        .map((candidate) => hostOf(candidate.baseUrl)).find((found) => found !== null && listensOn(listen.host, found));
      return host ? urlOf(host) : null;
    };
    const address = privateAddress ?? await vpn() ?? tailnet() ?? local[0] ?? null;
    return address ? { address, otherAddresses: local.filter((other) => other !== address) } : null;
  };

const hostOf = (baseUrl: string): string | null => {
  try {
    const host = new URL(baseUrl).hostname;
    return host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  } catch {
    return null;
  }
};

/** How long a host name may take to be looked up for `localNetworkOf`. */
const NAME_LOOKUP_TIMEOUT_MS = 2_000;

/** The IPv4 address this computer would connect to for `name`; `null` when it is not found in time. */
const lookupIpv4 = (name: string): Promise<string | null> => Promise.race([
  dns.lookup(name, { family: 4 }).then(({ address }) => address, () => null),
  new Promise<null>((resolve) => { setTimeout(() => resolve(null), NAME_LOOKUP_TIMEOUT_MS).unref(); }),
]);

/**
 * `localNetworkOf` for an address as a node entry or a person writes it, a URL or `host[:port]` (autobyteus-944): the
 * host, a name looked up first, asked of network admission. `none` when there is no host or the name is not found.
 */
export const localNetworkOfAddress = (
  admission: Pick<NetworkAdmission, "localNetworkOf">,
  lookup: (name: string) => Promise<string | null> = lookupIpv4,
) => async (value: string): Promise<LocalNetworkAnswer> => {
  const host = hostOf(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `http://${value}`);
  const address = host && (isIP(host) ? host : await lookup(host));
  return address ? admission.localNetworkOf(address) : "none";
};

/** When this process started: "since" of the launch credential only for a node with no identity creation time. */
const PROCESS_STARTED_AT = new Date(Date.now() - process.uptime() * 1000).toISOString();

/**
 * The launch credential in "Controlled by" (autobyteus-661 REQ-022, the Solution Designer's choice (a)): this node's
 * name, since this node's identity was created (its stored `createdAt`), so it does not move at each app start.
 */
const launchController = async (): Promise<LaunchControllerFacts> => ({
  desktopName: await readComputerName(),
  since: (await getNodeIdentityService().getCreatedAt().catch(() => null)) ?? PROCESS_STARTED_AT,
});

export type NodeAccess = Readonly<{
  gate: NodeAccessGate;
  ownerCredentials: OwnerCredentialService;
  setupCodes: SetupCodeService;
  /** autobyteus-661: access codes (a setup code with this node's ID and reachable address). */
  accessCodes: AccessCodeService;
  /** autobyteus-944: whether an address is on a local network of this node, and whether it admits from there. */
  localNetworkOf(address: string): Promise<LocalNetworkAnswer>;
  /** autobyteus-661 REQ-022: the launch credential as "Controlled by" lists it. */
  launchController(): Promise<LaunchControllerFacts>;
  mcpGatewayTokens: McpGatewayTokenService;
  mcpGatewayAccess: McpGatewayAccessGate;
  /** autobyteus-916: the https addresses the MCP gateway panel offers other nodes, for a window at this address. */
  mcpGatewayAddresses(windowAddress: string): Promise<McpGatewayAddressList>;
  /** Closes the local control socket, stops the admission refresh and waits for the last-seen writes in progress. */
  close(): Promise<void>;
}>;

/**
 * Builds and starts the node's access model (node access model §2, design DS-001): the credential verifier of each
 * area (owner, phone, memory sync source, peer) behind one resolver, network admission, the gate with its open-socket
 * registry subscribed to every area's revocations, setup codes with the local control socket, and the MCP gateway's
 * token. Started: the admission refresh runs and the local control socket listens; a failed start closes both.
 */
export const startNodeAccess = async (input: Readonly<{
  appDataDir: string;
  remoteCollaboration: Pick<RemoteCollaborationServices, "peers" | "peerRequestVerifier">;
  /** Where the node's HTTP server listens; an access code's address must be one it listens on (autobyteus-661). */
  listen?: ListenAddress | null;
  /** The process's application page tokens: they read a phone page pass on application page routes (autobyteus-781). */
  pageTokens: PhonePagePassReader;
  applicationInstall: ConstructorParameters<typeof LocalControlSocket>[3];
  vaultSharing: VaultSharing;
  /** The node's certificate, the one its https port answers with. */
  certificate: Pick<NodeCertificate, "ensure">;
  /** The node's extensions: the control socket's `vpn-start` installs and starts the node's own VPN through them. */
  extensions: ConstructorParameters<typeof HeadlessVpnStart>[0]["extensions"];
}>): Promise<NodeAccess> => {
  const config = { getAppDataDir: () => input.appDataDir };
  const ownerCredentials = new OwnerCredentialService(new OwnerCredentialStore(config), launchCredential());
  const phoneCredentials = new PhoneCredentialVerifier();
  const memorySyncSourceCredentials = getMemoryHubCredentialService();
  const admission = new NetworkAdmission(getNodeNetworkService(), getNodeBrowserAccess().allowedClientNetworks);
  const resolver = new NodeCredentialResolver(
    [ownerCredentials, phoneCredentials, memorySyncSourceCredentials, input.vaultSharing],
    input.remoteCollaboration.peerRequestVerifier,
    { passes: input.pageTokens, devices: phoneCredentials },
  );
  const gate = new NodeAccessGate(admission, resolver, new OpenSocketRegistry(), [
    ownerCredentials,
    phoneCredentials,
    memorySyncSourceCredentials,
    input.vaultSharing,
    input.remoteCollaboration.peers,
  ]);
  const setupCodes = new SetupCodeService(ownerCredentials);
  const accessCodes = new AccessCodeService({ setupCodes, ownNodeId: () => getNodeIdentityService().getNodeId(),
    reachableAddresses: reachableAddressesFor(input.listen ?? null, {
      privateAddress: () => processPairingPrivateNetwork.ownAddress(),
      runsInContainer,
      vpnAddress: processVpnInUseAddress,
      candidates: () => getServerAddressCandidateService().listCandidates(),
      localAddresses: () => getNodeNetworkService().localAddresses(),
      acceptsNetworkOf: (localAddress) => admission.acceptsNetworkOf(localAddress),
    }) });
  const localControlSocket = new LocalControlSocket(input.appDataDir, accessCodes, new HeadlessVpnStart({ extensions: input.extensions }), input.applicationInstall);
  const mcpGatewayTokens = new McpGatewayTokenService(config);
  const close = async (): Promise<void> => {
    admission.stop();
    await localControlSocket.close();
    await Promise.all([ownerCredentials.settled(), phoneCredentials.settled()]);
  };
  try {
    admission.start();
    await localControlSocket.start();
  } catch (error) {
    await close();
    throw error;
  }
  return Object.freeze({
    gate,
    ownerCredentials,
    setupCodes,
    accessCodes,
    localNetworkOf: localNetworkOfAddress(admission),
    launchController,
    mcpGatewayTokens,
    mcpGatewayAccess: new McpGatewayAccessGate(admission, mcpGatewayTokens),
    mcpGatewayAddresses: (windowAddress) => mcpGatewayAddresses({
      certificate: input.certificate,
      network: () => getNodeNetworkService().getNodeNetwork(),
      acceptsNetworkOf: (localAddress) => admission.acceptsNetworkOf(localAddress),
      listen: input.listen ?? null,
      dockerArrivesAsThisComputer: process.platform === "darwin",
    }, windowAddress),
    close,
  });
};
