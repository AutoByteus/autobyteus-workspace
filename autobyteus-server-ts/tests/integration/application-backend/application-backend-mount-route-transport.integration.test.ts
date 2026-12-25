import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import fastify, { type FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApplicationBackendMountTransport } from "../../../../autobyteus-application-frontend-sdk/src/create-application-backend-mount-transport.ts";
import { ApplicationBackendApiGatewayService } from "../../../src/application-backend-api-gateway/services/application-backend-api-gateway-service.js";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../src/config/fastify-runtime-config.js";
import type { ApplicationBundle } from "../../../src/application-bundles/domain/models.js";
import { createApplicationEngineTestRuntime } from "./application-engine-test-runtime.js";

const applicationBackendState = vi.hoisted(() => ({
  apiGatewayService: null as ApplicationBackendApiGatewayService | null,
}));

vi.mock("../../../src/application-backend-api-gateway/services/application-backend-api-gateway-service.js", async () => {
  const actual = await vi.importActual<
    typeof import("../../../src/application-backend-api-gateway/services/application-backend-api-gateway-service.js")
  >("../../../src/application-backend-api-gateway/services/application-backend-api-gateway-service.js");
  return {
    ...actual,
    getApplicationBackendApiGatewayService: () => {
      if (!applicationBackendState.apiGatewayService) {
        throw new Error("Integration test API gateway service was not initialized.");
      }
      return applicationBackendState.apiGatewayService;
    },
  };
});

import { registerApplicationPageRestRoutes } from "../../../src/api/rest/application-pages.js";
import { ApplicationPageTokens } from "../../../src/application-platform/page-access/application-page-tokens.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

const APPLICATION_ID = "route-echo-app";
const pageTokens = new ApplicationPageTokens();
/** An application's page path: its backend routes and WebSockets live under it. */
const pagePathOf = (applicationId: string): string =>
  `/application-pages/${encodeURIComponent(applicationId)}/${pageTokens.tokenFor(applicationId)}`;

const createBundle = (applicationRootPath: string): ApplicationBundle => ({
  id: APPLICATION_ID,
  localApplicationId: "route-echo-app",
  packageId: "test-package",
  name: "Route Echo App",
  description: "Application backend route echo fixture",
  iconAssetPath: null,
  runtimeTarget: {
    kind: "AGENT",
    localId: "sample-agent",
    definitionId: "sample-agent-def",
  },
  writable: true,
  applicationRootPath,
  packageRootPath: path.dirname(path.dirname(applicationRootPath)),
  localAgentIds: ["sample-agent"],
  localTeamIds: [],
  agentTools: [],
  entryHtmlRelativePath: "ui/index.html",
  iconRelativePath: null,
  backend: {
    manifestPath: path.join(applicationRootPath, "backend", "bundle.json"),
    manifestRelativePath: "backend/bundle.json",
    entryModulePath: path.join(applicationRootPath, "backend", "dist", "entry.mjs"),
    entryModuleRelativePath: "backend/dist/entry.mjs",
    moduleFormat: "esm",
    distribution: "self-contained",
    targetRuntime: { engine: "node", semver: ">=22 <23" },
    sdkCompatibility: {
      backendDefinitionContractVersion: "7",
      frontendSdkContractVersion: "7",
    },
    supportedExposures: {
      queries: false,
      commands: false,
      routes: true,
      graphql: false,
      notifications: false,
      eventHandlers: false,
      webSockets: false,
    },
    migrationsDirPath: null,
    migrationsDirRelativePath: null,
    assetsDirPath: null,
    assetsDirRelativePath: null,
  },
});

const buildBaseUrl = (address: string | { port: number; address: string }): string => {
  if (typeof address === "string") {
    return address;
  }
  return `http://127.0.0.1:${address.port}`;
};

