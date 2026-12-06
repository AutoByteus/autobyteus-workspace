import type { FastifyInstance } from "fastify";
import type { ApplicationPlatformRealtimeContracts } from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import { registerGatedWebSocketRoute } from "./gated-websocket-route.js";

export type {
  RunningApplication,
  RunningApplicationsMessage,
} from "../../application-orchestration/services/running-applications-feed.js";

/**
 * `/ws/applications/running` (autobyteus-732, record F): the node's running applications, server → client, on connect
 * and on every change. Owner windows only: not a phone route (NA-7). It does not wait for the application platform:
 * while it starts or is held it sends an empty list.
 */
export async function registerRunningApplicationsWebsocket(
  app: FastifyInstance,
  feed: ApplicationPlatformRealtimeContracts["runningApplications"],
): Promise<void> {
  registerGatedWebSocketRoute(app, "/ws/applications/running", (socket) => {
    const unsubscribe = feed.subscribe((message) => socket.send(JSON.stringify(message)));
    socket.on("close", unsubscribe);
    socket.on("error", unsubscribe);
  });
}
