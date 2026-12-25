import fastify from "fastify";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../../../src/config/fastify-runtime-config.js";

const applicationBackendApiGatewayMock = {
  getApplicationEngineStatus: vi.fn(),
  invokeApplicationQuery: vi.fn(),
};
const applicationLifecycleMock = {
  awaitReady: vi.fn(),
};

import { registerApplicationPageRestRoutes } from "../../../../../src/api/rest/application-pages.js";
import { ApplicationPageTokens } from "../../../../../src/application-platform/page-access/application-page-tokens.js";
import { registerApplicationAvailabilityRoutes } from "../../../../../src/api/rest/application-availability.js";

const LONG_APPLICATION_ID =
  "bundle-app__6170706c69636174696f6e2d6c6f63616c3a25324655736572732532466e6f726d792532466175746f6279746575735f6f72672532466175746f6279746575732d776f726b74726565732532466170706c69636174696f6e2d62756e646c652d6167656e742d6172636869746563747572652d616e616c797369732d696d706c656d656e746174696f6e2532466170706c69636174696f6e7325324662726965662d73747564696f25324664697374253246696d706f727461626c652d7061636b616765__62726965662d73747564696f";

describe("application backend REST routes under /rest prefix", () => {
  beforeEach(() => {
    applicationBackendApiGatewayMock.getApplicationEngineStatus.mockReset();
    applicationBackendApiGatewayMock.invokeApplicationQuery.mockReset();
    applicationLifecycleMock.awaitReady.mockReset();
    applicationLifecycleMock.awaitReady.mockResolvedValue(undefined);
  });

  it("serves status for long imported application ids through the parent /rest prefix", async () => {
    applicationBackendApiGatewayMock.getApplicationEngineStatus.mockResolvedValue({
      applicationId: LONG_APPLICATION_ID,
      state: "ready",
    });

    const app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
    await app.register(async (restApp) => {
      await registerApplicationAvailabilityRoutes(restApp, {
        gateway: applicationBackendApiGatewayMock as never,
        lifecycle: applicationLifecycleMock as never,
        availabilityService: {} as never,
        linkSettings: {} as never,
      });
    }, { prefix: "/rest" });

    const response = await app.inject({
      method: "GET",
      url: `/rest/applications/${LONG_APPLICATION_ID}/backend/status`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      applicationId: LONG_APPLICATION_ID,
      state: "ready",
    });
    expect(applicationBackendApiGatewayMock.getApplicationEngineStatus).toHaveBeenCalledWith(LONG_APPLICATION_ID);
    expect(applicationLifecycleMock.awaitReady).toHaveBeenCalledTimes(1);
  });

  it("serves query calls for long imported application ids under their page path through the parent /rest prefix", async () => {
    const pageTokens = new ApplicationPageTokens();
    applicationBackendApiGatewayMock.invokeApplicationQuery.mockResolvedValue({
      briefs: [{ briefId: "brief::session-1" }],
    });

    const app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
    await app.register(async (restApp) => {
      await registerApplicationPageRestRoutes(restApp, {
        pageTokens,
        assets: {} as never,
        gateway: applicationBackendApiGatewayMock as never,
        lifecycle: applicationLifecycleMock as never,
        computers: {} as never,
        requiredExtensions: {} as never,
        agentConversations: {} as never,
      });
    }, { prefix: "/rest" });

    const response = await app.inject({
      method: "POST",
      url: `/rest/application-pages/${LONG_APPLICATION_ID}/${pageTokens.tokenFor(LONG_APPLICATION_ID)}/backend/queries/briefs.list`,
      payload: {
        requestContext: {
          applicationId: LONG_APPLICATION_ID,
        },
        input: { includeArchived: false },
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      result: {
        briefs: [{ briefId: "brief::session-1" }],
      },
    });
    expect(applicationBackendApiGatewayMock.invokeApplicationQuery).toHaveBeenCalledWith(
      LONG_APPLICATION_ID,
      "briefs.list",
      {
        applicationId: LONG_APPLICATION_ID,
      },
      { includeArchived: false },
    );
    expect(applicationLifecycleMock.awaitReady).toHaveBeenCalledTimes(1);
  });
});
