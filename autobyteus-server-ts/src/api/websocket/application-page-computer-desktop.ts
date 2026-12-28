import type { FastifyInstance, FastifyRequest } from "fastify";
import { getClientIdentity, WEBSOCKET_ACCESS_TOKEN_QUERY_KEY } from "../security/node-access-gate.js";
import type { ApplicationComputerService } from "../../application-computers/application-computer-service.js";
import type { ApplicationPlatformLifecycleReadiness } from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import { DesktopStream, type DesktopViewerSocket } from "../../desktop-streams/desktop-stream.js";
import { parseDesktopStreamQuery } from "../../desktop-streams/desktop-stream-query.js";
import type { DesktopViewers } from "../../desktop-streams/desktop-viewers.js";
import { registerGatedWebSocketRoute } from "./gated-websocket-route.js";
import {
  COMPUTER_DESKTOP_INVALID_REQUEST,
  COMPUTER_DESKTOP_STREAM_CLOSES,
  COMPUTER_DESKTOP_TOO_MANY_VIEWERS,
  COMPUTER_DESKTOP_UNAVAILABLE,
} from "./computer-desktop-closes.js";

const LOG_LABEL = "application-computer-desktop";

type Params = { applicationId: string; pageToken: string; computerId: string };

/**
 * `/ws/application-pages/:applicationId/:pageToken/computers/:computerId/desktop?mode=view|control[&access_token=]`
 * (autobyteus-752, DS-002): an application page's view of one of its computers' screens. Registered inside the page
 * plugin (the page token hook runs first); the owner's and a paired phone's (autobyteus-986). Order: the node access gate → the
 * page token → validate the query (only `mode` and the gate's token) → the application's ready computer's screen
 * (`desktopOf`: unknown, not ready, removed and another application's are alike 4404) → admit the stream into the
 * node's one viewer count → start it. Control input is use of the computer; watching is not. Close codes:
 * `computer-desktop-closes.ts`.
 */
export async function registerApplicationPageComputerDesktopWebsocket(
  app: FastifyInstance,
  dependencies: Readonly<{
    /** The node's one viewer count (node desktop, Studio's computer screens and pages). */
    viewers: DesktopViewers;
    computers: Pick<ApplicationComputerService, "desktopOf">;
    lifecycle: ApplicationPlatformLifecycleReadiness;
  }>,
): Promise<void> {
  registerGatedWebSocketRoute<FastifyRequest<{ Params: Params }>>(
    app,
    "/ws/application-pages/:applicationId/:pageToken/computers/:computerId/desktop",
    (webSocket, req) => {
      const socket = webSocket as unknown as DesktopViewerSocket;
      const refuse = (close: { code: number; reason: string }): void => {
        try {
          socket.close(close.code, close.reason);
        } catch {
          // The viewer socket is already gone.
        }
      };

      const viewer = getClientIdentity(req);
      const query = parseDesktopStreamQuery(req.url, { subject: [], optional: [WEBSOCKET_ACCESS_TOKEN_QUERY_KEY] });
      if (!viewer || !query) return refuse(COMPUTER_DESKTOP_INVALID_REQUEST);
      const { applicationId, computerId } = req.params;
      const { mode } = query;
      // The viewer may leave while the screen is looked up; nothing is opened for it then.
      let viewerGone = false;
      socket.on("close", () => { viewerGone = true; });
      void dependencies.lifecycle.awaitReady()
        .then(() => dependencies.computers.desktopOf(applicationId, computerId))
        .then((desktop) => {
          if (viewerGone) return;
          if (!desktop) return refuse(COMPUTER_DESKTOP_UNAVAILABLE);
          const stream = new DesktopStream({
            socket, target: desktop.target, mode, viewerKind: viewer.kind, closes: COMPUTER_DESKTOP_STREAM_CLOSES,
            logLabel: LOG_LABEL, logFields: { applicationId, computerId }, onInput: desktop.noteControlInput,
          });
          const admission = dependencies.viewers.admit(viewer, stream, {
            mode, logLabel: LOG_LABEL, tooManyReason: COMPUTER_DESKTOP_TOO_MANY_VIEWERS.reason,
          });
          if (admission !== "admitted") return refuse(COMPUTER_DESKTOP_TOO_MANY_VIEWERS);
          stream.start();
        }, () => refuse(COMPUTER_DESKTOP_UNAVAILABLE));
    },
  );
}
