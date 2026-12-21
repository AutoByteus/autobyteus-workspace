import type { FastifyRequest } from "fastify";
import type { ClientIdentity } from "../../node-access/domain/client-identity.js";
import type { ClientRevocationSource } from "../../node-access/domain/credential-verification.js";
import type { NetworkAdmissionCheck } from "../../node-access/domain/network-admission-facts.js";
import { NODE_ACCESS_REFUSALS, type NodeAccessRefusal } from "../../node-access/domain/node-access-refusal.js";
import type { CredentialRequest, NodeCredentialResolver } from "../../node-access/services/node-credential-resolver.js";
import { privateNetworkCallerOf, type PrivateNetworkCaller } from "../../private-network/private-network-listener.js";
import { isApplicationPageRoute } from "./application-page-origin.js";
import { nodeTlsTransport } from "../../node-https/node-https-port.js";
import { isSharedVaultRead, routeAccessFor } from "./node-route-permissions.js";
import type { ClosableSocket, OpenSocketRegistry } from "./open-socket-registry.js";

/** The browser WebSocket credential's query key (the phone; browsers cannot set headers on a WebSocket). */
export const WEBSOCKET_ACCESS_TOKEN_QUERY_KEY = "access_token";

export type GateDecision =
  /** `identity` is `null` on an exempt endpoint and on a tool endpoint (its own token decides). */
  | Readonly<{ ok: true; identity: ClientIdentity | null }>
  | Readonly<{ ok: false; refusal: NodeAccessRefusal }>;

const isWebSocketUpgrade = (request: FastifyRequest): boolean =>
  String(request.headers.upgrade ?? "").toLowerCase() === "websocket";

const pathOf = (url: string): string => url.split("?", 1)[0] || "/";

const readWebSocketQueryCredential = (request: FastifyRequest): string | null => {
  const query = request.url.includes("?") ? request.url.slice(request.url.indexOf("?") + 1) : "";
  return new URLSearchParams(query).get(WEBSOCKET_ACCESS_TOKEN_QUERY_KEY)?.trim() || null;
};

/**
 * The application page path of a request that matched an application page route (its params are set before `onRequest`),
 * otherwise `null`: only there may the page token be a phone page pass (autobyteus-781, DS-003).
 */
const readApplicationPage = (request: FastifyRequest): CredentialRequest["applicationPage"] => {
  if (!isApplicationPageRoute(request.routeOptions.url)) return null;
  const { applicationId, pageToken } = (request.params ?? {}) as { applicationId?: unknown; pageToken?: unknown };
  return typeof applicationId === "string" && typeof pageToken === "string" ? { applicationId, pageToken } : null;
};

/**
 * The node's request gate after its Host and Origin rules (node access model §2, design DS-001): network admission,
 * then the client identity from the request's one credential, then the route permission for that kind of client.
 * The only place that decides whether a request may run; handlers read the identity it sets.
 */
export class NodeAccessGate {
  constructor(
    private readonly admission: NetworkAdmissionCheck,
    private readonly resolver: NodeCredentialResolver,
    readonly openSockets: OpenSocketRegistry,
    revocationSources: readonly ClientRevocationSource[],
  ) {
    revocationSources.forEach((source) => source.onClientRevoked((revocation) => openSockets.close(revocation)));
  }

  async decide(request: FastifyRequest): Promise<GateDecision> {
    const socket = request.raw.socket;
    // autobyteus-661 REQ-003: a connection the network program handed over carries its caller; it is a private-network
    // connection (admitted as such, never as this computer), and a peer's request on it must come from its machine.
    const caller = privateNetworkCallerOf(socket);
    const upgrade = isWebSocketUpgrade(request);
    const route = request.routeOptions.url ?? pathOf(request.url);
    const shared = !upgrade && isSharedVaultRead(request.method, route);
    // NA-3: only the two registered reads over *our own* TLS skip network admission.
    // Forwarded HTTPS must pass the same admission check as every other request.
    const direct = shared && request.routeOptions.url && nodeTlsTransport(socket);
    if (!direct && !(await this.admission.admits({ clientAddress: socket?.remoteAddress, localAddress: socket?.localAddress, privateNetwork: caller !== null }))) {
      return { ok: false, refusal: NODE_ACCESS_REFUSALS.networkRefused };
    }

    if (shared && !direct && request.headers["x-forwarded-proto"] !== "https") {
      return { ok: false, refusal: NODE_ACCESS_REFUSALS.routeNotPermitted };
    }
    const access = routeAccessFor({
      method: request.method,
      route,
      isWebSocketUpgrade: upgrade,
    });
    if (access.kind !== "clients") {
      return { ok: true, identity: null };
    }

    const verification = await this.resolver.identify({
      method: request.method,
      pathWithQuery: request.url,
      headers: request.headers,
      webSocketQueryCredential: upgrade ? readWebSocketQueryCredential(request) : null,
      applicationPage: readApplicationPage(request),
      privateNetworkCaller: caller ? { provider: caller.provider, machine: caller.machine, account: caller.account } : null,
    });
    if (!verification.ok) {
      return verification;
    }
    const { identity } = verification;
    if (!access.permitted.has(identity.kind)) {
      const refusal = upgrade && identity.kind === "phone"
        ? NODE_ACCESS_REFUSALS.phoneRouteRefused
        : NODE_ACCESS_REFUSALS.routeNotPermitted;
      return { ok: false, refusal };
    }
    return { ok: true, identity };
  }
}

type AdmittedRequest = Readonly<{ identity: ClientIdentity; openSockets: OpenSocketRegistry }>;

const admittedRequests = new WeakMap<object, AdmittedRequest>();
const webSocketRefusals = new WeakMap<object, NodeAccessRefusal>();

/** Records the identity the gate established for the request, and where its sockets register. */
export const admitRequest = (request: FastifyRequest, identity: ClientIdentity, openSockets: OpenSocketRegistry): void => {
  admittedRequests.set(request.raw, Object.freeze({ identity, openSockets }));
};

/**
 * The private network's caller of this request (its machine, account and address), or `null` for a connection that
 * did not come over the private network (autobyteus-661). Routes read it here, never from a header.
 */
export const getPrivateNetworkCaller = (request: FastifyRequest): PrivateNetworkCaller | null =>
  privateNetworkCallerOf(request.raw.socket);

/** The client identity the gate established for this request; `null` on an exempt or tool endpoint. */
export const getClientIdentity = (request: FastifyRequest): ClientIdentity | null =>
  admittedRequests.get(request.raw)?.identity ?? null;

/**
 * Registers a socket accepted on this upgrade request under its client identity, so a revocation closes it (NA-11);
 * the returned function removes it. Used by the gated `/ws/*` wrapper, GraphQL subscriptions and the peer
 * run-observation socket.
 */
export const registerOpenSocket = (request: FastifyRequest, socket: ClosableSocket): (() => void) => {
  const admitted = admittedRequests.get(request.raw);
  return admitted ? admitted.openSockets.register(admitted.identity, socket) : () => undefined;
};

/** A refused upgrade of a gated `/ws/*` route, which its WebSocket wrapper closes with the close code (design M-3). */
export const getWebSocketRefusal = (request: FastifyRequest): NodeAccessRefusal | null => webSocketRefusals.get(request.raw) ?? null;

export const setWebSocketRefusal = (request: FastifyRequest, refusal: NodeAccessRefusal): void => {
  webSocketRefusals.set(request.raw, refusal);
};
