import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import fastify, { type FastifyInstance } from "fastify";
import websocket from "@fastify/websocket";
import WebSocket from "ws";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApplicationBackendApiGatewayService } from "../../../src/application-backend-api-gateway/services/application-backend-api-gateway-service.js";
import {
  ApplicationBackendNotificationHub,
  type ApplicationBackendNotificationStreamMessage,
} from "../../../src/application-backend-api-gateway/notifications/application-backend-notification-hub.js";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../src/config/fastify-runtime-config.js";
import type { ApplicationBundle } from "../../../src/application-bundles/domain/models.js";
import { createApplicationEngineTestRuntime } from "./application-engine-test-runtime.js";

const applicationBackendState = vi.hoisted(() => ({
  apiGatewayService: null as ApplicationBackendApiGatewayService | null,
  notificationHub: null as ApplicationBackendNotificationHub | null,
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

vi.mock("../../../src/application-backend-api-gateway/notifications/application-backend-notification-hub.js", async () => {
  const actual = await vi.importActual<
    typeof import("../../../src/application-backend-api-gateway/notifications/application-backend-notification-hub.js")
  >("../../../src/application-backend-api-gateway/notifications/application-backend-notification-hub.js");
  return {
    ...actual,
    getApplicationBackendNotificationHub: () => {
      if (!applicationBackendState.notificationHub) {
        throw new Error("Integration test notification hub was not initialized.");
      }
      return applicationBackendState.notificationHub;
    },
  };
});

import { registerApplicationPageRestRoutes } from "../../../src/api/rest/application-pages.js";
import { registerApplicationAvailabilityRoutes } from "../../../src/api/rest/application-availability.js";
import { registerApplicationPageWebsocketRoutes } from "../../../src/api/websocket/application-pages.js";
import { DesktopViewers } from "../../../src/desktop-streams/desktop-viewers.js";
import { ApplicationPageTokens } from "../../../src/application-platform/page-access/application-page-tokens.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

const APPLICATION_ID = "app-1";
const pageTokens = new ApplicationPageTokens();
/** The application's page path: its backend routes and WebSockets live under it. */
const PAGE_PATH = `/application-pages/${APPLICATION_ID}/${pageTokens.tokenFor(APPLICATION_ID)}`;

const createBundle = (applicationRootPath: string): ApplicationBundle => ({
  id: APPLICATION_ID,
  localApplicationId: "sample-app",
  packageId: "test-package",
  name: "Sample App",
  description: "Sample application backend validation fixture",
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
      queries: true,
      commands: true,
      routes: true,
      graphql: true,
      notifications: true,
      eventHandlers: true,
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

const waitForSocketOpen = async (socket: WebSocket): Promise<void> =>
  new Promise((resolve, reject) => {
    if (socket.readyState === WebSocket.OPEN) {
      resolve();
      return;
    }

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("Timed out waiting for websocket open."));
    }, 5_000);

    const cleanup = () => {
      clearTimeout(timer);
      socket.off("open", onOpen);
      socket.off("error", onError);
    };

    const onOpen = () => {
      cleanup();
      resolve();
    };

    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };

    socket.once("open", onOpen);
    socket.once("error", onError);
  });

const waitForMessage = async (
  messages: ApplicationBackendNotificationStreamMessage[],
  socket: WebSocket,
  predicate: (message: ApplicationBackendNotificationStreamMessage) => boolean,
  label: string,
): Promise<ApplicationBackendNotificationStreamMessage> =>
  new Promise((resolve, reject) => {
    const existing = messages.find(predicate);
    if (existing) {
      resolve(existing);
      return;
    }

    const timer = setTimeout(() => {
      cleanup();
      const preview = JSON.stringify(messages.slice(-3));
      reject(new Error(`Timed out waiting for websocket message '${label}'. preview='${preview}'`));
    }, 5_000);

    const cleanup = () => {
      clearTimeout(timer);
      socket.off("message", onMessage);
      socket.off("error", onError);
    };

    const onMessage = (raw: WebSocket.RawData) => {
      const parsed = JSON.parse(String(raw)) as ApplicationBackendNotificationStreamMessage;
      if (predicate(parsed)) {
        cleanup();
        resolve(parsed);
      }
    };

    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };

    socket.on("message", onMessage);
    socket.once("error", onError);
  });

