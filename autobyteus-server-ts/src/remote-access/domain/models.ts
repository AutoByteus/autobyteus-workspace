import type { FastifyRequest } from "fastify";

export type RemoteAccessSettings = {
  phoneAccessEnabled: boolean;
  updatedAt: string;
  updatedBy?: "loopback-desktop";
};

/** How a phone reaches a node. */
export const CONNECTION_WAYS = ["company_address", "tailscale", "vpn", "local_network"] as const;
export type ConnectionWay = (typeof CONNECTION_WAYS)[number];

export const isConnectionWay = (value: unknown): value is ConnectionWay =>
  typeof value === "string" && (CONNECTION_WAYS as readonly string[]).includes(value);

/** The network ID used when this computer's local network cannot be recognised. */
export const THIS_COMPUTER_NETWORK_ID = "this-computer";

/** One node's report of the network of the computer it runs on. */
export type NodeNetwork = {
  wslNetworking: "nat" | "mirrored" | null;
  computerName: string;
  runsInContainer: boolean;
  /** `AUTOBYTEUS_SERVER_HOST` unless it is a local-only address. */
  configuredBaseUrl: string | null;
  tailscale: { address: string; dnsName: string | null } | null;
  vpnAddresses: string[];
  /** In a container: network ID `this-computer` and no addresses. `null` only when a computer has no local network. */
  localNetwork: { networkId: string; addresses: string[]; allowed: boolean } | null;
};

/**
 * This computer's Tailscale Serve configuration (PFU-004; REQ-004…006): `read` with every port Serve answers on and,
 * for each, the loopback local port its web root forwards to (`null` for a TCP forward, a path handler, a file/text
 * handler, or a proxy to another host); `unreadable` when the program is missing, refuses, times out, its output
 * cannot be parsed, or the node runs in a container.
 */
export type TailscaleServeStatus =
  | { status: "read"; servedPorts: { port: number; localPort: number | null }[] }
  | { status: "unreadable" };

export type RemoteAccessPairingPayload = {
  version: 1;
  serverBaseUrl: string;
  pairingCode: string;
  expiresAt: string;
  serverName: string;
};

export type RemoteAccessPairingSession = {
  sessionId: string;
  pairingCode: string;
  connectionWay: ConnectionWay;
  serverBaseUrl: string;
  serverName: string;
  expiresAt: string;
  createdAt: string;
  consumedAt?: string;
};

export type CreatePairingSessionResult = {
  /** Opaque ID to discard the session; never the code. */
  sessionId: string;
  payload: RemoteAccessPairingPayload;
  qrText: string;
  mobileUrl: string;
};

/**
 * The device a paired phone is on a private network whose server is this node (autobyteus-945): the network's provider
 * extension, and the device's id there. Removing the device revokes what carries it.
 */
export type PrivateNetworkDeviceRef = Readonly<{ provider: string; device: string }>;

export type PairedDeviceRecord = {
  deviceId: string;
  displayName: string;
  credentialHash: string;
  clientFacingBaseUrl: string;
  connectionWay: ConnectionWay | null;
  createdAt: string;
  lastSeenAt: string | null;
  revokedAt: string | null;
  /** Only on a phone that paired over this node's own private network server; records without it stay valid. */
  privateNetworkDevice?: PrivateNetworkDeviceRef;
};

export type PairedDeviceSummary = {
  deviceId: string;
  displayName: string;
  clientFacingBaseUrl: string;
  connectionWay: ConnectionWay | null;
  createdAt: string;
  lastSeenAt: string | null;
  revokedAt: string | null;
};

export type PairingExchangeResult = {
  device: PairedDeviceSummary;
  credential: string;
  serverBaseUrl: string;
};

/** The codes of `RemoteAccessError`: Phone Access pairing and settings refusals. */
export type RemoteAccessErrorCode =
  | "PHONE_ACCESS_DISABLED"
  | "REMOTE_ACCESS_PAIRING_EXPIRED"
  | "REMOTE_ACCESS_PAIRING_INVALID"
  | "REMOTE_ACCESS_PAIRING_CONSUMED"
  | "REMOTE_ACCESS_PAIRING_URL_INVALID"
  | "REMOTE_ACCESS_PAIRING_URL_LOCAL_ONLY"
  | "REMOTE_ACCESS_PAIRING_HTTP_PRIVATE_REQUIRED"
  | "REMOTE_ACCESS_PAIRING_HTTP_ACK_REQUIRED"
  | "REMOTE_ACCESS_PAIRING_WAY_INVALID"
  | "REMOTE_ACCESS_NETWORK_ID_INVALID";

export type ClientFacingUrlContext = {
  request?: FastifyRequest;
  pairedDeviceClientBaseUrl?: string | null;
  configuredExternalBaseUrl?: string | null;
  localFallbackBaseUrl: string;
};

export type ResolveRestResourceUrlInput = {
  context: ClientFacingUrlContext;
  restPath: string;
  prefer?: "relative" | "absolute";
};

export const REMOTE_ACCESS_MOBILE_CREDENTIAL_PREFIX = "mra_";

export class RemoteAccessError extends Error {
  constructor(
    public readonly code: RemoteAccessErrorCode,
    message: string,
    public readonly statusCode = 401,
  ) {
    super(message);
    this.name = "RemoteAccessError";
  }
}

export const toDeviceSummary = (record: PairedDeviceRecord): PairedDeviceSummary => ({
  deviceId: record.deviceId,
  displayName: record.displayName,
  clientFacingBaseUrl: record.clientFacingBaseUrl,
  connectionWay: record.connectionWay,
  createdAt: record.createdAt,
  lastSeenAt: record.lastSeenAt,
  revokedAt: record.revokedAt,
});
