import type { FastifyInstance } from "fastify";
import type { ApplicationPageTokens } from "../../application-platform/page-access/application-page-tokens.js";
import type {
  ApplicationPlatformLifecycleReadiness,
  ApplicationPlatformRealtimeContracts,
} from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import { createApplicationPageTokenHook } from "../rest/application-pages.js";
import { registerApplicationAgentCommunicationWebsocket } from "./application-agent-communication.js";
import { registerApplicationBackendNotificationWebsocket } from "./application-backend-notifications.js";
import { registerApplicationBackendWebsocket } from "./application-backends.js";

/**
 * An application page's WebSockets, under its page path: backend notifications, the application's own WebSocket routes
 * and agent communication. The page token hook refuses a wrong token with 404, so such an upgrade is never accepted.
 */
export async function registerApplicationPageWebsocketRoutes(
  app: FastifyInstance,
  dependencies: {
    pageTokens: ApplicationPageTokens;
    application: ApplicationPlatformRealtimeContracts;
    lifecycle: ApplicationPlatformLifecycleReadiness;
  },
): Promise<void> {
  await app.register(async (pages) => {
    pages.addHook("onRequest", createApplicationPageTokenHook(dependencies.pageTokens));
    await registerApplicationBackendNotificationWebsocket(pages, {
      notificationHub: dependencies.application.notifications,
      lifecycle: dependencies.lifecycle,
    });
    await registerApplicationBackendWebsocket(pages, {
      gateway: dependencies.application.backend,
      lifecycle: dependencies.lifecycle,
    });
    await registerApplicationAgentCommunicationWebsocket(pages, {
      agentCommunicationService: dependencies.application.agentCommunication,
      lifecycle: dependencies.lifecycle,
    });
  });
}
