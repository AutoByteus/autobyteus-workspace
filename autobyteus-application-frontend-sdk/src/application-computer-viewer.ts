import {
  createApplicationComputerViewerRequestEnvelope,
  doesApplicationHostOriginMatch,
  isApplicationComputerViewerUpdateEnvelope,
  resolveApplicationHostTargetOrigin,
  type ApplicationComputerScreenMode,
  type ApplicationComputerViewerRequest,
  type ApplicationIframeLaunchHints,
} from "@autobyteus/application-sdk-contracts";

/**
 * The page's line to its host's viewer of a computer's screen (autobyteus-986): AutoByteus's desktop viewer on a phone,
 * with zoom and a keyboard. Only a host that has one says it is available; the others never answer.
 */
export type ApplicationComputerViewer = {
  available: () => boolean;
  /** Asks for the viewer; `onClosed` is called once, when that view is over. Returns how to close it. */
  open: (computerId: string, mode: ApplicationComputerScreenMode, onClosed: () => void) => () => void;
  dispose: () => void;
};

type ViewerMessageListener = (event: { data: unknown; origin: string; source: unknown }) => void;

export type ApplicationComputerViewerWindow = {
  parent: unknown;
  addEventListener: (type: "message", listener: ViewerMessageListener) => void;
  removeEventListener: (type: "message", listener: ViewerMessageListener) => void;
};

/** Inside AutoByteus (studio-iframe mode, after bootstrap). Only the parent window's updates for this launch count. */
export const createStudioIframeComputerViewer = (
  viewerWindow: ApplicationComputerViewerWindow,
  launchHints: ApplicationIframeLaunchHints,
): ApplicationComputerViewer => {
  const targetOrigin = resolveApplicationHostTargetOrigin(launchHints.hostOrigin);
  /** The open views' `onClosed`, by `viewId`. */
  const views = new Map<string, () => void>();
  let hostHasViewer = false;
  let viewCount = 0;

  const request = (message: ApplicationComputerViewerRequest): void => {
    const parentWindow = viewerWindow.parent as { postMessage?: (message: unknown, targetOrigin: string) => void };
    parentWindow.postMessage?.(createApplicationComputerViewerRequestEnvelope({
      applicationId: launchHints.applicationId,
      iframeLaunchId: launchHints.iframeLaunchId,
      request: message,
    }), targetOrigin);
  };

  const onMessage: ViewerMessageListener = (event) => {
    if (event.source !== viewerWindow.parent || !doesApplicationHostOriginMatch(launchHints.hostOrigin, event.origin)) return;
    if (!isApplicationComputerViewerUpdateEnvelope(event.data)) return;
    const { applicationId, iframeLaunchId, update } = event.data.payload;
    if (applicationId !== launchHints.applicationId || iframeLaunchId !== launchHints.iframeLaunchId) return;
    if (update.kind === "available") {
      hostHasViewer = true;
      return;
    }
    const onClosed = views.get(update.viewId);
    views.delete(update.viewId);
    onClosed?.();
  };

  viewerWindow.addEventListener("message", onMessage);
  request({ kind: "watch" });

  return {
    available: () => hostHasViewer,
    open: (computerId, mode, onClosed) => {
      viewCount += 1;
      const viewId = `view-${viewCount}`;
      views.set(viewId, onClosed);
      request({ kind: "open", viewId, computerId, mode });
      return () => { if (views.has(viewId)) request({ kind: "close", viewId }); };
    },
    dispose: () => {
      viewerWindow.removeEventListener("message", onMessage);
      views.clear();
    },
  };
};

/**
 * Each client's viewer line, for the `computer-screen` entry only (the client's public shape does not change): kept
 * here, beside the client, so `showComputerScreen` finds it from the client the app passes on.
 */
const computerViewers = new WeakMap<object, ApplicationComputerViewer>();

export const offerComputerViewer = (client: object, viewer: ApplicationComputerViewer): void => {
  computerViewers.set(client, viewer);
};

/** A client's viewer line; `null` when it has none (a standalone page, or a client not from startup). */
export const computerViewerOf = (client: object): ApplicationComputerViewer | null => computerViewers.get(client) ?? null;