describe("Application backend mount route transport integration", () => {
  let tempRoot: string;
  let applicationRootPath: string;
  let app: FastifyInstance;
  let baseUrl: string;
  let engineRuntime: ReturnType<typeof createApplicationEngineTestRuntime>;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-route-transport-"));
    applicationRootPath = path.join(tempRoot, "bundle", "applications", "route-echo-app");
    await fs.mkdir(path.join(applicationRootPath, "backend", "dist"), { recursive: true });
    await fs.mkdir(path.join(applicationRootPath, "ui"), { recursive: true });
    await fs.writeFile(path.join(applicationRootPath, "ui", "index.html"), "<!doctype html><html></html>", "utf8");
    await fs.writeFile(
      path.join(applicationRootPath, "backend", "bundle.json"),
      `${JSON.stringify({
        contractVersion: "1",
        entryModule: "backend/dist/entry.mjs",
        moduleFormat: "esm",
        distribution: "self-contained",
        targetRuntime: { engine: "node", semver: ">=22 <23" },
        sdkCompatibility: {
          backendDefinitionContractVersion: "7",
          frontendSdkContractVersion: "7",
        },
        supportedExposures: {
          queries: false,
          commands: false,
          routes: true,
          graphql: false,
          notifications: false,
          eventHandlers: false,
          webSockets: false,
        },
      }, null, 2)}
`,
      "utf8",
    );
    await fs.writeFile(
      path.join(applicationRootPath, "backend", "dist", "entry.mjs"),
      `export default {
  definitionContractVersion: '7',
  routes: [
    {
      method: 'POST',
      path: '/tickets/echo',
      handler: async (request, ctx) => ({
        status: 200,
        body: {
          body: request.body,
          bodyType: Array.isArray(request.body) ? 'array' : request.body === null ? 'null' : typeof request.body,
          requestContext: ctx.requestContext,
        },
      }),
    },
  ],
}\n`,
      "utf8",
    );

    const bundleService = {
      getApplicationById: vi.fn().mockImplementation(async (applicationId: string) =>
        applicationId === APPLICATION_ID ? createBundle(applicationRootPath) : null),
    };

    const storage = createTestApplicationStorage({
      appConfig: {
        getAppDataDir: () => tempRoot,
      } as never,
      applicationBundleService: bundleService as never,
    });
    const storageLifecycleService = storage.storageLifecycleService;

    engineRuntime = createApplicationEngineTestRuntime({
      applicationBundleService: bundleService as never,
      storageLifecycleService,
    });

    applicationBackendState.apiGatewayService = engineRuntime.backendGateway;

    app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
    await app.register(async (restApp) => {
      await registerApplicationPageRestRoutes(restApp, {
        pageTokens,
        assets: {} as never,
        gateway: applicationBackendState.apiGatewayService!,
        lifecycle: { awaitReady: async () => undefined } as never,
        computers: {} as never,
        requiredExtensions: {} as never,
        agentConversations: {} as never,
      });
    }, { prefix: "/rest" });
    await app.listen({ host: "127.0.0.1", port: 0 });
    baseUrl = buildBaseUrl(app.server.address() as { port: number; address: string });
  });

  afterEach(async () => {
    await engineRuntime.engineLauncher.stop(APPLICATION_ID);
    engineRuntime.backendGateway.dispose();
    await app.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
    applicationBackendState.apiGatewayService = null;
  });

  it("round-trips structured JSON route bodies through /backend/routes/*", async () => {
    const transport = createApplicationBackendMountTransport({
      backendBaseUrl: `${baseUrl}/rest${pagePathOf(APPLICATION_ID)}/backend`,
    });

    const response = await transport.invokeRoute({
      requestContext: {
        applicationId: APPLICATION_ID,
      },
      request: {
        method: "POST",
        path: "/tickets/echo",
        headers: {},
        query: {},
        params: {},
        body: {
          hello: "world",
          nested: { count: 2 },
        },
      },
    });

    expect(response).toEqual({
      status: 200,
      body: {
        body: {
          hello: "world",
          nested: { count: 2 },
        },
        bodyType: "object",
        requestContext: {
          applicationId: APPLICATION_ID,
        },
      },
    });
  });
});
