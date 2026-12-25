/**
 * autobyteus-72 DS-002, DS-004: an application's required extensions behind the node access gate and the page token
 * hook — `GET /rest/applications/:applicationId/required-extensions` (Studio's screens), the page's
 * `GET /rest/application-pages/:applicationId/:pageToken/required-extensions` and the standalone host's
 * `GET /_autobyteus/required-extensions`. The service is a double: the routes, the gate's decision and the answers are
 * under test.
 */
import fastify, { type FastifyInstance } from "fastify";
import type { ApplicationRequiredExtension } from "@autobyteus/application-sdk-contracts";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { registerApplicationPageRestRoutes } from "../../../../../src/api/rest/application-pages.js";
import { registerApplicationRequiredExtensionRoutes } from "../../../../../src/api/rest/application-required-extensions.js";
import { ApplicationPageTokens } from "../../../../../src/application-platform/page-access/application-page-tokens.js";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../../../src/config/fastify-runtime-config.js";
import { registerStandaloneApplicationRest } from "../../../../../src/standalone-application-host/api/register-standalone-application-rest.js";
import { registerTestNodeAccess } from "../../../../helpers/node-access-test-gate.js";

const OWNER = `own_${"o".repeat(43)}`;
const PHONE = `mra_${"p".repeat(43)}`;
const DEVICE = `device_${"1".repeat(32)}`;
const APP = "pkg:desk:computer-desk";
const OTHER_APP = "pkg:other:other-app";
const ENGINE: ApplicationRequiredExtension = { id: "computer-engine", name: "Computer Engine", nameTranslations: { "zh-CN": "电脑引擎" }, state: "off" };
const BODY = { requiredExtensions: [ENGINE] };

const order: string[] = [];
const requiredExtensions = {
  list: vi.fn(async (applicationId: string): Promise<ApplicationRequiredExtension[]> => {
    order.push("list");
    if (applicationId !== APP) throw new Error(`Application '${applicationId}' was not found.`);
    return [ENGINE];
  }),
};
const lifecycle = { awaitReady: async () => { order.push("ready"); } } as never;

beforeEach(() => { vi.clearAllMocks(); order.length = 0; });

describe("an application's required extensions in Studio", () => {
  let app: FastifyInstance;
  const tokens = new ApplicationPageTokens();
  const hostUrl = (applicationId = APP) => `/rest/applications/${encodeURIComponent(applicationId)}/required-extensions`;
  const pageUrl = (token = tokens.tokenFor(APP), applicationId = APP) =>
    `/rest/application-pages/${encodeURIComponent(applicationId)}/${token}/required-extensions`;
  const get = (url: string, headers: Record<string, string> = {}) => app.inject({ method: "GET", url, headers });

  beforeAll(async () => {
    app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
    await registerTestNodeAccess(app, {
      launchCredential: OWNER,
      verifiers: [{ prefix: "mra_", verify: (credential) => credential === PHONE
        ? { ok: true, identity: { kind: "phone", deviceId: DEVICE } }
        : { ok: false, refusal: { code: "NODE_CREDENTIAL_INVALID", message: "no" } as never } }],
      phonePages: { passes: tokens, devices: { verifyDevice: async (deviceId) => ({ ok: true, identity: { kind: "phone", deviceId } }) } },
    });
    await app.register(async (rest) => {
      await registerApplicationPageRestRoutes(rest, {
        pageTokens: tokens, assets: {} as never, gateway: {} as never, lifecycle, computers: {} as never,
        requiredExtensions, agentConversations: {} as never,
      });
      await registerApplicationRequiredExtensionRoutes(rest, requiredExtensions);
    }, { prefix: "/rest" });
    await app.ready();
  });
  afterAll(async () => { await app.close(); });

  it("answers the owner's and a phone's screens with the application's list", async () => {
    for (const credential of [OWNER, PHONE]) {
      const response = await get(hostUrl(), { authorization: `Bearer ${credential}` });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual(BODY);
    }
    expect((await get(hostUrl())).statusCode).toBe(401);
    expect(requiredExtensions.list).toHaveBeenCalledTimes(2);
  });

  it("answers an unknown application 404", async () => {
    const response = await get(hostUrl(OTHER_APP), { authorization: `Bearer ${OWNER}` });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ detail: `Application '${OTHER_APP}' was not found.` });
  });

  it("answers the application's own page, the owner's and a phone's, once the host is ready", async () => {
    const owner = await get(pageUrl(), { authorization: `Bearer ${OWNER}`, origin: "null" });
    expect(owner.statusCode).toBe(200);
    expect(owner.json()).toEqual(BODY);
    expect(owner.headers["access-control-allow-origin"]).toBe("null");
    expect(order).toEqual(["ready", "list"]);

    const phone = await get(pageUrl(tokens.phonePassFor(APP, DEVICE)), { origin: "null" });
    expect(phone.statusCode).toBe(200);
    expect(phone.json()).toEqual(BODY);
  });

  it("gives no page another application's list", async () => {
    const response = await get(pageUrl(tokens.tokenFor(APP), OTHER_APP), { authorization: `Bearer ${OWNER}`, origin: "null" });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: "APPLICATION_PAGE_NOT_FOUND" });
    expect(requiredExtensions.list).not.toHaveBeenCalled();
  });

  it("answers a failed read with no list", async () => {
    requiredExtensions.list.mockRejectedValueOnce(new Error("state unreadable"));
    const response = await get(hostUrl(), { authorization: `Bearer ${OWNER}` });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ detail: "state unreadable" });
  });
});

describe("an application's required extensions in the standalone host", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
    await registerStandaloneApplicationRest(app, {
      selection: { applicationId: APP } as never, lifecycle, gateway: {} as never, computers: {} as never,
      requiredExtensions, agentConversations: {} as never,
    });
    await app.ready();
  });
  afterAll(async () => { await app.close(); });

  it("answers the selected application's list once the host is ready", async () => {
    const response = await app.inject({ method: "GET", url: "/_autobyteus/required-extensions" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(BODY);
    expect(order).toEqual(["ready", "list"]);
    expect(requiredExtensions.list).toHaveBeenCalledExactlyOnceWith(APP);
  });
});