describe("Application backend REST/WS integration", () => {
  let tempRoot: string;
  let applicationRootPath: string;
  let app: FastifyInstance;
  let baseUrl: string;
  let engineRuntime: ReturnType<typeof createApplicationEngineTestRuntime>;
  let notificationSocket: WebSocket | null;
  let notificationMessages: ApplicationBackendNotificationStreamMessage[];

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-application-backend-"));
    applicationRootPath = path.join(tempRoot, "bundle", "applications", "sample-app");
    await fs.mkdir(path.join(applicationRootPath, "backend", "dist"), { recursive: true });
    await fs.mkdir(path.join(applicationRootPath, "ui"), { recursive: true });
    await fs.writeFile(path.join(applicationRootPath, "ui", "index.html"), "<!doctype html><html></html>", "utf8");
    await fs.writeFile(
      path.join(applicationRootPath, "backend", "dist", "entry.mjs"),
      `import { DatabaseSync } from 'node:sqlite'

const ensureTables = (storage) => {
  const db = new DatabaseSync(storage.appDatabasePath)
  try {
    db.exec(\`
      CREATE TABLE IF NOT EXISTS handled_events (
        event_id TEXT PRIMARY KEY,
        attempt_number INTEGER NOT NULL,
        family TEXT NOT NULL
      );
    \`)
  } finally {
    db.close()
  }
}

export default {
  definitionContractVersion: '7',
  lifecycle: {
    onStart(ctx) {
      ensureTables(ctx.storage)
    },
  },
  queries: {
    'tickets.get': async (input, ctx) => {
      ensureTables(ctx.storage)
      const db = new DatabaseSync(ctx.storage.appDatabasePath)
      try {
        const handledEvents = db.prepare(
          'SELECT event_id AS eventId, attempt_number AS attemptNumber, family FROM handled_events ORDER BY event_id ASC'
        ).all()
        await ctx.publishNotification('query.called', {
          input,
          requestContext: ctx.requestContext,
        })
        return {
          input,
          requestContext: ctx.requestContext,
          appDatabasePath: ctx.storage.appDatabasePath,
          handledEvents,
        }
      } finally {
        db.close()
      }
    },
  },
  commands: {
    'tickets.create': async (input, ctx) => {
      await ctx.publishNotification('command.called', {
        input,
        requestContext: ctx.requestContext,
      })
      return {
        ok: true,
        input,
        requestContext: ctx.requestContext,
      }
    },
  },
  routes: [
    {
      method: 'GET',
      path: '/tickets/:id',
      handler: async (request, ctx) => {
        await ctx.publishNotification('route.called', {
          params: request.params,
          query: request.query,
          requestContext: ctx.requestContext,
        })
        return {
          status: 200,
          headers: {
            'x-ticket-id': request.params.id,
          },
          body: {
            params: request.params,
            query: request.query,
            requestContext: ctx.requestContext,
          },
        }
      },
    },
  ],
  graphql: {
    async execute(request, ctx) {
      await ctx.publishNotification('graphql.called', {
        operationName: request.operationName ?? null,
        requestContext: ctx.requestContext,
      })
      return {
        query: request.query,
        variables: request.variables ?? null,
        requestContext: ctx.requestContext,
      }
    },
  },
  eventHandlers: {
    async artifact(envelope, ctx) {
      ensureTables(ctx.storage)
      const db = new DatabaseSync(ctx.storage.appDatabasePath)
      try {
        db.prepare(
          'INSERT OR REPLACE INTO handled_events (event_id, attempt_number, family) VALUES (?, ?, ?)'
        ).run(
          envelope.event.eventId,
          envelope.delivery.attemptNumber,
          envelope.event.family,
        )
      } finally {
        db.close()
      }
      await ctx.publishNotification('event.called', {
        eventId: envelope.event.eventId,
        attemptNumber: envelope.delivery.attemptNumber,
      })
    },
  },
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

    applicationBackendState.notificationHub = new ApplicationBackendNotificationHub();
    engineRuntime = createApplicationEngineTestRuntime({
      applicationBundleService: bundleService as never,
      storageLifecycleService,
      notificationHub: applicationBackendState.notificationHub,
    });
    applicationBackendState.apiGatewayService = engineRuntime.backendGateway;

    app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
    await app.register(websocket);
    await app.register(async (restApp) => {
      const lifecycle = { awaitReady: async () => undefined } as never;
      await registerApplicationAvailabilityRoutes(restApp, {
        gateway: applicationBackendState.apiGatewayService!,
        availabilityService: { reloadAndReenter: vi.fn() } as never,
        lifecycle,
        linkSettings: {} as never,
      });
      await registerApplicationPageRestRoutes(restApp, {
        pageTokens,
        assets: {} as never,
        gateway: applicationBackendState.apiGatewayService!,
        lifecycle,
        computers: {} as never,
        requiredExtensions: {} as never,
        agentConversations: {} as never,
      });
    }, { prefix: "/rest" });
    await registerApplicationPageWebsocketRoutes(app, {
      pageTokens,
      application: {
        notifications: applicationBackendState.notificationHub!,
        backend: applicationBackendState.apiGatewayService!,
        agentCommunication: {} as never,
        runningApplications: { subscribe: () => () => undefined },
        computers: {} as never,
      },
      lifecycle: { awaitReady: async () => undefined } as never,
      viewers: new DesktopViewers(),
    });
    await app.listen({ host: "127.0.0.1", port: 0 });
    baseUrl = buildBaseUrl(app.server.address() as { port: number; address: string });
    notificationSocket = null;
    notificationMessages = [];
  });

  afterEach(async () => {
    if (notificationSocket && notificationSocket.readyState === WebSocket.OPEN) {
      notificationSocket.close();
    }
    await engineRuntime.engineLauncher.stop(APPLICATION_ID);
    engineRuntime.backendGateway.dispose();
    await app.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
    applicationBackendState.apiGatewayService = null;
    applicationBackendState.notificationHub = null;
  });

  it("starts the app worker through the REST boundary and streams backend notifications over websocket", async () => {
    notificationSocket = new WebSocket(
      `${baseUrl.replace("http://", "ws://")}/ws${PAGE_PATH}/backend/notifications`,
    );
    notificationSocket.on("message", (raw) => {
      notificationMessages.push(JSON.parse(String(raw)) as ApplicationBackendNotificationStreamMessage);
    });
    await waitForSocketOpen(notificationSocket);

    const connectedMessage = await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) => message.type === "connected" && message.applicationId === APPLICATION_ID,
      "connected",
    );
    expect(connectedMessage).toEqual({
      type: "connected",
      applicationId: APPLICATION_ID,
    });

    const stoppedStatusResponse = await fetch(`${baseUrl}/rest/applications/${APPLICATION_ID}/backend/status`);
    expect(stoppedStatusResponse.status).toBe(200);
    expect(await stoppedStatusResponse.json()).toEqual({
      applicationId: APPLICATION_ID,
      state: "stopped",
      ready: false,
      startedAt: null,
      lastFailure: null,
      exposures: null,
    });

    const queryResponse = await fetch(
      `${baseUrl}/rest${PAGE_PATH}/backend/queries/tickets.get`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          requestContext: {
            applicationId: APPLICATION_ID,
          },
          input: {
            ticketId: "t-1",
          },
        }),
      },
    );
    expect(queryResponse.status).toBe(200);
    const queryJson = await queryResponse.json() as {
      result: {
        input: { ticketId: string };
        requestContext: { applicationId: string };
        appDatabasePath: string;
        handledEvents: unknown[];
      };
    };
    expect(queryJson.result).toMatchObject({
      input: { ticketId: "t-1" },
      requestContext: {
        applicationId: APPLICATION_ID,
      },
      handledEvents: [],
    });
    // Short folders (REQ-012): the folder is named by the local application ID.
    expect(queryJson.result.appDatabasePath).toContain(path.join("applications", "sample-app", "db", "app.sqlite"));

    const queryNotification = await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) =>
        message.type === "notification"
        && message.notification.topic === "query.called"
        && (message.notification.payload as { requestContext?: { applicationId?: string } }).requestContext
          ?.applicationId === APPLICATION_ID,
      "query.called",
    );
    expect(queryNotification).toMatchObject({
      type: "notification",
      notification: {
        applicationId: APPLICATION_ID,
        topic: "query.called",
      },
    });

    const commandResponse = await fetch(
      `${baseUrl}/rest${PAGE_PATH}/backend/commands/tickets.create`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          input: {
            title: "Create ticket",
          },
        }),
      },
    );
    expect(commandResponse.status).toBe(200);
    expect(await commandResponse.json()).toEqual({
      result: {
        ok: true,
        input: {
          title: "Create ticket",
        },
        requestContext: {
          applicationId: APPLICATION_ID,
        },
      },
    });

    await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) =>
        message.type === "notification"
        && message.notification.topic === "command.called"
        && (message.notification.payload as { requestContext?: { applicationId?: string } }).requestContext
          ?.applicationId === APPLICATION_ID,
      "command.called",
    );

    const routeResponse = await fetch(
      `${baseUrl}/rest${PAGE_PATH}/backend/routes/tickets/t-9?draft=true`,
    );
    expect(routeResponse.status).toBe(200);
    expect(routeResponse.headers.get("x-ticket-id")).toBe("t-9");
    expect(await routeResponse.json()).toEqual({
      params: { id: "t-9" },
      query: {
        draft: "true",
      },
      requestContext: {
        applicationId: APPLICATION_ID,
      },
    });

    await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) =>
        message.type === "notification"
        && message.notification.topic === "route.called"
        && (message.notification.payload as { requestContext?: { applicationId?: string } }).requestContext
          ?.applicationId === APPLICATION_ID,
      "route.called",
    );

    const graphqlResponse = await fetch(
      `${baseUrl}/rest${PAGE_PATH}/backend/graphql`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          requestContext: {
            applicationId: APPLICATION_ID,
          },
          request: {
            query: "query Ping($id: ID!) { ping(id: $id) }",
            operationName: "Ping",
            variables: {
              id: "g-1",
            },
          },
        }),
      },
    );
    expect(graphqlResponse.status).toBe(200);
    expect(await graphqlResponse.json()).toEqual({
      result: {
        query: "query Ping($id: ID!) { ping(id: $id) }",
        variables: {
          id: "g-1",
        },
        requestContext: {
          applicationId: APPLICATION_ID,
        },
      },
    });

    await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) =>
        message.type === "notification"
        && message.notification.topic === "graphql.called"
        && (message.notification.payload as { requestContext?: { applicationId?: string } }).requestContext
          ?.applicationId === APPLICATION_ID,
      "graphql.called",
    );

    const readyStatusResponse = await fetch(`${baseUrl}/rest/applications/${APPLICATION_ID}/backend/status`);
    expect(readyStatusResponse.status).toBe(200);
    expect(await readyStatusResponse.json()).toEqual({
      applicationId: APPLICATION_ID,
      state: "ready",
      ready: true,
      startedAt: expect.any(String),
      lastFailure: null,
      exposures: {
        supportedExposures: {
          queries: true,
          commands: true,
          routes: true,
          graphql: true,
          notifications: true,
          eventHandlers: true,
          webSockets: false,
        },
        queries: ["tickets.get"],
        commands: ["tickets.create"],
        routes: [{ method: "GET", path: "/tickets/:id" }],
        graphql: true,
        notifications: true,
        eventHandlers: [],
        agentTools: [],
        webSocketRoutes: [],
      },
    });
  }, 20_000);

  it("keeps the REST boundary app-scoped by taking application identity from the route, not the body", async () => {
    const response = await fetch(
      `${baseUrl}/rest${PAGE_PATH}/backend/commands/tickets.create`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          requestContext: {
            applicationId: "other-app",
          },
          input: {
            title: "Hello",
          },
        }),
      },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      result: {
        ok: true,
        input: {
          title: "Hello",
        },
        requestContext: {
          applicationId: APPLICATION_ID,
        },
      },
    });
  });
});
