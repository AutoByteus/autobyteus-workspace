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
import { registerApplicationPageComputerDesktopWebsocket } from "./application-page-computer-desktop.js";
import type { DesktopViewers } from "../../desktop-streams/desktop-viewers.js";

/**
 * An application page's WebSockets, under its page path: backend notifications, the application's own WebSocket routes
 * agent communication and its computers' screens (autobyteus-752). The page token hook refuses a wrong token or phone page
 * pass with 404, so such an upgrade is never accepted. A paired phone opens the first three with its page pass
 * (autobyteus-781); the computers' screens stay the owner's.
 */
export async function registerApplicationPageWebsocketRoutes(
  app: FastifyInstance,
  dependencies: {
    pageTokens: ApplicationPageTokens;
    application: ApplicationPlatformRealtimeContracts;
    lifecycle: ApplicationPlatformLifecycleReadiness;
    /** The node's one viewer count, shared with the node desktop and Studio's computer screens (O-6). */
    viewers: DesktopViewers;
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
    await registerApplicationPageComputerDesktopWebsocket(pages, {
      viewers: dependencies.viewers,
      computers: dependencies.application.computers,
      lifecycle: dependencies.lifecycle,
    });
  });
}
