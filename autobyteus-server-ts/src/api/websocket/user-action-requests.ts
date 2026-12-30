import type { FastifyInstance } from "fastify";
import type { UserActionRequestsFeed } from "../../user-action-requests/user-action-requests-feed.js";
import { registerGatedWebSocketRoute } from "./gated-websocket-route.js";

/**
 * `/ws/user-action-requests` (autobyteus-1016): which agents of this node wait for the user, server → client, the whole
 * list on connect and on every change. Owner windows and paired phones.
 */
export async function registerUserActionRequestsWebsocket(
  app: FastifyInstance,
  feed: Pick<UserActionRequestsFeed, "subscribe">,
): Promise<void> {
  registerGatedWebSocketRoute(app, "/ws/user-action-requests", (socket) => {
    const unsubscribe = feed.subscribe((message) => socket.send(JSON.stringify(message)));
    socket.on("close", unsubscribe);
    socket.on("error", unsubscribe);
  });
}
