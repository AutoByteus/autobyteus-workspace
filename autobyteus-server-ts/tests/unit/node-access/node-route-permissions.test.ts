import { describe, expect, it } from "vitest";
import { routeAccessFor } from "../../../src/api/security/node-route-permissions.js";
import { PHONE_REST_ROUTES, PHONE_WEBSOCKET_ROUTES } from "../../../src/api/security/phone-permissions.js";

/** Node access model NA-2 (deny by default), NA-6 (exempt endpoints), NA-7 (what each client kind may use). */

const http = (method: string, route: string) => routeAccessFor({ method, route, isWebSocketUpgrade: false });
const upgrade = (route: string) => routeAccessFor({ method: "GET", route, isWebSocketUpgrade: true });
const permitted = (access: ReturnType<typeof routeAccessFor>) => (access.kind === "clients" ? [...access.permitted].sort() : access.kind);

describe("route permissions", () => {
  it("NA-6: only the endpoints a client needs before it holds a credential are exempt", () => {
    expect(http("GET", "/rest/health").kind).toBe("exempt");
    expect(http("GET", "/rest/remote-access/status").kind).toBe("exempt");
    expect(http("GET", "/mobile").kind).toBe("exempt");
    expect(http("GET", "/mobile/*").kind).toBe("exempt");
    expect(http("POST", "/rest/remote-access/pairing-exchanges").kind).toBe("exempt");
    expect(http("POST", "/rest/node-access/setup-exchanges").kind).toBe("exempt");
    // autobyteus-661 contract §2: the asker is not a peer yet (a grant or an outstanding request decides), before the
    // /rest/remote PEER rule; Pair confirm and Unpair stay signed peer requests.
    for (const route of ["/rest/remote/pair", "/rest/remote/pair-accepted", "/rest/remote/pair-rejected"]) expect(http("POST", route).kind).toBe("exempt");
    for (const route of ["/rest/remote/pair-confirm", "/rest/remote/unpaired"]) expect(permitted(http("POST", route))).toEqual(["peer"]);
    expect(http("GET", "/rest/remote/pair").kind).toBe("clients");
    expect(permitted(http("POST", "/rest/remote/peer-pairing-exchanges")), "the retired invite exchange is a peer route like any other").toEqual(["peer"]);
    expect(http("OPTIONS", "*").kind).toBe("exempt");
    // The same paths with another method, and an upgrade, are not exempt.
    expect(http("PUT", "/rest/remote-access/status").kind).toBe("clients");
    expect(http("GET", "/rest/node-access/setup-exchanges").kind).toBe("clients");
    expect(routeAccessFor({ method: "OPTIONS", route: "/graphql", isWebSocketUpgrade: true }).kind).toBe("clients");
  });

  it("NAS-95 NA-2: an endpoint nobody listed is the owner's; a phone uses only what the phone list names", () => {
    expect(permitted(http("POST", "/rest/a-route-added-later"))).toEqual(["owner"]);
    expect(permitted(http("GET", "/rest/a-path-that-matched-no-route"))).toEqual(["owner"]);
    expect(permitted(upgrade("/ws/a-socket-added-later"))).toEqual(["owner"]);
    // A listed route, by its method: HEAD is GET; another method of the same path is not listed.
    expect(permitted(http("GET", "/rest/files/:category/:filename"))).toEqual(["owner", "phone"]);
    expect(permitted(http("HEAD", "/rest/files/:category/:filename"))).toEqual(["owner", "phone"]);
    expect(permitted(http("POST", "/rest/files/:category/:filename"))).toEqual(["owner"]);
    // autobyteus-669: a definition's package picture (a peer cannot read it).
    expect(permitted(http("GET", "/rest/definition-avatars/:kind/:definitionId"))).toEqual(["owner", "phone"]);
    // autobyteus-848 N-1/N-2: the dictation routes are on the phone list (NAS-79 to NAS-82).
    expect(permitted(http("GET", "/rest/voice-input"))).toEqual(["owner", "phone"]);
    expect(permitted(http("POST", "/rest/voice-input/transcribe"))).toEqual(["owner", "phone"]);
    expect(permitted(http("POST", "/rest/extensions/:id/actions/:action"))).toEqual(["owner"]);
    // GraphQL is one endpoint; its operations are checked at their root fields.
    expect(permitted(http("POST", "/graphql"))).toEqual(["owner", "phone"]);
    expect(permitted(http("GET", "/graphql"))).toEqual(["owner"]);
    expect(permitted(upgrade("/graphql"))).toEqual(["owner"]);
    expect(permitted(upgrade("/ws/terminal/:sessionId"))).toEqual(["owner"]);
    for (const route of PHONE_WEBSOCKET_ROUTES) expect(permitted(upgrade(route))).toEqual(["owner", "phone"]);
    for (const listed of PHONE_REST_ROUTES) {
      const [method, route] = listed.split(" ") as [string, string];
      expect(permitted(http(method, route)), listed).toEqual(["owner", "phone"]);
    }
  });

  it("NAS-08 owner actions are open to owners only; NAS-24 peers reach only /rest/remote/*; NAS-26 memory sync sources only the hub routes", () => {
    for (const route of [
      "/rest/remote-access/settings", "/rest/remote-access/network", "/rest/remote-access/network/local-networks/:networkId",
      // phone-setup-followups PFU-004 (D-3): the read-only Tailscale Serve read.
      "/rest/remote-access/network/tailscale-serve",
      "/rest/remote-access/pairing-sessions", "/rest/remote-access/pairing-sessions/:sessionId", "/rest/remote-access/devices",
      "/rest/remote-access/devices/revoked", "/rest/remote-access/devices/:deviceId", "/rest/node-update",
      "/rest/node-access/setup-codes", "/rest/node-access/owner-credentials", "/rest/node-access/owner-credentials/:credentialId",
      "/rest/mcp-gateway/token", "/rest/mcp-gateway/token/regenerate", "/rest/mcp-gateway/addresses",
    ]) expect(permitted(http("POST", route))).toEqual(["owner"]);
    expect(permitted(http("POST", "/rest/remote/delegated-runs"))).toEqual(["peer"]);
    expect(permitted(upgrade("/rest/remote/run-observations"))).toEqual(["peer"]);
    expect(permitted(http("POST", "/rest/memory-sync/v1/batches"))).toEqual(["memory_sync_source"]);
    // `/rest/remote-access/*` is not a peer route.
    expect(permitted(http("GET", "/rest/remote-access/devices"))).toEqual(["owner"]);
  });

  it("NAS-63 autobyteus-749 REQ-008: only an owner stops or reloads an application, or reads or changes its link trust", () => {
    for (const [method, route] of [
      ["POST", "/rest/applications/:applicationId/backend/stop"],
      ["POST", "/rest/applications/:applicationId/backend/reload"],
      ["GET", "/rest/applications/:applicationId/link-settings"],
      ["PUT", "/rest/applications/:applicationId/link-settings"],
    ] as const) {
      expect(permitted(http(method, route)), `${method} ${route}`).toEqual(["owner"]);
    }
  });

  it("NAS-63 NAS-75 the application reads, starting it and configuring it are open to phones (autobyteus-781)", () => {
    for (const [method, route] of [
      ["POST", "/rest/applications/:applicationId/backend/ensure-ready"],
      ["PUT", "/rest/applications/:applicationId/configuration"],
      ["PUT", "/rest/applications/:applicationId/execution-resource-configurations/:slotKey"],
      ["DELETE", "/rest/applications/:applicationId/execution-resource-configurations/:slotKey"],
      ["GET", "/rest/applications/:applicationId/backend/status"],
      ["GET", "/rest/applications/:applicationId/page"],
      ["GET", "/rest/applications/:applicationId/configuration"],
      // autobyteus-72: what the application's required extensions are, on the configure screen and for the page.
      ["GET", "/rest/applications/:applicationId/required-extensions"],
      ["GET", "/rest/application-pages/:applicationId/:pageToken/required-extensions"],
      ["GET", "/rest/applications/:applicationId/execution-resource-configurations"],
    ] as const) {
      expect(permitted(http(method, route)), `${method} ${route}`).toEqual(["owner", "phone"]);
    }
  });

  it("NAS-39 NAS-40 reading a node file is on the phone list: never a peer's or a memory sync source's", () => {
    expect(permitted(http("GET", "/rest/node-files/content"))).toEqual(["owner", "phone"]);
  });

  it("NAS-68, NAS-69 (autobyteus-739, autobyteus-996): the list of computers and a computer's screen are the owner's and a phone's", () => {
    expect(permitted(http("GET", "/rest/computers"))).toEqual(["owner", "phone"]);
    expect(permitted(upgrade("/ws/computer-desktop"))).toEqual(["owner", "phone"]);
    expect(permitted(upgrade("/ws/node-desktop"))).toEqual(["owner", "phone"]);
  });

  it("NAS-77, NAS-78 (autobyteus-808 C-E, autobyteus-996): a phone starts a computer that stays; creating, stopping, editing, deleting and closing one, its access code, the Shared folders list and the Computer Engine's restart are the owner's only", () => {
    expect(permitted(http("POST", "/rest/computers/:computerId/start"))).toEqual(["owner", "phone"]);
    for (const [method, route] of [
      ["POST", "/rest/computers"], ["POST", "/rest/computers/:computerId/stop"], ["POST", "/rest/computers/:computerId/restart"],
      ["POST", "/rest/computers/:computerId/close"], ["PATCH", "/rest/computers/:computerId"],
      ["DELETE", "/rest/computers/:computerId"], ["POST", "/rest/computers/:computerId/access-code"],
      ["GET", "/rest/shared-folders"], ["POST", "/rest/shared-folders/added"], ["PATCH", "/rest/shared-folders/added/:name"],
      ["PUT", "/rest/shared-folders/autobyteus-shared"], ["POST", "/rest/computer-engine/restart"],
    ] as const) {
      expect(permitted(http(method, route)), `${method} ${route}`).toEqual(["owner"]);
    }
  });

  it("NAS-70, NAS-71 (autobyteus-986, autobyteus-996): an application page's computer list and computer screens are the owner's and a phone's; a phone's computer routes are these and the Computers view's three", () => {
    expect(permitted(http("GET", "/rest/application-pages/:applicationId/:pageToken/computers"))).toEqual(["owner", "phone"]);
    const screen = "/ws/application-pages/:applicationId/:pageToken/computers/:computerId/desktop";
    expect(permitted(upgrade(screen))).toEqual(["owner", "phone"]);
    const computerRoutes = [...PHONE_REST_ROUTES, ...PHONE_WEBSOCKET_ROUTES].filter((route) => route.includes("computer"));
    expect(computerRoutes).toEqual(["GET /rest/application-pages/:applicationId/:pageToken/computers",
      "GET /rest/computers", "POST /rest/computers/:computerId/start", "/ws/computer-desktop", screen]);
    // A page creates and removes computers through its backend only: no phone route for another method on the list.
    expect(permitted(http("DELETE", "/rest/application-pages/:applicationId/:pageToken/computers"))).toEqual(["owner"]);
    expect(permitted(http("POST", "/rest/application-pages/:applicationId/:pageToken/computers"))).toEqual(["owner"]);
  });

  it("autobyteus-789, autobyteus-844: an application page's agent conversation (read, reopen, interrupt, switch, continue) is the page's, so a phone's page uses it too", () => {
    const base = "/rest/application-pages/:applicationId/:pageToken/agent-conversations/:bindingId";
    expect(permitted(http("GET", base))).toEqual(["owner", "phone"]);
    expect(permitted(http("POST", `${base}/reopen`))).toEqual(["owner", "phone"]);
    expect(permitted(http("POST", `${base}/interrupt`))).toEqual(["owner", "phone"]);
    expect(permitted(http("GET", `${base}/switch-options`))).toEqual(["owner", "phone"]);
    expect(permitted(http("POST", `${base}/model`))).toEqual(["owner", "phone"]);
    expect(permitted(http("POST", `${base}/continue`))).toEqual(["owner", "phone"]);
  });

  it("NAS-72, NAS-76 (autobyteus-781): a page's three WebSockets and the running applications are phone WebSocket routes", () => {
    for (const route of [
      "/ws/application-pages/:applicationId/:pageToken/backend/notifications",
      "/ws/application-pages/:applicationId/:pageToken/backend/routes/*",
      "/ws/application-pages/:applicationId/:pageToken/agent-communication/*",
      "/ws/applications/running",
    ]) expect(permitted(upgrade(route)), route).toEqual(["owner", "phone"]);
  });

  it("NAS-99 (autobyteus-1016): a phone and the owner read which runs wait for the user", () => {
    expect(permitted(upgrade("/ws/user-action-requests"))).toEqual(["owner", "phone"]);
  });

  it("NAS-25 the MCP gateway is a tool endpoint: its own token decides after admission", () => {
    expect(http("POST", "/mcp/gateway").kind).toBe("tool_endpoint");
  });

  it("decides by the matched route pattern, so `..` in a path never reaches an exempt row", () => {
    // The router matched `/rest/files/:category/:filename` for `/rest/files/../health`: the gate is given that pattern.
    expect(permitted(http("GET", "/rest/files/:category/:filename"))).toEqual(["owner", "phone"]);
    // Without a match, the raw path decides: it is not `/rest/health`, and no list names it.
    expect(permitted(http("GET", "/rest/files/../health"))).toEqual(["owner"]);
  });
});
