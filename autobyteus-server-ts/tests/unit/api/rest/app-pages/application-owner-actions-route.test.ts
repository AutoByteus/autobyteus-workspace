/**
 * Owner-only application actions (autobyteus-749 REQ-008, AC-007, NA-7): behind the node access gate, a paired phone's
 * credential cannot stop or reload an application, or change or read its link trust. Since autobyteus-781 (DEC-003,
 * DEC-016) it may start (ensure-ready) and configure one: its configuration save goes to the save without secrets. The
 * reads stay open to it. The services are doubles: only the gate's decision and the route's choice are under test.
 */
import fastify, { type FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../../../src/config/fastify-runtime-config.js";
import { registerApplicationAvailabilityRoutes } from "../../../../../src/api/rest/application-availability.js";
import { registerApplicationConfigurationRoutes } from "../../../../../src/api/rest/application-configuration.js";
import { registerApplicationExecutionResourceRoutes } from "../../../../../src/api/rest/application-execution-resources.js";
import { registerTestNodeAccess } from "../../../../helpers/node-access-test-gate.js";

const OWNER = `own_${"o".repeat(43)}`;
const PHONE = `mra_${"p".repeat(43)}`;
const APP = "/rest/applications/bundle-app__pkg__desk";

const answer = (value: unknown) => vi.fn(async () => value);
const gateway = { getApplicationEngineStatus: answer({ state: "RUNNING" }), enterApplication: answer({ state: "RUNNING" }), stopApplication: answer({ state: "STOPPED" }) };
const availabilityService = { reloadAndReenter: answer({ state: "RUNNING" }) };
const linkSettings = { getLinkSettings: answer({ askBeforeOpening: true }), setLinkSettings: answer({ askBeforeOpening: false }) };
const configuration = { getView: answer({ fields: [] }), saveChanges: answer({ fields: [] }), saveNonSecretChanges: answer({ fields: [] }) };
const executionResources = {
  getApplicationLaunchConfigurationView: answer({ slots: [] }),
  upsertApplicationLaunchOverride: answer({ slots: [] }),
  removeApplicationLaunchOverride: answer({ slots: [] }),
};
const services = [gateway, availabilityService, linkSettings, configuration, executionResources];

const OWNER_ACTIONS: ReadonlyArray<readonly [string, string, unknown?]> = [
  ["POST", `${APP}/backend/stop`],
  ["POST", `${APP}/backend/reload`],
  ["GET", `${APP}/link-settings`],
  ["PUT", `${APP}/link-settings`, { askBeforeOpening: false }],
];
/** autobyteus-781: a phone starts and configures an application. */
const PHONE_WRITES: ReadonlyArray<readonly [string, string, unknown?]> = [
  ["POST", `${APP}/backend/ensure-ready`],
  ["PUT", `${APP}/configuration`, { changes: [] }],
  ["PUT", `${APP}/execution-resource-configurations/writer`, { launchOverride: null }],
  ["DELETE", `${APP}/execution-resource-configurations/writer`],
];
const PHONE_READS: ReadonlyArray<readonly [string, string, unknown?]> = [
  ["GET", `${APP}/backend/status`],
  ["GET", `${APP}/configuration`],
  ["GET", `${APP}/execution-resource-configurations`],
];

describe("application owner actions behind the node access gate", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
    await registerTestNodeAccess(app, {
      launchCredential: OWNER,
      verifiers: [{ prefix: "mra_", verify: (credential) => credential === PHONE
        ? { ok: true, identity: { kind: "phone", deviceId: "phone-1" } }
        : { ok: false, refusal: { code: "NODE_CREDENTIAL_INVALID", message: "no" } as never } }],
    });
    await app.register(async (rest) => {
      await registerApplicationAvailabilityRoutes(rest, {
        gateway: gateway as never,
        availabilityService: availabilityService as never,
        lifecycle: { awaitReady: async () => undefined } as never,
        linkSettings: linkSettings as never,
      });
      await registerApplicationConfigurationRoutes(rest, configuration as never);
      await registerApplicationExecutionResourceRoutes(rest, executionResources as never);
    }, { prefix: "/rest" });
    await app.ready();
  });
  afterAll(async () => { await app.close(); });
  beforeEach(() => { vi.clearAllMocks(); });

  const call = (method: string, url: string, credential: string, payload?: unknown) => app.inject({
    method: method as never,
    url,
    headers: { authorization: `Bearer ${credential}` },
    ...(payload === undefined ? {} : { payload: payload as never }),
  });
  const calledServices = () => services.flatMap((service) => Object.values(service)).filter((fn) => fn.mock.calls.length > 0).length;

  it("NAS-63 refuses a phone credential with NODE_ROUTE_NOT_PERMITTED on stop, reload and link trust, before any service", async () => {
    for (const [method, url, payload] of OWNER_ACTIONS) {
      const response = await call(method, url, PHONE, payload);
      expect(response.statusCode, `${method} ${url}`).toBe(403);
      expect(response.json().code, `${method} ${url}`).toBe("NODE_ROUTE_NOT_PERMITTED");
    }
    expect(calledServices()).toBe(0);
  });

  it("NAS-63 lets an owner credential through to every application action", async () => {
    for (const [method, url, payload] of [...OWNER_ACTIONS, ...PHONE_WRITES]) {
      expect((await call(method, url, OWNER, payload)).statusCode, `${method} ${url}`).toBe(200);
    }
    expect(configuration.saveChanges).toHaveBeenCalledTimes(1);
    expect(configuration.saveNonSecretChanges).not.toHaveBeenCalled();
  });

  it("NAS-75 lets a phone start and configure an application; its configuration save is the save without secrets", async () => {
    for (const [method, url, payload] of PHONE_WRITES) {
      expect((await call(method, url, PHONE, payload)).statusCode, `${method} ${url}`).toBe(200);
    }
    expect(gateway.enterApplication).toHaveBeenCalledTimes(1);
    expect(configuration.saveNonSecretChanges).toHaveBeenCalledWith("bundle-app__pkg__desk", []);
    expect(configuration.saveChanges).not.toHaveBeenCalled();
    expect(executionResources.upsertApplicationLaunchOverride).toHaveBeenCalledTimes(1);
    expect(executionResources.removeApplicationLaunchOverride).toHaveBeenCalledTimes(1);
  });

  it("NAS-63 keeps the application reads and the selection preview open to a phone", async () => {
    for (const [method, url, payload] of PHONE_READS) {
      expect((await call(method, url, PHONE, payload)).statusCode, `${method} ${url}`).toBe(200);
    }
  });
});
