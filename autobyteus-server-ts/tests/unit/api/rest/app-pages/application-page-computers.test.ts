/**
 * autobyteus-752 C1/C3, DS-001, DS-008, UC-009: an application page's computer list behind the node access gate and the
 * page token hook — `GET /rest/application-pages/:applicationId/:pageToken/computers` (Studio) and the standalone host's
 * `GET /_autobyteus/computers`. The services are doubles: the routes, the gate's decision and the answers are under test.
 */
import fastify, { type FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApplicationComputersError, type ApplicationComputer } from "@autobyteus/application-sdk-contracts";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../../../src/config/fastify-runtime-config.js";
import { registerApplicationPageRestRoutes } from "../../../../../src/api/rest/application-pages.js";
import { ApplicationPageTokens } from "../../../../../src/application-platform/page-access/application-page-tokens.js";
import { registerStandaloneApplicationRest } from "../../../../../src/standalone-application-host/api/register-standalone-application-rest.js";
import { StandaloneApplicationComputerService } from "../../../../../src/application-computers/standalone-application-computer-service.js";
import { registerTestNodeAccess } from "../../../../helpers/node-access-test-gate.js";

const OWNER = `own_${"o".repeat(43)}`;
const PHONE = `mra_${"p".repeat(43)}`;
const APP_A = "pkg:desk:computer-desk";
const APP_B = "pkg:other:other-app";
const COMPUTER: ApplicationComputer = { computerId: "cmp_0123456789", state: "ready", kind: "plain", agentRunId: "run-1", bindingId: "binding-1" };

describe("an application page's computer list (Studio)", () => {
  let app: FastifyInstance;
  const tokens = new ApplicationPageTokens();
  const computers = { list: vi.fn(async (applicationId: string) => (applicationId === APP_A ? [COMPUTER] : [])) };
  const pageUrl = (applicationId: string, token = tokens.tokenFor(applicationId)) =>
    `/rest/application-pages/${encodeURIComponent(applicationId)}/${token}/computers`;
  const get = (url: string, headers: Record<string, string>) => app.inject({ method: "GET", url, headers });

  beforeAll(async () => {
    app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
    await registerTestNodeAccess(app, {
      launchCredential: OWNER,
      verifiers: [{ prefix: "mra_", verify: (credential) => credential === PHONE
        ? { ok: true, identity: { kind: "phone", deviceId: "phone-1" } }
        : { ok: false, refusal: { code: "NODE_CREDENTIAL_INVALID", message: "no" } as never } }],
    });
    await app.register(async (rest) => registerApplicationPageRestRoutes(rest, {
      pageTokens: tokens, assets: {} as never, gateway: {} as never, lifecycle: { awaitReady: async () => undefined } as never, computers,
      requiredExtensions: {} as never, agentConversations: {} as never,
    }), { prefix: "/rest" });
    await app.ready();
  });
  afterAll(async () => { await app.close(); });
  beforeEach(() => { vi.clearAllMocks(); });

  it("NAS-70 answers the owner's page (Origin null) 200 with the path's application's computers, with a CORS grant for null", async () => {
    const response = await get(pageUrl(APP_A), { authorization: `Bearer ${OWNER}`, origin: "null" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ computers: [COMPUTER] });
    expect(response.headers["access-control-allow-origin"]).toBe("null");
    expect(computers.list).toHaveBeenCalledExactlyOnceWith(APP_A);
  });

  it("NAS-70 a page token of another application is 404 APPLICATION_PAGE_NOT_FOUND and lists nothing", async () => {
    const response = await get(pageUrl(APP_B, tokens.tokenFor(APP_A)), { authorization: `Bearer ${OWNER}`, origin: "null" });
    expect(response.statusCode).toBe(404);
    expect(computers.list).not.toHaveBeenCalled();
  });

  it("NAS-71 a paired phone gets the path's application's computers (autobyteus-986); no credential is 401 before the service", async () => {
    expect((await get(pageUrl(APP_A), {})).statusCode).toBe(401);
    expect(computers.list).not.toHaveBeenCalled();
    const phone = await get(pageUrl(APP_A), { authorization: `Bearer ${PHONE}` });
    expect(phone.statusCode).toBe(200);
    expect(phone.json()).toEqual({ computers: [COMPUTER] });
    expect(computers.list).toHaveBeenCalledExactlyOnceWith(APP_A);
  });

  it("a failure of the service is not a contract answer (the page reads it as COMPUTERS_UNAVAILABLE)", async () => {
    computers.list.mockRejectedValueOnce(new Error("records unreadable"));
    const response = await get(pageUrl(APP_A), { authorization: `Bearer ${OWNER}` });
    expect(response.statusCode).toBe(500);
    expect(response.json()).not.toHaveProperty("computers");
  });
});

describe("the standalone host's computer list (DS-008)", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = fastify();
    await registerStandaloneApplicationRest(app, {
      selection: { applicationId: APP_A } as never,
      lifecycle: { getState: () => "ready", getFailure: () => null, awaitReady: async () => undefined } as never,
      gateway: {} as never,
      computers: new StandaloneApplicationComputerService(),
      requiredExtensions: {} as never,
      agentConversations: {} as never,
    });
    await app.ready();
  });
  afterAll(async () => { await app.close(); });

  it("answers 409 COMPUTERS_NEED_STUDIO with its message", async () => {
    const response = await app.inject({ method: "GET", url: "/_autobyteus/computers" });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ code: "COMPUTERS_NEED_STUDIO", message: "Computers need AutoByteus Studio." });
  });

  it("any other refusal of the service is a 409 with its code too", async () => {
    const other = fastify();
    await registerStandaloneApplicationRest(other, {
      selection: { applicationId: APP_A } as never, lifecycle: {} as never, gateway: {} as never,
      computers: { list: async () => { throw new ApplicationComputersError("COMPUTER_NOT_FOUND", "no such computer"); } },
      requiredExtensions: {} as never,
      agentConversations: {} as never,
    });
    const response = await other.inject({ method: "GET", url: "/_autobyteus/computers" });
    expect(response.json()).toEqual({ code: "COMPUTER_NOT_FOUND", message: "no such computer" });
    await other.close();
  });
});
