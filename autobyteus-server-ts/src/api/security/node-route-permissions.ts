import type { ClientKind } from "../../node-access/domain/client-identity.js";

/**
 * Route permissions (node access model NA-2, NA-6, NA-7): which client kinds may use which endpoint. Deny by default:
 * an endpoint not listed here is open to owners and phones only, and a WebSocket not listed among the phone
 * WebSocket routes is open to owners only.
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
   * The registered route pattern the request matched (`/rest/files/*`, `/ws/agent/:runId`), or, when it matched none,
   * its path without query. The pattern, not the raw path, decides: a path such as `/rest/files/../health` is the
   * files route, never the exempt health route.
   */
  route: string;
  isWebSocketUpgrade: boolean;
}>;

/**
 * Phone WebSocket routes: the WebSocket route patterns a paired phone's credential may open. A WebSocket route added
 * later stays closed to phones until it is listed here.
 */
export const PHONE_WEBSOCKET_ROUTES: ReadonlySet<string> = new Set([
  "/ws/agent/:runId",
  "/ws/agent-team/:teamRunId",
  "/ws/agent-org/:orgRunId",
  "/ws/agent-collaboration/:runId",
  "/ws/projects",
  "/ws/run-status",
  "/ws/peer-run/:nodeId/:runKind/:runId/:agentRunId",
  "/ws/agent-package-definitions",
  "/ws/file-explorer/:workspaceId",
  "/ws/node-desktop",
  // autobyteus-781: an application page's three WebSockets (not its computers' screens) and the running applications.
  "/ws/application-pages/:applicationId/:pageToken/backend/notifications",
  "/ws/application-pages/:applicationId/:pageToken/backend/routes/*",
  "/ws/application-pages/:applicationId/:pageToken/agent-communication/*",
  "/ws/applications/running",
]);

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

/**
 * Owner actions (NA-7): settings, phone pairing and devices, node update, owner credentials, the MCP gateway token, the
 * extensions' actions and pages (autobyteus-516), the private network's own routes, such as its relay's credential
 * (autobyteus-661), Install from a file (autobyteus-46: it installs code on the node), the node's computers, its Shared
 * folders list, its Key Vault (autobyteus-779) and the Computer Engine's restart (autobyteus-739, 808: no phone screen shows computers; their stream
 * `/ws/computer-desktop` is not a phone WebSocket route either), and an application page's computers (autobyteus-752;
 * its desktop stream is not a phone WebSocket route).
 */
const isOwnerAction = (path: string): boolean =>
  path === "/rest/remote-access/network"
  || path.startsWith("/rest/remote-access/network/")
  || path === "/rest/remote-access/settings"
  || path === "/rest/remote-access/pairing-sessions"
  || path.startsWith("/rest/remote-access/pairing-sessions/")
  || path === "/rest/remote-access/devices"
  || path.startsWith("/rest/remote-access/devices/")
  || path === "/rest/node-update"
  || path === "/rest/node-access"
  || path.startsWith("/rest/node-access/")
  || path === "/rest/mcp-gateway"
  || path.startsWith("/rest/mcp-gateway/")
  || path === "/rest/extensions"
  || path.startsWith("/rest/extensions/")
  || path === "/rest/private-network"
  || path.startsWith("/rest/private-network/")
  || path === "/rest/application-package-files"
  || path === "/rest/computers"
  || path.startsWith("/rest/computers/")
  || path === "/rest/shared-folders"
  || path.startsWith("/rest/shared-folders/")
  || path.startsWith("/rest/computer-engine/")
  || path === "/rest/vault"
  || path.startsWith("/rest/vault/")
  || path === "/rest/application-pages/:applicationId/:pageToken/computers";

/**
 * Owner application actions (NA-7, autobyteus-749 REQ-008): stopping and reloading an application's backend, and its link
 * trust, by method and registered route pattern. A phone may start an application and configure it (autobyteus-781,
 * DEC-003, DEC-016); the configuration owner refuses a phone's secret changes (DEC-017).
 */
const OWNER_APPLICATION_ACTIONS: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ["/rest/applications/:applicationId/backend/stop", new Set(["POST"])],
  ["/rest/applications/:applicationId/backend/reload", new Set(["POST"])],
  ["/rest/applications/:applicationId/link-settings", new Set(["GET", "PUT"])],
]);

const isOwnerApplicationAction = (method: string, path: string): boolean =>
  OWNER_APPLICATION_ACTIONS.get(path)?.has(method) === true;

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
  if (EXEMPT_EXCHANGES.has(path) && method === "POST") return EXEMPT;
  if (isPath(path, "/mcp/gateway")) return TOOL_ENDPOINT;
  if (!request.isWebSocketUpgrade && isSharedVaultRead(method, path)) return VAULT_CLIENT;
  if (isPath(path, "/rest/remote")) return PEER;
  if (isPath(path, "/rest/memory-sync")) return MEMORY_SYNC_SOURCE;
  // Node files (autobyteus-436, NAS-39/40): read-only, one file by absolute path, for owners and phones only.
  if (isPath(path, "/rest/node-files")) return OWNER_AND_PHONE;
  if (isOwnerAction(path) || isOwnerApplicationAction(method, path)) return OWNER;
  if (request.isWebSocketUpgrade) {
    return PHONE_WEBSOCKET_ROUTES.has(path) ? OWNER_AND_PHONE : OWNER;
  }
  return OWNER_AND_PHONE;
};
