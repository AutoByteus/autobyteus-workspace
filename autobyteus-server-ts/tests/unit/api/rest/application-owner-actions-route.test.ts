/**
 * Owner-only application actions (autobyteus-749 REQ-008, AC-007, NA-7): behind the node access gate, a paired phone's
 * credential cannot start, stop, reload or configure an application, or change its link trust; the reads and the
 * selection preview stay open to it. The services are doubles: only the gate's decision is under test.
 */
import fastify, { type FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../../src/api/fastify-runtime-config.js";
import { registerApplicationAvailabilityRoutes } from "../../../../src/api/rest/application-availability.js";
import { registerApplicationConfigurationRoutes } from "../../../../src/api/rest/application-configuration.js";
import { registerApplicationExecutionResourceRoutes } from "../../../../src/api/rest/application-execution-resources.js";
import { registerTestNodeAccess } from "../../../helpers/node-access-test-gate.js";

const OWNER = `own_${"o".repeat(43)}`;
const PHONE = `mra_${"p".repeat(43)}`;
const APP = "/rest/applications/bundle-app__pkg__desk";

const answer = (value: unknown) => vi.fn(async () => value);
const gateway = { getApplicationEngineStatus: answer({ state: "RUNNING" }), enterApplication: answer({ state: "RUNNING" }), stopApplication: answer({ state: "STOPPED" }) };
const availabilityService = { reloadAndReenter: answer({ state: "RUNNING" }) };
const linkSettings = { getLinkSettings: answer({ askBeforeOpening: true }), setLinkSettings: answer({ askBeforeOpening: false }) };
const configuration = { getView: answer({ fields: [] }), saveChanges: answer({ fields: [] }) };
const executionResources = {
  getApplicationLaunchConfigurationView: answer({ slots: [] }),
  previewSelectedApplicationResource: answer({ preview: true }),
  listAvailableExecutionResources: answer([]),
  upsertApplicationLaunchOverride: answer({ slots: [] }),
  removeApplicationLaunchOverride: answer({ slots: [] }),
};
const services = [gateway, availabilityService, linkSettings, configuration, executionResources];

const OWNER_ACTIONS: ReadonlyArray<readonly [string, string, unknown?]> = [
  ["POST", `${APP}/backend/ensure-ready`],
  ["POST", `${APP}/backend/stop`],
  ["POST", `${APP}/backend/reload`],
  ["PUT", `${APP}/configuration`, { changes: [] }],
  ["PUT", `${APP}/execution-resource-configurations/writer`, { executionResourceRef: null }],
  ["DELETE", `${APP}/execution-resource-configurations/writer`],
  ["GET", `${APP}/link-settings`],
  ["PUT", `${APP}/link-settings`, { askBeforeOpening: false }],
];
const PHONE_READS: ReadonlyArray<readonly [string, string, unknown?]> = [
  ["GET", `${APP}/backend/status`],
  ["GET", `${APP}/configuration`],
  ["GET", `${APP}/execution-resource-configurations`],
  ["GET", `${APP}/available-execution-resources`],
  ["POST", `${APP}/execution-resource-configurations/writer/selection-preview`, { executionResourceRef: { kind: "agent" } }],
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

  it("NAS-63 refuses a phone credential with NODE_ROUTE_NOT_PERMITTED on every application action, before any service", async () => {
    for (const [method, url, payload] of OWNER_ACTIONS) {
      const response = await call(method, url, PHONE, payload);
      expect(response.statusCode, `${method} ${url}`).toBe(403);
      expect(response.json().code, `${method} ${url}`).toBe("NODE_ROUTE_NOT_PERMITTED");
    }
    expect(calledServices()).toBe(0);
  });

  it("NAS-63 lets an owner credential through to every application action", async () => {
    for (const [method, url, payload] of OWNER_ACTIONS) {
      expect((await call(method, url, OWNER, payload)).statusCode, `${method} ${url}`).toBe(200);
    }
  });

  it("NAS-63 keeps the application reads and the selection preview open to a phone", async () => {
    for (const [method, url, payload] of PHONE_READS) {
      expect((await call(method, url, PHONE, payload)).statusCode, `${method} ${url}`).toBe(200);
    }
  });
});
