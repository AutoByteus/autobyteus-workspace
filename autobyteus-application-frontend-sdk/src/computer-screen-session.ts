import type { ApplicationComputerScreenMode } from "./application-client-transport.js";

/**
 * Why a computer's screen ended without the page closing it (autobyteus-752, C4). `not-available`: the node will not show
 * it and this screen never did. `removed`: it is gone, also when the node refuses one this screen had shown
 * (autobyteus-996).
 */
export type ComputerScreenEndReason = "removed" | "not-available" | "too-many-screens" | "connection-failed";

/** One computer's screen in a page element: switch its mode, close it, hear when it ends. */
export type ComputerScreen = {
  /**
   * Reconnects in the other mode (the node fixes the mode per stream). On a phone (autobyteus-986), `control` hands the
   * computer to AutoByteus's viewer, and `view` takes it back.
   */
  setMode: (mode: ApplicationComputerScreenMode) => void;
  /** Ends the screen; `onEnded` is not called for it. */
  close: () => void;
  /** Called once when the screen ends by itself; returns the unsubscribe. */
  onEnded: (listener: (reason: ComputerScreenEndReason) => void) => () => void;
  /**
   * Called after every mode change, by the page or because the user gave the computer back in AutoByteus's viewer
   * (autobyteus-986); returns the unsubscribe.
   */
  onModeChanged: (listener: (mode: ApplicationComputerScreenMode) => void) => () => void;
};

/** The picture in the page, with what the SDK's own viewer also needs of it; not part of `showComputerScreen`'s contract. */
export type InlineComputerScreen = ComputerScreen & {
  /** `true` when the picture has arrived, `false` when a new stream is being opened. Returns the unsubscribe. */
  onPicture: (listener: (arrived: boolean) => void) => () => void;
  /** Gives the picture the keyboard, without scrolling the page. */
  focus: () => void;
};

/** A screen as `openComputerScreen` gives it: in the page, or moving between the page and the host's viewer. */
export type ComputerScreenForViewer = InlineComputerScreen & {
  /** Opens the host's viewer in view; `false` when the host has none. */
  openHostViewer: () => boolean;
};

/** The desktop stream's closes (the node's `computer-desktop-closes.ts`); any other end is `connection-failed`. */
const END_REASON_BY_CLOSE_CODE: Readonly<Record<number, ComputerScreenEndReason>> = {
  4502: "removed",
  4404: "not-available",
  4429: "too-many-screens",
};

/** How long a mode switch waits for the old stream to close, so the switch is not refused at the node's stream limit. */
const MODE_SWITCH_CLOSE_WAIT_MS = 2_000;

type SocketLike = {
  readonly readyState: number;
  addEventListener: (type: "close", listener: (event: { code: number }) => void) => void;
  removeEventListener: (type: "close", listener: (event: { code: number }) => void) => void;
};

type ViewerLike = {
  viewOnly: boolean;
  scaleViewport: boolean;
  clipViewport: boolean;
  resizeSession: boolean;
  focus: (options?: FocusOptions) => void;
  addEventListener: (type: "connect" | "disconnect", listener: () => void) => void;
  disconnect: () => void;
};

/**
 * Opens one stream: its socket and the noVNC viewer over it. `onClose` must be registered on the socket before the
 * viewer is created: noVNC sets the socket's `onclose` in its constructor and fires `disconnect` from it, so a listener
 * added afterwards would read the close code too late.
 */
export type ComputerScreenConnector = (
  url: string,
  onClose: (code: number) => void,
) => { socket: SocketLike; viewer: ViewerLike };

const SOCKET_CLOSED = 3;

/**
 * The screen's session, independent of noVNC and the browser's WebSocket (the `computer-screen` entry gives the real
 * ones): one socket and one viewer per stream, its close code read from the socket (noVNC's own disconnect event has
 * none), a mode switch that reopens once the old stream closed, and `onEnded` only for an end the page did not cause.
 */
export const createComputerScreenSession = (input: {
  desktopUrl: (mode: ApplicationComputerScreenMode) => string | null;
  connect: ComputerScreenConnector;
  mode: ApplicationComputerScreenMode;
}): InlineComputerScreen => {
  const listeners = new Set<(reason: ComputerScreenEndReason) => void>();
  const modeListeners = new Set<(mode: ApplicationComputerScreenMode) => void>();
  const pictureListeners = new Set<(arrived: boolean) => void>();
  let mode = input.mode;
  let current: { socket: SocketLike; viewer: ViewerLike } | null = null;
  let finished = false;
  let cancelSwitch: (() => void) | null = null;

  const end = (reason: ComputerScreenEndReason): void => {
    if (finished) return;
    finished = true;
    current = null;
    for (const listener of [...listeners]) listener(reason);
  };

  const tellPicture = (arrived: boolean): void => {
    for (const listener of [...pictureListeners]) listener(arrived);
  };

  const applyMode = (viewer: ViewerLike): void => {
    viewer.scaleViewport = true;
    viewer.clipViewport = false;
    viewer.resizeSession = false;
    viewer.viewOnly = mode === "view";
  };

  const open = (): void => {
    if (finished) return;
    const url = input.desktopUrl(mode);
    let stream: { socket: SocketLike; viewer: ViewerLike };
    let lastCode: number | null = null;
    try {
      if (!url) throw new Error("no desktop stream URL");
      stream = input.connect(url, (code) => { lastCode = code; });
    } catch {
      queueMicrotask(() => end("connection-failed"));
      return;
    }
    current = stream;
    applyMode(stream.viewer);
    stream.viewer.addEventListener("connect", () => {
      if (current !== stream) return;
      applyMode(stream.viewer);
      tellPicture(true);
    });
    stream.viewer.addEventListener("disconnect", () => {
      if (current !== stream) return;
      end(END_REASON_BY_CLOSE_CODE[lastCode ?? 0] ?? "connection-failed");
    });
  };

  /** Ends the current stream as the page's own action; returns its socket. */
  const drop = (): SocketLike | null => {
    const stream = current;
    current = null;
    if (!stream) return null;
    try {
      stream.viewer.disconnect();
    } catch {
      // The viewer is already gone.
    }
    return stream.socket;
  };

  /** Opens the current mode's stream once the old one has closed (or after a short wait). */
  const reopenAfter = (closing: SocketLike | null): void => {
    if (!closing || closing.readyState === SOCKET_CLOSED) return open();
    let done = false;
    const reopen = (): void => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      closing.removeEventListener("close", reopen);
      cancelSwitch = null;
      open();
    };
    const timer = setTimeout(reopen, MODE_SWITCH_CLOSE_WAIT_MS);
    closing.addEventListener("close", reopen);
    cancelSwitch = () => {
      done = true;
      clearTimeout(timer);
      closing.removeEventListener("close", reopen);
    };
  };

  open();
  return {
    setMode: (next) => {
      if (finished || next === mode) return;
      mode = next;
      cancelSwitch?.();
      cancelSwitch = null;
      tellPicture(false);
      reopenAfter(drop());
      for (const listener of [...modeListeners]) listener(next);
    },
    close: () => {
      cancelSwitch?.();
      cancelSwitch = null;
      finished = true;
      listeners.clear();
      modeListeners.clear();
      pictureListeners.clear();
      drop();
    },
    onEnded: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    onModeChanged: (listener) => {
      modeListeners.add(listener);
      return () => { modeListeners.delete(listener); };
    },
    onPicture: (listener) => {
      pictureListeners.add(listener);
      return () => { pictureListeners.delete(listener); };
    },
    focus: () => current?.viewer.focus({ preventScroll: true }),
  };
};
