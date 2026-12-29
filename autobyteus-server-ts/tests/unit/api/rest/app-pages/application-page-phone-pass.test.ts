/**
 * Phone page passes (autobyteus-781, DEC-002; node access model, application pages): the real node access plugin, gate
 * and resolver, the real application page tokens and page routes; the phone credential and the device check are
 * doubles. A phone's page carries no credential header (an iframe cannot add one): its page path's pass is its
 * credential, on its own application's page routes only.
 *
 * - NAS-71 (autobyteus-986) with its pass a phone's page lists and streams its own application's computers (the real
 *   `StudioApplicationComputerService`); another application's, a kept one and a plain run's are not there (4404);
 * - NAS-72 the descriptor gives a phone its pass; with it the page loads its assets (no referrer), calls its backend
 *   and opens its WebSockets, `Origin: null`, without a credential header;
 * - NAS-73 a pass on another application's page path, a tampered pass, or a pass beside another credential is no
 *   credential (401), and no handler runs;
 * - NAS-74 a pass of a revoked phone, or while Phone Access is off, is refused by the device check (403), and removing
 *   the phone closes the computer screen it watches.
 * Command: pnpm -C autobyteus-server-ts exec vitest run tests/unit/api/rest/app-pages/application-page-phone-pass.test.ts --no-watch
 */
import fs from "node:fs/promises";
import net from "node:net";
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
import { StudioApplicationComputerService } from "../../../../../src/application-computers/studio-application-computer-service.js";
import { ApplicationPageTokens } from "../../../../../src/application-platform/page-access/application-page-tokens.js";
import type { ComputerSummary } from "../../../../../src/computers/computer-lifecycle.js";
import { DesktopViewers } from "../../../../../src/desktop-streams/desktop-viewers.js";
import type { ClientRevocationListener, CredentialVerification } from "../../../../../src/node-access/domain/credential-verification.js";
import { NODE_ACCESS_REFUSALS } from "../../../../../src/node-access/domain/node-access-refusal.js";
import { registerTestNodeAccess } from "../../../../helpers/node-access-test-gate.js";

const OWNER = `own_${"o".repeat(43)}`;
const PHONE = `mra_${"p".repeat(43)}`;
const DEVICE = `device_${"1".repeat(32)}`;
const OTHER_DEVICE = `device_${"2".repeat(32)}`;
const APP_A = "pkg:brief-studio:brief-studio";
const APP_B = "pkg:other:other-app";
const NULL_ORIGIN = { origin: "null" };
const AGENT_TARGET = encodeApplicationAgentTargetUrl({ bindingId: "binding-1", memberAddress: null });
/** What the fake screen says first, as an RFB server does. */
const SCREEN_GREETING = "RFB 003.008\n";

const computer = (computerId: string, owner: ComputerSummary["owner"]): ComputerSummary => ({
  computerId, owner, state: "ready", kind: "plain", createdAt: "2026-12-08T10:00:00.000Z",
});
/** Application A's and B's computers, a kept one (the user's) and one of a run no application owns. */
const COMPUTERS = [
  computer("cmp_a", { kind: "run", runId: "run-a" }),
  computer("cmp_b", { kind: "run", runId: "run-b" }),
  computer("cmp_kept", { kind: "user", name: "Books", folders: [] }),
  computer("cmp_plain_run", { kind: "run", runId: "run-plain" }),
];
const RUN_LOOKUPS: Record<string, { runId: string; applicationId: string; bindingId: string }> = {
  "run-a": { runId: "run-a", applicationId: APP_A, bindingId: "binding-a" },
  "run-b": { runId: "run-b", applicationId: APP_B, bindingId: "binding-b" },
};

