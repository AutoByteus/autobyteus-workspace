import type { FastifyInstance } from "fastify";
import { getClientIdentity, WEBSOCKET_ACCESS_TOKEN_QUERY_KEY } from "../security/node-access-gate.js";
import { resolveNodeDesktop } from "../../node-desktop/node-desktop-availability.js";
import { DesktopStream, type DesktopTarget, type DesktopViewerSocket } from "../../desktop-streams/desktop-stream.js";
import { parseDesktopStreamQuery } from "../../desktop-streams/desktop-stream-query.js";
import type { DesktopViewers } from "../../desktop-streams/desktop-viewers.js";
import type { DesktopMode } from "../../desktop-streams/rfb-viewer-input-filter.js";
import { registerGatedWebSocketRoute } from "./gated-websocket-route.js";

const LOG_LABEL = "node-desktop";
const INVALID_REQUEST = { code: 4400, reason: "NODE_DESKTOP_INVALID_REQUEST" } as const;
const UNAVAILABLE = { code: 4404, reason: "NODE_DESKTOP_UNAVAILABLE" } as const;
const TOO_MANY_VIEWERS = { code: 4429, reason: "NODE_DESKTOP_TOO_MANY_VIEWERS" } as const;
const NODE_DESKTOP_CLOSES = Object.freeze({
  viewerProtocol: { code: 4400, reason: "NODE_DESKTOP_VIEWER_PROTOCOL" },
  disconnected: { code: 4502, reason: "NODE_DESKTOP_DISCONNECTED" },
});

/**
 * The stream query: exactly one `mode` (`view` or `control`) and at most one access token.
 * Anything else, including a host, port, target or URL, refuses the request.
 */
export const parseNodeDesktopStreamQuery = (requestUrl: string): DesktopMode | null =>
  parseDesktopStreamQuery(requestUrl, { subject: [], optional: [WEBSOCKET_ACCESS_TOKEN_QUERY_KEY] })?.mode ?? null;

/**
 * `/ws/node-desktop?mode=view|control[&access_token=]`: one viewer of this node's node desktop.
 * Order: the node access gate (before this runs) → validate the query → resolve the node desktop →
 * admit the stream into the node's shared viewer registry → start it. Nothing opens towards the desktop
 * before the last step.
 * Close codes: the gate's 4401/4403; 4400 NODE_DESKTOP_INVALID_REQUEST or NODE_DESKTOP_VIEWER_PROTOCOL;
 * 4404 NODE_DESKTOP_UNAVAILABLE; 4429 NODE_DESKTOP_TOO_MANY_VIEWERS; 4502 NODE_DESKTOP_DISCONNECTED. A
 * revoked phone's open stream ends with 4403 and the revocation code (the gate's open-socket registry).
 */
export async function registerNodeDesktopWebsocket(
  app: FastifyInstance,
  options: Readonly<{
    /** The node's one viewer count, shared with the computer desktops (data-contract §2.1). */
    viewers: DesktopViewers;
    resolveTarget?: () => DesktopTarget | null;
  }>,
): Promise<void> {
  const resolveTarget = options.resolveTarget ?? (() => resolveNodeDesktop(process.env));
  registerGatedWebSocketRoute(app, "/ws/node-desktop", (webSocket, req) => {
    const socket = webSocket as unknown as DesktopViewerSocket;
    const refuse = (close: { code: number; reason: string }): void => {
      try {
        socket.close(close.code, close.reason);
      } catch {
        // The viewer socket is already gone.
      }
    };

    const viewer = getClientIdentity(req);
    const mode = parseNodeDesktopStreamQuery(req.url);
    if (!viewer || !mode) return refuse(INVALID_REQUEST);
    const target = resolveTarget();
    if (!target) return refuse(UNAVAILABLE);
    const stream = new DesktopStream({
      socket, target, mode, viewerKind: viewer.kind, closes: NODE_DESKTOP_CLOSES, logLabel: LOG_LABEL,
    });
    const admission = options.viewers.admit(viewer, stream, { mode, logLabel: LOG_LABEL, tooManyReason: TOO_MANY_VIEWERS.reason });
    if (admission !== "admitted") return refuse(TOO_MANY_VIEWERS);
    stream.start();
  });
}
