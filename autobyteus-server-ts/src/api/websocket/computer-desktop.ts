import type { FastifyInstance } from "fastify";
import { getClientIdentity, WEBSOCKET_ACCESS_TOKEN_QUERY_KEY } from "../security/node-access-gate.js";
import type { ComputerManager } from "../../computers/computer-manager.js";
import { DesktopStream, type DesktopViewerSocket } from "../../desktop-streams/desktop-stream.js";
import { parseDesktopStreamQuery, type DesktopStreamQuery } from "../../desktop-streams/desktop-stream-query.js";
import type { DesktopViewers } from "../../desktop-streams/desktop-viewers.js";
import { registerGatedWebSocketRoute } from "./gated-websocket-route.js";

const LOG_LABEL = "computer-desktop";
const COMPUTER_ID_KEY = "computerId";
const INVALID_REQUEST = { code: 4400, reason: "COMPUTER_DESKTOP_INVALID_REQUEST" } as const;
const UNAVAILABLE = { code: 4404, reason: "COMPUTER_DESKTOP_UNAVAILABLE" } as const;
const TOO_MANY_VIEWERS = { code: 4429, reason: "COMPUTER_DESKTOP_TOO_MANY_VIEWERS" } as const;
const COMPUTER_DESKTOP_CLOSES = Object.freeze({
  viewerProtocol: { code: 4400, reason: "COMPUTER_DESKTOP_VIEWER_PROTOCOL" },
  disconnected: { code: 4502, reason: "COMPUTER_DESKTOP_DISCONNECTED" },
});

/**
 * The stream query: exactly one `computerId`, exactly one `mode` (`view` or `control`) and at most one access token.
 * Anything else, including a host, port, target or URL, refuses the request.
 */
export const parseComputerDesktopStreamQuery = (requestUrl: string): DesktopStreamQuery | null =>
  parseDesktopStreamQuery(requestUrl, { subject: [COMPUTER_ID_KEY], optional: [WEBSOCKET_ACCESS_TOKEN_QUERY_KEY] });

/**
 * `/ws/computer-desktop?computerId=<id>&mode=view|control[&access_token=]`: one viewer of a computer's screen
 * (data-contract §2.1, DS-005). The owner only: the route is not a phone WebSocket route.
 * Order: the node access gate (before this runs) → validate the query → the computer's screen while it is ready →
 * admit the stream into the node's shared viewer registry (one count with the node desktop) → start it. Control-mode
 * input the filter forwards is use of the computer (`noteControlInput`); watching is not.
 * Close codes: the gate's 4401/4403; 4400 COMPUTER_DESKTOP_INVALID_REQUEST or COMPUTER_DESKTOP_VIEWER_PROTOCOL;
 * 4404 COMPUTER_DESKTOP_UNAVAILABLE (no such computer, not ready, or removed); 4429 COMPUTER_DESKTOP_TOO_MANY_VIEWERS;
 * 4502 COMPUTER_DESKTOP_DISCONNECTED (the computer went away while viewed).
 */
export async function registerComputerDesktopWebsocket(
  app: FastifyInstance,
  options: Readonly<{
    /** The node's one viewer count, shared with the node desktop. */
    viewers: DesktopViewers;
    computers: Pick<ComputerManager, "desktopTarget" | "noteControlInput">;
  }>,
): Promise<void> {
  registerGatedWebSocketRoute(app, "/ws/computer-desktop", (webSocket, req) => {
    const socket = webSocket as unknown as DesktopViewerSocket;
    const refuse = (close: { code: number; reason: string }): void => {
      try {
        socket.close(close.code, close.reason);
      } catch {
        // The viewer socket is already gone.
      }
    };

    const viewer = getClientIdentity(req);
    const query = parseComputerDesktopStreamQuery(req.url);
    if (!viewer || !query) return refuse(INVALID_REQUEST);
    const computerId = query.subject[COMPUTER_ID_KEY]!;
    const { mode } = query;
    // The viewer may leave while the computer's screen is looked up; nothing is opened for it then.
    let viewerGone = false;
    socket.on("close", () => { viewerGone = true; });
    void options.computers.desktopTarget(computerId).then((target) => {
      if (viewerGone) return;
      if (!target) return refuse(UNAVAILABLE);
      const stream = new DesktopStream({
        socket, target, mode, viewerKind: viewer.kind, closes: COMPUTER_DESKTOP_CLOSES, logLabel: LOG_LABEL,
        logFields: { computerId },
        onInput: () => options.computers.noteControlInput(computerId),
      });
      const admission = options.viewers.admit(viewer, stream, { mode, logLabel: LOG_LABEL, tooManyReason: TOO_MANY_VIEWERS.reason });
      if (admission !== "admitted") return refuse(TOO_MANY_VIEWERS);
      stream.start();
    }, () => refuse(UNAVAILABLE));
  });
}
