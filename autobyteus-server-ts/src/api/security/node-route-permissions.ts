import type { ClientKind } from "../../node-access/domain/client-identity.js";
import { PHONE_REST_ROUTES, PHONE_WEBSOCKET_ROUTES } from "./phone-permissions.js";

/**
 * Route permissions (node access model NA-2, NA-6, NA-7): which client kinds may use which endpoint. Deny by default:
 * an endpoint no rule here names is open to the owner, and to a phone only when the phone list names it
 * (`phone-permissions.ts`). GraphQL is one endpoint: which of its operations a phone may run is checked at each root
 * field (`graphql-operation-permissions.ts`).
 */
export type RouteAccess =
  /** Needed before a client holds a credential (NA-6): network admission still applies. */
  | Readonly<{ kind: "exempt" }>
  /** A tool endpoint with its own token (`/mcp/gateway`, NA-12): its own gate checks the token after admission. */
  | Readonly<{ kind: "tool_endpoint" }>
  | Readonly<{ kind: "clients"; permitted: ReadonlySet<ClientKind> }>;

/** A request as the route permissions see it. */
export type RouteRequest = Readonly<{
  method: string;
  /**
   * The registered route pattern the request matched (`/rest/files/:category/:filename`, `/ws/agent/:runId`), or, when it matched none,
   * its path without query. The pattern, not the raw path, decides: a path such as `/rest/files/../health` is the
   * files route, never the exempt health route.
   */
  route: string;
  isWebSocketUpgrade: boolean;
}>;

const EXEMPT: RouteAccess = Object.freeze({ kind: "exempt" });
const TOOL_ENDPOINT: RouteAccess = Object.freeze({ kind: "tool_endpoint" });
const clients = (...permitted: ClientKind[]): RouteAccess => Object.freeze({ kind: "clients", permitted: new Set(permitted) });

const OWNER = clients("owner");
const OWNER_AND_PHONE = clients("owner", "phone");
const PEER = clients("peer");
const VAULT_CLIENT = clients("vault_client");
const MEMORY_SYNC_SOURCE = clients("memory_sync_source");

const EXEMPT_EXCHANGES = new Set([
  "/rest/remote-access/pairing-exchanges",
  "/rest/node-access/setup-exchanges",
  // autobyteus-661 contract §2: the asking node is not a peer yet; a grant or an outstanding request decides. Listed
  // before the `/rest/remote` PEER rule; `pair-confirm` and `unpaired` stay signed peer requests.
  "/rest/remote/pair",
  "/rest/remote/pair-accepted",
  "/rest/remote/pair-rejected",
  // autobyteus-661 contract §2, §4: who this node is, answered only while it is visible on that network.
  "/rest/remote/info",
]);

const isPath = (path: string, prefix: string): boolean => path === prefix || path.startsWith(`${prefix}/`);

export const isSharedVaultRead = (method: string, route: string): boolean =>
  (method === "GET" && route === "/rest/vault/shared/keyrings")
  || (method === "POST" && route === "/rest/vault/shared/read");

export const routeAccessFor = (request: RouteRequest): RouteAccess => {
  const method = request.method.toUpperCase();
  const path = request.route;

  if (method === "OPTIONS" && !request.isWebSocketUpgrade) return EXEMPT;
  if (isPath(path, "/mobile")) return EXEMPT;
  if (path === "/rest/health") return EXEMPT;
  if (path === "/rest/remote-access/status" && method === "GET") return EXEMPT;
  // autobyteus-945 C-6: the phone just added to this computer's VPN has no credential yet. The handler answers only that
  // phone's connection over the network, and everyone else as a server without the route.
  if (path === "/rest/remote-access/added-phone" && (method === "GET" || method === "POST")) return EXEMPT;
  if (EXEMPT_EXCHANGES.has(path) && method === "POST") return EXEMPT;
  if (isPath(path, "/mcp/gateway")) return TOOL_ENDPOINT;
  if (!request.isWebSocketUpgrade && isSharedVaultRead(method, path)) return VAULT_CLIENT;
  if (isPath(path, "/rest/remote")) return PEER;
  if (isPath(path, "/rest/memory-sync")) return MEMORY_SYNC_SOURCE;
  const listed = request.isWebSocketUpgrade
    ? PHONE_WEBSOCKET_ROUTES.has(path)
    : PHONE_REST_ROUTES.has(`${method === "HEAD" ? "GET" : method} ${path}`);
  return listed ? OWNER_AND_PHONE : OWNER;
};
