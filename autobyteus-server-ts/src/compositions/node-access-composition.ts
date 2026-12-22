import type { VaultSharing } from "../secret-management/sharing/vault-sharing.js";
import { NodeAccessGate } from "../api/security/node-access-gate.js";
import { getNodeBrowserAccess } from "../api/security/node-browser-access.js";
import { OpenSocketRegistry } from "../api/security/open-socket-registry.js";
import { McpGatewayAccessGate } from "../mcp-gateway/mcp-gateway-access.js";
import { mcpGatewayAddresses, type McpGatewayAddressList } from "../mcp-gateway/mcp-gateway-addresses.js";
import { McpGatewayTokenService } from "../mcp-gateway/mcp-gateway-token-service.js";
import { getMemoryHubCredentialService } from "../memory-sync/hub/memory-hub-credential-service.js";
import { launchCredential } from "../node-access/launch-credential-intake.js";
import { AccessCodeService } from "../node-access/services/access-code-service.js";
import { LocalControlSocket } from "../node-access/services/local-control-socket.js";
import { NetworkAdmission } from "../node-access/services/network-admission.js";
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
import { runsInContainer } from "../server-addressing/runs-in-container.js";
import { processPairingPrivateNetwork, processVpnInUseAddress } from "./private-network-composition.js";

/**
 * Where another computer reaches this node, for an access code (pairing-contract §6): its private-network address
 * while joined (the program hands those callers over itself, whatever the node listens on); otherwise, outside a
 * container (where the launcher knows where it published the node), an address the node really listens on: its address
 * on the VPN Your VPN uses (autobyteus-736 SCN-005), on the computer's own Tailscale, or its local-network address while
 * this node accepts that network (NA-3). A node
 * listening on loopback only, or started without a known listen address, has none.
 */
const reachableAddressFor = (listen: ListenAddress | null) => async (): Promise<string | null> => {
  const privateAddress = await processPairingPrivateNetwork.ownAddress().catch(() => null);
  if (privateAddress) return privateAddress;
  if (runsInContainer() || !listen) return null;
  const vpnAddress = await processVpnInUseAddress();
  if (vpnAddress && listensOn(listen.host, vpnAddress)) return `http://${hostPort(vpnAddress, listen.port)}`;
  const listened = getServerAddressCandidateService().listCandidates()
    .map((candidate) => ({ kind: candidate.kind, host: hostOf(candidate.baseUrl) }))
    .filter((candidate): candidate is { kind: typeof candidate.kind; host: string } =>
      candidate.host !== null && listensOn(listen.host, candidate.host));
  const at = (kind: string): string | null => {
    const found = listened.find((candidate) => candidate.kind === kind);
    return found ? `http://${hostPort(found.host, listen.port)}` : null;
  };
  const tailnet = at("tailnet_like");
  if (tailnet) return tailnet;
  const allowed = (await getNodeNetworkService().readAdmissionFacts()).localNetwork?.allowed === true;
  return allowed ? at("lan") : null;
};

const hostOf = (baseUrl: string): string | null => {
  try {
    const host = new URL(baseUrl).hostname;
    return host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  } catch {
    return null;
  }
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
  vaultSharing: VaultSharing;
  /** The node's certificate, the one its https port answers with. */
  certificate: Pick<NodeCertificate, "ensure">;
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
    reachableAddress: reachableAddressFor(input.listen ?? null) });
  const localControlSocket = new LocalControlSocket(input.appDataDir, accessCodes);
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
