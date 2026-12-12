import RFB from "@novnc/novnc";
import type { ApplicationBackendCalls } from "@autobyteus/application-sdk-contracts";
import type { ApplicationClient } from "./application-client.js";
import { computerDesktopUrlOf } from "./application-client.js";
import type { ApplicationComputerScreenMode } from "./application-client-transport.js";
import { createComputerScreenSession, type ComputerScreen } from "./computer-screen-session.js";

export type { ComputerScreen, ComputerScreenEndReason } from "./computer-screen-session.js";
export type { ApplicationComputerScreenMode } from "./application-client-transport.js";

/**
 * `@autobyteus/application-frontend-sdk/computer-screen` (autobyteus-752, C4): shows one of the application's computers'
 * screens in `element`, through noVNC (the only module of the SDK that imports it). `view` watches; `control` also
 * types and points, which keeps the computer in use. Show a `ready` computer from `applicationClient.computers.list()`.
 * The screen ends by itself with `removed`, `not-available` (not ready, removed, or not this application's),
 * `too-many-screens` (the node shows 4 screens at a time) or `connection-failed`. Any client, typed or not.
 */
export const showComputerScreen = <D extends ApplicationBackendCalls>(
  applicationClient: ApplicationClient<D>,
  element: HTMLElement,
  computerId: string,
  options: { mode: ApplicationComputerScreenMode },
): ComputerScreen => createComputerScreenSession({
  mode: options.mode,
  desktopUrl: (mode) => computerDesktopUrlOf(applicationClient, computerId, mode),
  connect: (url, onClose) => {
    const socket = new WebSocket(url);
    // Before noVNC sets its own `onclose` (in its constructor): the close code is read before its `disconnect`.
    socket.addEventListener("close", (event) => onClose(event.code));
    return { socket, viewer: new RFB(element, socket, { shared: true }) };
  },
});
