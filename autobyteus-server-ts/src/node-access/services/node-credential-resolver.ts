import type {
  BearerCredentialVerifier,
  CredentialVerification,
  PeerRequestVerifier,
  PeerSignedRequest,
  PhoneDeviceVerifier,
  PhonePagePassReader,
} from "../domain/credential-verification.js";
import { NODE_ACCESS_REFUSALS } from "../domain/node-access-refusal.js";

/** A request's credential forms, as the gate reads them. */
export type CredentialRequest = PeerSignedRequest & Readonly<{
  /** The browser WebSocket credential (`access_token` query); only an upgrade may carry it. */
  webSocketQueryCredential: string | null;
  /**
   * The application page path the request is under, only when it matched an application page route (autobyteus-781):
   * its page token may be a phone page pass.
   */
  applicationPage: Readonly<{ applicationId: string; pageToken: string }> | null;
}>;

/** The phone page pass form (autobyteus-781): the pass reader and the check that the phone it names may use the node. */
export type PhonePagePassForm = Readonly<{
  passes: PhonePagePassReader;
  devices: PhoneDeviceVerifier;
}>;

const BEARER_PATTERN = /^\s*Bearer\s+(\S+)\s*$/i;

const readBearer = (header: string | string[] | undefined): string | null => {
  const value = Array.isArray(header) ? (header.length === 1 ? header[0] : undefined) : header;
  return value ? BEARER_PATTERN.exec(value)?.[1] ?? null : null;
};

/**
 * Reads the one credential form of a request (a Bearer header, the WebSocket `access_token` query, peer signature
 * headers, or a phone page pass in an application page path) and returns the client identity the verifier of that kind
 * establishes (design DS-001; autobyteus-781 DS-003). A request with none is `NODE_CREDENTIAL_REQUIRED`; with more than
 * one form, or a credential of no known kind, `NODE_CREDENTIAL_INVALID`.
 */
export class NodeCredentialResolver {
  private readonly bearerVerifiers: ReadonlyMap<string, BearerCredentialVerifier>;

  constructor(
    bearerVerifiers: readonly BearerCredentialVerifier[],
    private readonly peerVerifier: PeerRequestVerifier,
    private readonly phonePages: PhonePagePassForm,
  ) {
    this.bearerVerifiers = new Map(bearerVerifiers.map((verifier) => [verifier.prefix, verifier]));
  }

  async identify(request: CredentialRequest): Promise<CredentialVerification> {
    const bearer = readBearer(request.headers.authorization);
    const hasAuthorizationHeader = request.headers.authorization !== undefined;
    const query = request.webSocketQueryCredential;
    const signed = this.peerVerifier.isSigned(request);
    const page = request.applicationPage;
    const passDeviceId = page ? this.phonePages.passes.readPhonePass(page.applicationId, page.pageToken) : null;
    const forms = Number(hasAuthorizationHeader) + Number(query !== null) + Number(signed) + Number(passDeviceId !== null);
    if (forms === 0) {
      return { ok: false, refusal: NODE_ACCESS_REFUSALS.credentialRequired };
    }
    if (forms > 1) {
      return { ok: false, refusal: NODE_ACCESS_REFUSALS.credentialInvalid };
    }
    if (signed) {
      return this.peerVerifier.verify(request);
    }
    if (passDeviceId !== null) {
      return this.phonePages.devices.verifyDevice(passDeviceId);
    }
    const credential = hasAuthorizationHeader ? bearer : query;
    const verifier = credential ? this.verifierFor(credential) : null;
    if (!credential || !verifier) {
      return { ok: false, refusal: NODE_ACCESS_REFUSALS.credentialInvalid };
    }
    return verifier.verify(credential);
  }

  private verifierFor(credential: string): BearerCredentialVerifier | null {
    for (const [prefix, verifier] of this.bearerVerifiers) {
      if (credential.startsWith(prefix)) return verifier;
    }
    return null;
  }
}
