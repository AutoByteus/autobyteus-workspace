import type { ApplicationComputerScreenMode } from "@autobyteus/application-sdk-contracts";
import type { HostComputerViewer } from "./host-computer-viewer.js";
import type { ComputerScreenEndReason, ComputerScreenForViewer, InlineComputerScreen } from "./computer-screen-session.js";

type Shown =
  | { kind: "inline"; screen: InlineComputerScreen; removeTapLayer: () => void }
  /** The host's viewer shows the computer; `closeView` asks it to close. */
  | { kind: "hosted"; closeView: () => void }
  /** The page is hidden: nothing shows the computer until it is visible again. */
  | { kind: "away" }
  | { kind: "ended" };

/**
 * One computer's screen of a page whose host may have its own viewer (autobyteus-986): it decides whether the picture in
 * the page, the host's viewer or, while the page is hidden, nothing shows the computer, so there is one stream at a time.
 * With a viewer, Take over (`setMode('control')`) and a tap on the picture open it; when it closes, the picture is back
 * in View only. Without one, the screen is the picture in the page, as ever. The noVNC and DOM parts come in as
 * functions.
 *
 * A computer the page shows only goes away by being removed, so once this screen has shown it, a refusal to show it
 * again is reported as `removed` (autobyteus-996). Shown: the picture came into the page, or the host's viewer had it
 * and closed (the page hears only that it closed).
 */
export const createHostedComputerScreen = (input: {
  computerId: string;
  mode: ApplicationComputerScreenMode;
  /** Read at each opening and each `setMode`: the host says it has a viewer only after the page asked. */
  viewer: Pick<HostComputerViewer, "available" | "open">;
  /** The picture in the page, in one mode. */
  openInline: (mode: ApplicationComputerScreenMode) => InlineComputerScreen;
  /** Lays a layer over the picture that reports a tap; returns how to take it away. */
  showTapLayer: (onTap: () => void) => () => void;
  pageVisibility: { isHidden: () => boolean; onChange: (listener: () => void) => () => void };
  /** The screen is over: what was put into the page for it goes. */
  release: () => void;
}): ComputerScreenForViewer => {
  const endListeners = new Set<(reason: ComputerScreenEndReason) => void>();
  const modeListeners = new Set<(mode: ApplicationComputerScreenMode) => void>();
  const pictureListeners = new Set<(arrived: boolean) => void>();
  /** The mode the page knows of. */
  let mode = input.mode;
  let shown: Shown = { kind: "away" };
  let wasShown = false;
  let stopWatchingPage: () => void = () => undefined;

  const tellMode = (next: ApplicationComputerScreenMode): void => {
    if (next === mode) return;
    mode = next;
    for (const listener of [...modeListeners]) listener(next);
  };

  const tellPicture = (arrived: boolean): void => {
    if (arrived) wasShown = true;
    for (const listener of [...pictureListeners]) listener(arrived);
  };

  const leaveInline = (): void => {
    if (shown.kind !== "inline") return;
    shown.removeTapLayer();
    shown.screen.close();
  };

  const finish = (): void => {
    shown = { kind: "ended" };
    stopWatchingPage();
    modeListeners.clear();
    pictureListeners.clear();
    input.release();
  };

  const tapLayerFor = (inlineMode: ApplicationComputerScreenMode): (() => void) =>
    inlineMode === "view" && input.viewer.available() ? input.showTapLayer(() => showHosted("view")) : () => undefined;

  const showInline = (inlineMode: ApplicationComputerScreenMode): void => {
    const screen = input.openInline(inlineMode);
    shown = { kind: "inline", screen, removeTapLayer: tapLayerFor(inlineMode) };
    // A new picture in the page has not arrived yet; from here on it says so itself.
    tellPicture(false);
    screen.onPicture(tellPicture);
    screen.onEnded((reason) => {
      if (shown.kind !== "inline" || shown.screen !== screen) return;
      shown.removeTapLayer();
      finish();
      const said = wasShown && reason === "not-available" ? "removed" : reason;
      for (const listener of [...endListeners]) listener(said);
      endListeners.clear();
    });
  };

  const showHosted = (viewMode: ApplicationComputerScreenMode): void => {
    leaveInline();
    const view: Shown = { kind: "hosted", closeView: () => undefined };
    shown = view;
    view.closeView = input.viewer.open(input.computerId, viewMode, () => {
      if (shown !== view) return;
      wasShown = true;
      if (input.pageVisibility.isHidden()) {
        shown = { kind: "away" };
        return;
      }
      showInline("view");
      tellMode("view");
    });
    tellMode(viewMode);
  };

  if (input.mode === "control" && input.viewer.available()) showHosted("control");
  else showInline(input.mode);

  stopWatchingPage = input.pageVisibility.onChange(() => {
    if (input.pageVisibility.isHidden()) {
      // A phone cuts connections when it is locked: the picture steps aside rather than ending for good.
      if (shown.kind !== "inline" || !input.viewer.available()) return;
      leaveInline();
      shown = { kind: "away" };
    } else if (shown.kind === "away") {
      showInline("view");
      tellMode("view");
    }
  });

  return {
    setMode: (next) => {
      if (shown.kind === "hosted") {
        if (next === "view") shown.closeView();
        return;
      }
      if (shown.kind !== "inline") return;
      if (next === "control" && input.viewer.available()) {
        showHosted("control");
        return;
      }
      shown.screen.setMode(next);
      shown.removeTapLayer();
      shown.removeTapLayer = tapLayerFor(next);
      tellMode(next);
    },
    close: () => {
      if (shown.kind === "ended") return;
      const over = shown;
      leaveInline();
      finish();
      endListeners.clear();
      if (over.kind === "hosted") over.closeView();
    },
    onEnded: (listener) => {
      endListeners.add(listener);
      return () => { endListeners.delete(listener); };
    },
    onModeChanged: (listener) => {
      modeListeners.add(listener);
      return () => { modeListeners.delete(listener); };
    },
    onPicture: (listener) => {
      pictureListeners.add(listener);
      return () => { pictureListeners.delete(listener); };
    },
    focus: () => {
      if (shown.kind === "inline") shown.screen.focus();
    },
    openHostViewer: () => {
      if (shown.kind !== "inline" || !input.viewer.available()) return false;
      showHosted("view");
      return true;
    },
  };
};
