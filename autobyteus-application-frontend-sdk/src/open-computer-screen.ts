import RFB from "@novnc/novnc";
import type { ApplicationBackendCalls, ApplicationComputerScreenMode } from "@autobyteus/application-sdk-contracts";
import type { ApplicationClient } from "./application-client.js";
import { computerDesktopUrlOf } from "./application-client.js";
import { hostComputerViewerOf } from "./host-computer-viewer.js";
import { createComputerScreenSession, type ComputerScreen } from "./computer-screen-session.js";
import { createHostedComputerScreen } from "./hosted-computer-screen.js";
import { showComputerTapLayer } from "./computer-tap-layer.js";

/**
 * Opens the screen of one of the application's computers in `element` through noVNC (the only module of the SDK that
 * imports it): the picture in the page, or, when the host may have its own viewer (autobyteus-986), the screen that
 * moves between the two. Behind the SDK's entries that show a computer.
 */
export const openComputerScreen = <D extends ApplicationBackendCalls>(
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

  const viewer = hostComputerViewerOf(applicationClient);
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
    showTapLayer: (onTap) => showComputerTapLayer(page, box, onTap),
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
