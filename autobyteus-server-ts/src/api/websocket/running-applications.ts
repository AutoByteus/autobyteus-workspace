import type { FastifyInstance } from "fastify";
import type { ApplicationPlatformRealtimeContracts } from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import { registerGatedWebSocketRoute } from "./gated-websocket-route.js";

export type {
  RunningApplication,
  RunningApplicationsMessage,
} from "../../application-orchestration/services/running-applications-feed.js";

/**
 * `/ws/applications/running` (autobyteus-732, record F): the node's running applications, server → client, on connect
 * and on every change, with the node's instance ID. Owner windows and paired phones (autobyteus-781: a phone tells a
 * node restart and a stop from it). It does not wait for the application platform: while it starts or is held it sends
 * an empty list.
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
