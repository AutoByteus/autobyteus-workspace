/**
 * Application pages isolated from the node (autobyteus-39 Round A; node access model, application pages): the real node
 * access plugin and gate, the real application page REST and WebSocket routes, and stand-ins for the gateway and for
 * a few Studio routes. Every `Origin: null` case is checked through both the origin hook (status, handler not run) and
 * the CORS grant (`access-control-allow-origin`).
 *
 * - NAS-56 a page reaches its own routes with `Origin: null`: assets (with the sandbox policy), backend REST, CORS
 *   preflights, and its three WebSockets;
 * - NAS-57 `Origin: null` is refused on `/graphql`, a Studio REST route, an owner action, a Studio WebSocket and an
 *   unmatched path under the page prefix;
 * - NAS-58 a page token works only for its own application;
 * - NAS-59 other `null`-origin content without the token gets 404 and no upgrade;
 * - NAS-18 Studio gets the page descriptor; the owner credential is still required on page routes.
 * Command: pnpm -C autobyteus-server-ts exec vitest run tests/unit/api/rest/app-pages/application-pages.test.ts --no-watch
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import websocket from "@fastify/websocket";
import fastify, { type FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import WebSocket from "ws";
import { encodeApplicationAgentTargetUrl } from "@autobyteus/application-sdk-contracts";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../../../src/config/fastify-runtime-config.js";
import { registerApplicationPageRestRoutes } from "../../../../../src/api/rest/application-pages.js";
import { registerApplicationPageWebsocketRoutes } from "../../../../../src/api/websocket/application-pages.js";
import { registerGatedWebSocketRoute } from "../../../../../src/api/websocket/gated-websocket-route.js";
import { DesktopViewers } from "../../../../../src/desktop-streams/desktop-viewers.js";
import { ApplicationPageTokens } from "../../../../../src/application-platform/page-access/application-page-tokens.js";
import { registerTestNodeAccess } from "../../../../helpers/node-access-test-gate.js";

const OWNER = `own_${"o".repeat(43)}`;
const APP_A = "pkg:brief-studio:brief-studio";
const APP_B = "pkg:other:other-app";
const NULL_ORIGIN = { origin: "null" };
const owner = { authorization: `Bearer ${OWNER}` };
const GUESSED_TOKEN = "A".repeat(43);
/** The agent-communication target of the bound root, as the frontend SDK encodes it (begins with `/`). */
const AGENT_TARGET = encodeApplicationAgentTargetUrl({ bindingId: "binding-1", memberAddress: null });

