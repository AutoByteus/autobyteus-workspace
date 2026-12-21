import type { ClientIdentity, ClientKind } from "./client-identity.js";
import type { NodeAccessRefusal } from "./node-access-refusal.js";

/**
 * The contracts between the gate and the areas that own a credential kind (owner, phone, memory sync source, peer).
 * Each area implements its verifier from memory (no file I/O per request, QR-002) and publishes its revocations.
 */

export type CredentialVerification =
  | Readonly<{ ok: true; identity: ClientIdentity }>
  | Readonly<{ ok: false; refusal: NodeAccessRefusal }>;

/** Verifies a bearer credential of one kind (by its prefix). */
export type BearerCredentialVerifier = Readonly<{
  /** The credential prefix this verifier owns (`own_`, `mra_`, `mhub_`, `vak_`). */
  prefix: string;
  verify(credential: string): CredentialVerification | Promise<CredentialVerification>;
}>;

/**
 * Reads a phone page pass (autobyteus-781): the page-path segment that names the paired phone on one application's page
 * routes. Answers the phone's device ID when `pageToken` is that application's pass for it, otherwise `null`.
 */
export type PhonePagePassReader = Readonly<{
  readPhonePass(applicationId: string, pageToken: string): string | null;
}>;

/** Whether a paired phone, by its device ID, may use the node now: paired, not revoked, Phone Access on. */
export type PhoneDeviceVerifier = Readonly<{
  verifyDevice(deviceId: string): Promise<CredentialVerification>;
}>;

/** A signed peer request as the gate sees it before its body is read. */
export type PeerSignedRequest = Readonly<{
  method: string;
  /** Path with query, as sent (`request.url`). */
  pathWithQuery: string;
  headers: Readonly<Record<string, string | string[] | undefined>>;
  /**
   * The machine and account the network program proved for a connection that arrived over the private network
   * (autobyteus-661 REQ-003), and the provider extension whose network it arrived on (stamped by the node, autobyteus-737);
   * absent or `null` for any other connection. A peer record's `provider` and `machine` must match it (§5).
   */
  privateNetworkCaller?: Readonly<{ provider: string; machine: string; account: string | null }> | null;
}>;

/** Verifies a peer request's signature headers; the body hash it signed is checked by the gate as the body arrives. */
export type PeerRequestVerifier = Readonly<{
  /** Whether the request carries peer signature headers at all. */
  isSigned(request: PeerSignedRequest): boolean;
  verify(request: PeerSignedRequest): CredentialVerification | Promise<CredentialVerification>;
}>;

/**
 * A revocation an area publishes after its own write: every open socket of the matching clients closes with the
 * refusal (NA-11). `id: null` means every client of that kind (Phone Access turned off).
 */
export type ClientRevocation = Readonly<{
  kind: ClientKind;
  id: string | null;
  refusal: NodeAccessRefusal;
}>;

export type ClientRevocationListener = (revocation: ClientRevocation) => void;

/** An area that publishes revocations; the composition root subscribes the gate. */
export type ClientRevocationSource = Readonly<{
  onClientRevoked(listener: ClientRevocationListener): () => void;
}>;

/**
 * The peer request headers (NA-9; autobyteus-661 contract §5). Every request a node sends its peer carries all six;
 * the signature is Ed25519 with the sender's node key over both node IDs, the timestamp (ms), the nonce, the method,
 * the path with query and the body hash. The gate checks the received body against `PEER_BODY_SHA256_HEADER` before
 * any handler runs.
 */
export const PEER_FROM_HEADER = "x-autobyteus-peer-from";
export const PEER_TO_HEADER = "x-autobyteus-peer-to";
export const PEER_TIMESTAMP_HEADER = "x-autobyteus-peer-timestamp";
export const PEER_NONCE_HEADER = "x-autobyteus-peer-nonce";
export const PEER_BODY_SHA256_HEADER = "x-autobyteus-peer-body-sha256";
export const PEER_SIGNATURE_HEADER = "x-autobyteus-peer-signature";
