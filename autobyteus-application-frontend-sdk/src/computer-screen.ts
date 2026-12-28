import RFB from "@novnc/novnc";
import type { ApplicationBackendCalls, ApplicationComputerScreenMode } from "@autobyteus/application-sdk-contracts";
import type { ApplicationClient } from "./application-client.js";
import { computerDesktopUrlOf } from "./application-client.js";
import { computerViewerOf } from "./application-computer-viewer.js";
import { createComputerScreenSession, type ComputerScreen } from "./computer-screen-session.js";
import { createHostedComputerScreen } from "./hosted-computer-screen.js";

export type { ComputerScreen, ComputerScreenEndReason } from "./computer-screen-session.js";
export type { ApplicationComputerScreenMode } from "./application-client-transport.js";

/**
 * `@autobyteus/application-frontend-sdk/computer-screen` (autobyteus-752, C4): shows one of the application's computers'
 * screens in `element`, through noVNC (the only module of the SDK that imports it). `view` watches; `control` also
 * types and points, which keeps the computer in use. Show a `ready` computer from `applicationClient.computers.list()`.
 * On a phone in AutoByteus (autobyteus-986), `control` and a tap on the picture open AutoByteus's viewer of the computer,
 * which zooms and types; when the user leaves it, the picture is back here in View only (`onModeChanged`). The screen
 * ends by itself with `removed`, `not-available` (not ready, removed, or not this application's), `too-many-screens`
 * (the node shows 4 screens at a time) or `connection-failed`. Any client, typed or not.
 */
export const showComputerScreen = <D extends ApplicationBackendCalls>(
  applicationClient: ApplicationClient<D>,
  element: HTMLElement,
  computerId: string,
  options: { mode: ApplicationComputerScreenMode },
): ComputerScreen => {
  const openIn = (target: HTMLElement, mode: ApplicationComputerScreenMode): ComputerScreen => createComputerScreenSession({
    mode,
    desktopUrl: (streamMode) => computerDesktopUrlOf(applicationClient, computerId, streamMode),
    connect: (url, onClose) => {
      const socket = new WebSocket(url);
      // Before noVNC sets its own `onclose` (in its constructor): the close code is read before its `disconnect`.
      socket.addEventListener("close", (event) => onClose(event.code));
      return { socket, viewer: new RFB(target, socket, { shared: true }) };
    },
  });

  const viewer = computerViewerOf(applicationClient);
  if (!viewer) return openIn(element, options.mode);

  // A host that may have its own viewer: the picture sits in a box of the SDK's, so that a layer can lie over it.
  const page = element.ownerDocument;
  const box = page.createElement("div");
  // `overflow:hidden` keeps the box sized by `element` alone, as noVNC's own element is (it scrolls): without it the box
  // is at least as large as its content, and the canvas's full pixel size pushes the application's layout out.
  box.style.cssText = "position:relative;width:100%;height:100%;overflow:hidden";
  element.appendChild(box);
  return createHostedComputerScreen({
    computerId,
    mode: options.mode,
    viewer,
    openInline: (mode) => openIn(box, mode),
    showTapLayer: (onTap) => {
      // Over noVNC's canvas, which keeps clicks to itself. No text or name: the page's own Take over is the named way.
      const layer = page.createElement("div");
      layer.style.cssText = "position:absolute;inset:0";
      layer.addEventListener("click", onTap);
      box.appendChild(layer);
      return () => layer.remove();
    },
    pageVisibility: {
      isHidden: () => page.visibilityState === "hidden",
      onChange: (listener) => {
        page.addEventListener("visibilitychange", listener);
        return () => page.removeEventListener("visibilitychange", listener);
      },
    },
    release: () => box.remove(),
  });
};