describe("application pages: the node admits Origin null only on an application's own page routes", () => {
  let root: string;
  let app: FastifyInstance;
  let wsBase: string;
  let tokens: ApplicationPageTokens;
  const studioHandlers = vi.fn();
  const gateway = {
    executeApplicationGraphql: vi.fn(async () => ({ data: { ok: true } })),
    invokeApplicationQuery: vi.fn(async () => ({ rows: [] })),
    invokeApplicationCommand: vi.fn(async () => ({ done: true })),
    routeApplicationRequest: vi.fn(async () => ({
      status: 200,
      headers: { "content-type": "text/html", "content-security-policy": "default-src *" },
      body: "<p>app route</p>",
    })),
  };
  const realtime = {
    notifications: { connect: vi.fn((_id: string, connection: { send: (data: string) => void }) => { connection.send("notifications-open"); return "c1"; }), disconnect: vi.fn() },
    backend: { connectApplicationWebSocket: vi.fn((input: { socket: { send: (data: string) => void } }) => { input.socket.send("routes-open"); return "s1"; }) },
    agentCommunication: { connect: vi.fn((input: { socket: { send: (data: string) => void } }) => { input.socket.send("agents-open"); }) },
  };

  const pagePath = (applicationId: string, token = tokens.tokenFor(applicationId)) =>
    `/application-pages/${encodeURIComponent(applicationId)}/${token}`;

  const upgrade = (pathname: string, headers: Record<string, string>): Promise<{ opened: boolean; status?: number; first?: string }> =>
    new Promise((resolve) => {
      const socket = new WebSocket(`${wsBase}${pathname}`, { headers });
      socket.on("error", () => undefined);
      socket.once("unexpected-response", (request, response) => {
        resolve({ opened: false, status: response.statusCode });
        response.resume();
        request.destroy();
      });
      socket.once("message", (data) => { resolve({ opened: true, first: String(data) }); socket.close(); });
      socket.once("close", (code) => resolve({ opened: false, status: code }));
    });

  beforeAll(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-application-pages-"));
    await fs.mkdir(path.join(root, "ui"), { recursive: true });
    await fs.writeFile(path.join(root, "ui", "index.html"), "<!doctype html><script type=\"module\" src=\"./app.js\"></script>");
    await fs.writeFile(path.join(root, "ui", "app.js"), "console.log('app')");
    tokens = new ApplicationPageTokens();
    const lifecycle = { awaitReady: async () => undefined } as never;

    app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
    await app.register(websocket);
    await registerTestNodeAccess(app, { launchCredential: OWNER });
    await app.register(async (rest) => {
      await registerApplicationPageRestRoutes(rest, {
        pageTokens: tokens,
        assets: {
          resolveUiAsset: async (applicationId: string, relativePath: string) => {
            if (applicationId !== APP_A && applicationId !== APP_B) throw new Error(`Application bundle not found: ${applicationId}`);
            return { absolutePath: path.join(root, relativePath), relativePath };
          },
          getEntryHtmlRelativePath: async (applicationId: string) =>
            (applicationId === APP_A || applicationId === APP_B ? "ui/index.html" : null),
        },
        gateway: gateway as never,
        lifecycle,
        computers: { list: async () => [] },
        requiredExtensions: {} as never,
        agentConversations: {} as never,
      });
      rest.get("/applications/:applicationId/configuration", async () => { studioHandlers("configuration"); return {}; });
      rest.get("/node-access", async () => { studioHandlers("node-access"); return {}; });
    }, { prefix: "/rest" });
    app.post("/graphql", async () => { studioHandlers("graphql"); return {}; });
    registerGatedWebSocketRoute(app, "/ws/terminal/:workspaceId/:sessionId", (socket) => { studioHandlers("terminal"); socket.send("terminal-open"); });
    await registerApplicationPageWebsocketRoutes(app, { pageTokens: tokens, application: realtime as never, lifecycle, viewers: new DesktopViewers() });
    await app.listen({ host: "127.0.0.1", port: 0 });
    const address = app.server.address() as { port: number };
    wsBase = `ws://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await app.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("derives one 43-character token per application and process, verified only for its own application", () => {
    const token = tokens.tokenFor(APP_A);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(tokens.tokenFor(APP_A)).toBe(token);
    expect(tokens.isPagePathOf(APP_A, token)).toBe(true);
    expect(tokens.isPagePathOf(APP_B, token)).toBe(false);
    expect(tokens.isPagePathOf(APP_A, GUESSED_TOKEN)).toBe(false);
    expect(tokens.isPagePathOf(APP_A, token.slice(1))).toBe(false);
    expect(tokens.readPhonePass(APP_A, token)).toBeNull();
    expect(new ApplicationPageTokens().tokenFor(APP_A)).not.toBe(token);
  });

  it("NAS-18 gives Studio the page descriptor of an application, and 404 for an unknown one", async () => {
    const response = await app.inject({ method: "GET", url: `/rest/applications/${encodeURIComponent(APP_A)}/page`, headers: owner });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ pagePath: pagePath(APP_A), entryAssetPath: `${pagePath(APP_A)}/assets/ui/index.html` });
    const unknown = await app.inject({ method: "GET", url: "/rest/applications/nope/page", headers: owner });
    expect(unknown.statusCode).toBe(404);
    // The descriptor is a Studio route: an application page cannot ask for one.
    const fromPage = await app.inject({ method: "GET", url: `/rest/applications/${encodeURIComponent(APP_A)}/page`, headers: { ...owner, ...NULL_ORIGIN } });
    expect(fromPage.statusCode).toBe(403);
    expect(fromPage.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("NAS-56 admits Origin null on the page's own REST routes: assets with the sandbox policy, backend calls and preflights", async () => {
    const entry = await app.inject({ method: "GET", url: `/rest${pagePath(APP_A)}/assets/ui/index.html?autobyteusContractVersion=4`, headers: { ...owner } });
    expect(entry.statusCode).toBe(200);
    expect(entry.headers["content-security-policy"]).toBe("sandbox allow-scripts allow-forms allow-modals");

    const moduleScript = await app.inject({ method: "GET", url: `/rest${pagePath(APP_A)}/assets/ui/app.js`, headers: { ...owner, ...NULL_ORIGIN } });
    expect(moduleScript.statusCode).toBe(200);
    expect(moduleScript.headers["access-control-allow-origin"]).toBe("null");

    const graphql = await app.inject({
      method: "POST", url: `/rest${pagePath(APP_A)}/backend/graphql`, headers: { ...owner, ...NULL_ORIGIN, "content-type": "application/json" },
      payload: { request: { query: "{ ok }" } },
    });
    expect(graphql.statusCode).toBe(200);
    expect(graphql.headers["access-control-allow-origin"]).toBe("null");
    expect(gateway.executeApplicationGraphql).toHaveBeenCalledWith(APP_A, { applicationId: APP_A }, { query: "{ ok }" });

    const query = await app.inject({
      method: "POST", url: `/rest${pagePath(APP_A)}/backend/queries/briefs.list`, headers: { ...owner, ...NULL_ORIGIN, "content-type": "application/json" },
      payload: { input: {} },
    });
    expect(query.statusCode).toBe(200);

    const route = await app.inject({ method: "GET", url: `/rest${pagePath(APP_A)}/backend/routes/report`, headers: { ...owner, ...NULL_ORIGIN } });
    expect(route.statusCode).toBe(200);
    // The application route's own policy is overwritten: its HTML runs as the page does.
    expect(route.headers["content-security-policy"]).toBe("sandbox allow-scripts allow-forms allow-modals");

    for (const target of ["backend/graphql", "backend/routes/report"]) {
      const preflight = await app.inject({
        method: "OPTIONS", url: `/rest${pagePath(APP_A)}/${target}`,
        headers: { ...NULL_ORIGIN, "access-control-request-method": "POST", "access-control-request-headers": "content-type,authorization" },
      });
      expect(preflight.statusCode, target).toBe(204);
      expect(preflight.headers["access-control-allow-origin"], target).toBe("null");
    }
    expect(gateway.routeApplicationRequest).toHaveBeenCalledTimes(1);
  });

  it("NAS-56 admits Origin null on the page's three WebSockets", async () => {
    const headers = { ...owner, ...NULL_ORIGIN };
    expect(await upgrade(`/ws${pagePath(APP_A)}/backend/notifications`, headers)).toEqual({ opened: true, first: "notifications-open" });
    expect(await upgrade(`/ws${pagePath(APP_A)}/backend/routes/rooms/1`, headers)).toEqual({ opened: true, first: "routes-open" });
    expect(await upgrade(`/ws${pagePath(APP_A)}/agent-communication${AGENT_TARGET}`, headers)).toEqual({ opened: true, first: "agents-open" });
  });

  it("NAS-57 refuses Origin null on /graphql, a Studio REST route, an owner action and a Studio WebSocket, and runs no handler", async () => {
    const requests = [
      { method: "POST" as const, url: "/graphql", payload: { query: "{ __typename }" } },
      { method: "GET" as const, url: `/rest/applications/${encodeURIComponent(APP_A)}/configuration` },
      { method: "GET" as const, url: "/rest/node-access" },
      { method: "GET" as const, url: `/rest/application-pages/${encodeURIComponent(APP_A)}/${tokens.tokenFor(APP_A)}/unknown` },
      { method: "GET" as const, url: "/rest/application-pages/x" },
    ];
    for (const request of requests) {
      const response = await app.inject({ ...request, headers: { ...owner, ...NULL_ORIGIN } });
      expect(response.statusCode, request.url).toBe(403);
      expect(response.json().code, request.url).toBe("REMOTE_ACCESS_ORIGIN_REFUSED");
      expect(response.headers["access-control-allow-origin"], request.url).toBeUndefined();
    }
    expect(await upgrade("/ws/terminal/w/s", { ...owner, ...NULL_ORIGIN })).toEqual({ opened: false, status: 403 });
    expect(studioHandlers).not.toHaveBeenCalled();

    // A preflight off the page paths is answered without a grant.
    const preflight = await app.inject({
      method: "OPTIONS", url: "/graphql", headers: { ...NULL_ORIGIN, "access-control-request-method": "POST" },
    });
    expect(preflight.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("NAS-58 refuses app A's token on app B's page path: 404, no handler, no WebSocket upgrade", async () => {
    const crossed = pagePath(APP_B, tokens.tokenFor(APP_A));
    const response = await app.inject({
      method: "POST", url: `/rest${crossed}/backend/graphql`, headers: { ...owner, ...NULL_ORIGIN, "content-type": "application/json" },
      payload: { request: { query: "{ ok }" } },
    });
    expect(response.statusCode).toBe(404);
    expect(response.json().code).toBe("APPLICATION_PAGE_NOT_FOUND");
    expect(gateway.executeApplicationGraphql).not.toHaveBeenCalled();
    for (const ws of ["backend/notifications", `agent-communication${AGENT_TARGET}`]) {
      expect(await upgrade(`/ws${crossed}/${ws}`, { ...owner, ...NULL_ORIGIN }), ws).toEqual({ opened: false, status: 404 });
    }
    expect(realtime.notifications.connect).not.toHaveBeenCalled();
    expect(realtime.agentCommunication.connect).not.toHaveBeenCalled();
  });

  it("NAS-59 refuses other null-origin content without the page token (a previewed file or an extension page): 404, no handler, no upgrade", async () => {
    const guessed = pagePath(APP_A, GUESSED_TOKEN);
    for (const url of [`/rest${guessed}/backend/graphql`, `/rest${guessed}/backend/commands/briefs.delete`]) {
      const response = await app.inject({ method: "POST", url, headers: { ...owner, ...NULL_ORIGIN, "content-type": "application/json" }, payload: {} });
      expect(response.statusCode, url).toBe(404);
    }
    const asset = await app.inject({ method: "GET", url: `/rest${guessed}/assets/ui/index.html`, headers: { ...owner, ...NULL_ORIGIN } });
    expect(asset.statusCode).toBe(404);
    expect(await upgrade(`/ws${guessed}/backend/routes/rooms/1`, { ...owner, ...NULL_ORIGIN })).toEqual({ opened: false, status: 404 });
    expect(gateway.executeApplicationGraphql).not.toHaveBeenCalled();
    expect(gateway.invokeApplicationCommand).not.toHaveBeenCalled();
    expect(realtime.backend.connectApplicationWebSocket).not.toHaveBeenCalled();
  });

  it("still requires the owner credential on a page route with its own token (NA-1), and keeps the token out of refusal logs", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const response = await app.inject({ method: "POST", url: `/rest${pagePath(APP_A)}/backend/graphql`, headers: { ...NULL_ORIGIN }, payload: {} });
      expect(response.statusCode).toBe(401);
      const wrong = await app.inject({ method: "POST", url: `/rest${pagePath(APP_B, tokens.tokenFor(APP_A))}/backend/graphql`, headers: { ...owner }, payload: {} });
      expect(wrong.statusCode).toBe(404);
      const logged = warn.mock.calls.flat().join("\n");
      expect(logged).toContain("/application-pages/");
      expect(logged).toContain("[REDACTED]");
      expect(logged).not.toContain(tokens.tokenFor(APP_A));
    } finally {
      warn.mockRestore();
    }
    expect(gateway.executeApplicationGraphql).not.toHaveBeenCalled();
    // A WebSocket without the credential closes with the gate's code, whatever its token; no handler runs.
    for (const token of [tokens.tokenFor(APP_A), GUESSED_TOKEN]) {
      expect(await upgrade(`/ws${pagePath(APP_A, token)}/backend/notifications`, { ...NULL_ORIGIN }), token).toEqual({ opened: false, status: 4401 });
    }
    expect(realtime.notifications.connect).not.toHaveBeenCalled();
  });
});