describe("phone page passes: a phone's page reaches its own application's page routes", () => {
  let root: string;
  let app: FastifyInstance;
  let wsBase: string;
  let tokens: ApplicationPageTokens;
  let screen: net.Server;
  let screenPort: number;
  const screenConnections: net.Socket[] = [];
  const revocationListeners: ClientRevocationListener[] = [];
  const deviceRefusals = new Map<string, CredentialVerification>();
  const verifyDevice = vi.fn(async (deviceId: string): Promise<CredentialVerification> =>
    deviceRefusals.get(deviceId) ?? { ok: true, identity: { kind: "phone", deviceId } });
  const gateway = {
    executeApplicationGraphql: vi.fn(async () => ({ data: { ok: true } })),
    invokeApplicationQuery: vi.fn(async () => ({ rows: [] })),
    invokeApplicationCommand: vi.fn(async () => ({ done: true })),
    routeApplicationRequest: vi.fn(async () => ({ status: 200, headers: { "content-type": "text/plain" }, body: "route" })),
  };
  const computers = new StudioApplicationComputerService({
    computers: {
      listComputers: async () => COMPUTERS,
      desktopTarget: async () => ({ host: "127.0.0.1", port: screenPort }),
      noteControlInput: () => undefined,
      remove: async () => undefined,
    },
    runLookup: { getLookupByRunId: (runId: string) => RUN_LOOKUPS[runId] ?? null },
  });
  const realtime = {
    computers,
    notifications: { connect: vi.fn((_id: string, connection: { send: (data: string) => void }) => { connection.send("notifications-open"); return "c1"; }), disconnect: vi.fn() },
    backend: { connectApplicationWebSocket: vi.fn((input: { socket: { send: (data: string) => void } }) => { input.socket.send("routes-open"); return "s1"; }) },
    agentCommunication: { connect: vi.fn((input: { socket: { send: (data: string) => void } }) => { input.socket.send("agents-open"); }) },
  };

  const pathWith = (applicationId: string, segment: string) => `/application-pages/${encodeURIComponent(applicationId)}/${segment}`;
  const passPath = (applicationId = APP_A, deviceId = DEVICE) => pathWith(applicationId, tokens.phonePassFor(applicationId, deviceId));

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

  const graphql = (url: string, headers: Record<string, string> = {}) => app.inject({
    method: "POST", url, headers: { ...NULL_ORIGIN, "content-type": "application/json", ...headers }, payload: { request: { query: "{ ok }" } },
  });

  beforeAll(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-application-page-pass-"));
    await fs.mkdir(path.join(root, "ui"), { recursive: true });
    await fs.writeFile(path.join(root, "ui", "index.html"), "<!doctype html><p>app</p>");
    screen = net.createServer((connection) => {
      screenConnections.push(connection);
      connection.on("error", () => undefined);
      connection.write(SCREEN_GREETING);
    });
    await new Promise<void>((resolve) => screen.listen(0, "127.0.0.1", resolve));
    screenPort = (screen.address() as net.AddressInfo).port;
    tokens = new ApplicationPageTokens();
    const lifecycle = { awaitReady: async () => undefined } as never;
    app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
    await app.register(websocket);
    await registerTestNodeAccess(app, {
      launchCredential: OWNER,
      verifiers: [{ prefix: "mra_", verify: async (credential) => credential === PHONE
        ? { ok: true, identity: { kind: "phone", deviceId: DEVICE } }
        : { ok: false, refusal: NODE_ACCESS_REFUSALS.credentialInvalid } }],
      phonePages: { passes: tokens, devices: { verifyDevice } },
      revocationSources: [{ onClientRevoked: (listener) => { revocationListeners.push(listener); return () => undefined; } }],
    });
    await app.register(async (rest) => {
      await registerApplicationPageRestRoutes(rest, {
        pageTokens: tokens,
        assets: {
          resolveUiAsset: async (_applicationId: string, relativePath: string) => ({ absolutePath: path.join(root, relativePath), relativePath }),
          getEntryHtmlRelativePath: async () => "ui/index.html",
        },
        gateway: gateway as never,
        lifecycle,
        computers,
        requiredExtensions: {} as never,
        agentConversations: {} as never,
      });
    }, { prefix: "/rest" });
    await registerApplicationPageWebsocketRoutes(app, { pageTokens: tokens, application: realtime as never, lifecycle, viewers: new DesktopViewers() });
    await app.listen({ host: "127.0.0.1", port: 0 });
    wsBase = `ws://127.0.0.1:${(app.server.address() as { port: number }).port}`;
  });

  afterAll(async () => {
    await app.close();
    screenConnections.forEach((connection) => connection.destroy());
    await new Promise<void>((resolve) => screen.close(() => resolve()));
    await fs.rm(root, { recursive: true, force: true });
  });

  beforeEach(() => {
    vi.clearAllMocks();
    deviceRefusals.clear();
  });

  it("NAS-72 gives a phone its own pass in the page descriptor, and the owner the page token", async () => {
    const asPhone = await app.inject({ method: "GET", url: `/rest/applications/${encodeURIComponent(APP_A)}/page`, headers: { authorization: `Bearer ${PHONE}` } });
    expect(asPhone.statusCode).toBe(200);
    expect(asPhone.json()).toEqual({ pagePath: passPath(), entryAssetPath: `${passPath()}/assets/ui/index.html` });
    expect(asPhone.json().pagePath).toMatch(new RegExp(`/pp\\.${DEVICE}\\.[A-Za-z0-9_-]{43}$`));
    const asOwner = await app.inject({ method: "GET", url: `/rest/applications/${encodeURIComponent(APP_A)}/page`, headers: { authorization: `Bearer ${OWNER}` } });
    expect(asOwner.json().pagePath).toBe(pathWith(APP_A, tokens.tokenFor(APP_A)));
  });

  it("NAS-72 with its pass a phone's page loads its assets without a referrer and calls its backend, with no credential header", async () => {
    const asset = await app.inject({ method: "GET", url: `/rest${passPath()}/assets/ui/index.html`, headers: NULL_ORIGIN });
    expect(asset.statusCode).toBe(200);
    expect(asset.headers["content-security-policy"]).toBe("sandbox allow-scripts allow-forms allow-modals");
    expect(asset.headers["referrer-policy"]).toBe("no-referrer");
    expect(asset.headers["access-control-allow-origin"]).toBe("null");
    const call = await graphql(`/rest${passPath()}/backend/graphql`);
    expect(call.statusCode).toBe(200);
    expect(gateway.executeApplicationGraphql).toHaveBeenCalledWith(APP_A, { applicationId: APP_A }, { query: "{ ok }" });
    expect(verifyDevice).toHaveBeenCalledWith(DEVICE);
  });

  it("NAS-72 with its pass a phone's page opens its backend and Agent WebSockets", async () => {
    expect(await upgrade(`/ws${passPath()}/backend/notifications`, NULL_ORIGIN)).toEqual({ opened: true, first: "notifications-open" });
    expect(await upgrade(`/ws${passPath()}/backend/routes/rooms/1`, NULL_ORIGIN)).toEqual({ opened: true, first: "routes-open" });
    expect(await upgrade(`/ws${passPath()}/agent-communication${AGENT_TARGET}`, NULL_ORIGIN)).toEqual({ opened: true, first: "agents-open" });
  });

  it("NAS-71 with its pass a phone's page lists its application's computers and watches and controls their screens", async () => {
    const list = await app.inject({ method: "GET", url: `/rest${passPath()}/computers`, headers: NULL_ORIGIN });
    expect(list.statusCode).toBe(200);
    expect(list.json()).toEqual({ computers: [{ computerId: "cmp_a", state: "ready", kind: "plain", agentRunId: "run-a", bindingId: "binding-a" }] });
    for (const mode of ["view", "control"]) {
      expect(await upgrade(`/ws${passPath()}/computers/cmp_a/desktop?mode=${mode}`, NULL_ORIGIN), mode)
        .toEqual({ opened: true, first: SCREEN_GREETING });
    }
  });

  it("NAS-71 the pass reaches no other computer: another application's, a kept one, a plain run's and an unknown one are 4404", async () => {
    for (const computerId of ["cmp_b", "cmp_kept", "cmp_plain_run", "cmp_unknown"]) {
      expect(await upgrade(`/ws${passPath()}/computers/${computerId}/desktop?mode=control`, NULL_ORIGIN), computerId)
        .toEqual({ opened: false, status: 4404 });
    }
    // And A's pass on B's page path is no credential for B's computer.
    const borrowed = pathWith(APP_B, tokens.phonePassFor(APP_A, DEVICE));
    expect((await app.inject({ method: "GET", url: `/rest${borrowed}/computers`, headers: NULL_ORIGIN })).statusCode).toBe(401);
    expect(await upgrade(`/ws${borrowed}/computers/cmp_b/desktop?mode=view`, NULL_ORIGIN)).toEqual({ opened: false, status: 4401 });
  });

  it("NAS-73 A's pass on B's page path, a tampered pass or another device's mac is no credential: 401 REQUIRED, no handler", async () => {
    const passOfA = tokens.phonePassFor(APP_A, DEVICE);
    const forged = `pp.${OTHER_DEVICE}.${passOfA.slice(passOfA.lastIndexOf(".") + 1)}`;
    for (const segment of [passOfA, `${passOfA.slice(0, -1)}x`, forged]) {
      const target = segment === passOfA ? pathWith(APP_B, segment) : pathWith(APP_A, segment);
      const response = await graphql(`/rest${target}/backend/graphql`);
      expect(response.statusCode, segment).toBe(401);
      expect(response.json().code, segment).toBe("NODE_CREDENTIAL_REQUIRED");
      expect(await upgrade(`/ws${target}/backend/notifications`, NULL_ORIGIN), segment).toEqual({ opened: false, status: 4401 });
    }
    expect(verifyDevice).not.toHaveBeenCalled();
    expect(gateway.executeApplicationGraphql).not.toHaveBeenCalled();
    expect(realtime.notifications.connect).not.toHaveBeenCalled();
  });

  it("NAS-73 a pass beside a credential header is two forms: 401 INVALID", async () => {
    for (const credential of [PHONE, OWNER]) {
      const response = await graphql(`/rest${passPath()}/backend/graphql`, { authorization: `Bearer ${credential}` });
      expect(response.statusCode, credential.slice(0, 4)).toBe(401);
      expect(response.json().code, credential.slice(0, 4)).toBe("NODE_CREDENTIAL_INVALID");
    }
    expect(gateway.executeApplicationGraphql).not.toHaveBeenCalled();
  });

  it("NAS-74 a revoked phone's pass, or any pass while Phone Access is off, is refused by the device check", async () => {
    for (const refusal of [NODE_ACCESS_REFUSALS.deviceRevoked, NODE_ACCESS_REFUSALS.phoneAccessDisabled]) {
      deviceRefusals.set(DEVICE, { ok: false, refusal });
      const response = await graphql(`/rest${passPath()}/backend/graphql`);
      expect(response.statusCode, refusal.code).toBe(403);
      expect(response.json().code, refusal.code).toBe(refusal.code);
      expect((await upgrade(`/ws${passPath()}/backend/notifications`, NULL_ORIGIN)).opened, refusal.code).toBe(false);
    }
    expect(gateway.executeApplicationGraphql).not.toHaveBeenCalled();
    expect(realtime.notifications.connect).not.toHaveBeenCalled();
  });

  it("NAS-74 removing the phone closes the computer screen it watches, and the node's connection to the screen", async () => {
    const socket = new WebSocket(`${wsBase}/ws${passPath()}/computers/cmp_a/desktop?mode=control`, { headers: NULL_ORIGIN });
    socket.on("error", () => undefined);
    const closed = new Promise<{ code: number; reason: string }>((resolve) => socket.once("close", (code, reason) => resolve({ code, reason: String(reason) })));
    await new Promise((resolve) => socket.once("message", resolve));
    const connection = screenConnections.at(-1)!;
    const screenLeft = new Promise((resolve) => connection.once("close", resolve));

    revocationListeners.forEach((listener) => listener({ kind: "phone", id: DEVICE, refusal: NODE_ACCESS_REFUSALS.deviceRevoked }));

    expect(await closed).toEqual({ code: 4403, reason: "REMOTE_ACCESS_DEVICE_REVOKED" });
    await screenLeft;
  });
});
