import type { ApplicationBackendCalls, ApplicationComputerScreenMode } from "@autobyteus/application-sdk-contracts";
import type { ApplicationClient } from "../application-client.js";
import type { ComputerScreenEndReason, ComputerScreenForViewer } from "../computer-screen-session.js";
import { languageFor, type ApplicationLanguage } from "../application-language.js";
import { shownLanguageOf } from "../shown-language.js";
import { COMPUTER_VIEWER_WORDS } from "./computer-viewer-texts.js";
import { ensureComputerViewerStyles } from "./computer-viewer-styles.js";

export type ComputerViewerOptions<D extends ApplicationBackendCalls = ApplicationBackendCalls> = {
  /** The client from startup. */
  client: ApplicationClient<D>;
  /** The language to show. Default: the language of the client's page. */
  language?: ApplicationLanguage;
  /** Where the viewer goes; it is appended to it. */
  element: HTMLElement;
  /** A `ready` computer from `client.computers.list()`. */
  computerId: string;
};

export type ComputerViewerHandle = {
  /**
   * Gives the computer back when the user took it over with the viewer; otherwise nothing happens. On a phone, control
   * the user takes inside AutoByteus's own viewer ends when the user leaves it.
   */
  giveBack(): void;
  /** Takes the viewer out of the page and closes its connection. */
  dispose(): void;
};

/** A shorter wait for the picture is not worth a message. */
const CONNECTING_AFTER_MS = 600;

const icon = (className: string, path: string): string =>
  `<svg class="${className}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;

/** `.acv-frame` is what Maximize lifts over the page; its `tabindex` lets it hold the keyboard while it is there. */
const MARKUP = `<div class="acv-frame" tabindex="-1">
  <div class="acv-bar">
    <span class="acv-state" role="status"></span>
    <button type="button" class="acv-btn acv-take"></button>
    <button type="button" class="acv-icon">${icon("acv-maximize-icon", "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7")}${icon("acv-restore-icon", "M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7")}</button>
  </div>
  <div class="acv-stage">
    <div class="acv-screen"></div>
    <div class="acv-says"><span role="status"></span><button type="button" class="acv-btn acv-again"></button></div>
  </div>
</div>`;

/**
 * `@autobyteus/application-frontend-sdk/computer-viewer` (autobyteus-995): one of the application's computers with its
 * controls, put into `element`. It shows the screen in View only, with Take over / Give back and Maximize, and says when
 * the screen has ended. It alone keeps the mode, from what the screen reports: the application keeps none. On a phone in
 * AutoByteus, Take over and Maximize open AutoByteus's viewer of the computer. It adds its one style element to the page
 * the first time it mounts.
 */
export function mountComputerViewer<D extends ApplicationBackendCalls>(
  options: ComputerViewerOptions<D>,
): ComputerViewerHandle {
  const { client, element, computerId } = options;
  const doc = element.ownerDocument;
  ensureComputerViewerStyles(doc);
  const root = doc.createElement("section");
  root.className = "acv";
  const language = languageFor(client, options.language);
  root.innerHTML = MARKUP;
  const part = <T extends HTMLElement = HTMLElement>(selector: string): T => root.querySelector<T>(selector)!;
  const frame = part(".acv-frame");
  const bar = part(".acv-bar");
  const stateText = part(".acv-state");
  const takeButton = part<HTMLButtonElement>(".acv-take");
  const maximizeButton = part(".acv-icon");
  const picture = part(".acv-screen");
  const panel = part(".acv-says");
  const panelText = part(".acv-says span");
  const retryButton = part(".acv-again");

  /** The open screen; `null` until its code is loaded, and after an end. */
  let screen: ComputerScreenForViewer | null = null;
  /** That screen's mode: `view` as it opens, then as it reports it. */
  let mode: ApplicationComputerScreenMode = "view";
  /** The wait for the picture has become long enough to be said. */
  let slow = false;
  let slowTimer: ReturnType<typeof setTimeout> | undefined;
  let ended: ComputerScreenEndReason | null = null;
  /** Maximized in the application's page. */
  let large = false;
  let disposed = false;

  const draw = (): void => {
    const shown = shownLanguageOf(language.current());
    const words = COMPUTER_VIEWER_WORDS[shown];
    root.lang = shown;
    root.setAttribute("aria-label", words.viewer);
    root.dataset.mode = mode;
    bar.hidden = ended !== null;
    stateText.textContent = mode === "control" ? words.control : words.view;
    takeButton.textContent = mode === "control" ? words.giveBack : words.takeOver;
    takeButton.disabled = !screen;
    const action = large ? words.restore : words.maximize;
    maximizeButton.setAttribute("aria-label", action);
    // In control, Escape goes to the computer, so only View only offers it.
    maximizeButton.title = large && mode === "view" ? words.restoreEsc : action;
    panel.hidden = !ended && !slow;
    panelText.textContent = ended ? words.ended[ended] : slow ? words.connecting : "";
    retryButton.textContent = words.retry;
    retryButton.hidden = !ended || ended === "removed";
  };

  /**
   * While maximized and in view the viewer holds the keyboard, so that Escape restores it instead of reaching the
   * application: the picture that had it in control is gone once the computer is given back.
   */
  const holdFocus = (): void => {
    if (large && mode === "view") frame.focus({ preventScroll: true });
  };

  const setLarge = (next: boolean): void => {
    if (next === large) return;
    large = next;
    if (large) {
      // The viewer keeps its place in the page, so that the page's scroll position stays.
      root.style.height = `${root.offsetHeight}px`;
      // A popover is drawn over the whole page, wherever the application put the viewer. Only while maximized: an
      // element that has the attribute and is not open is hidden.
      frame.popover = "manual";
      frame.showPopover();
    } else {
      frame.hidePopover();
      frame.removeAttribute("popover");
      root.style.height = "";
    }
    draw();
    holdFocus();
  };

  const waitForPicture = (arrived: boolean): void => {
    slow = false;
    clearTimeout(slowTimer);
    if (!arrived) slowTimer = setTimeout(() => { slow = true; draw(); }, CONNECTING_AFTER_MS);
  };

  const end = (reason: ComputerScreenEndReason): void => {
    screen = null;
    ended = reason;
    mode = "view";
    waitForPicture(true);
    setLarge(false);
    draw();
  };

  const open = async (): Promise<void> => {
    ended = null;
    mode = "view";
    waitForPicture(false);
    draw();
    let opened: ComputerScreenForViewer;
    try {
      // Loaded here, so that an application that has not shown a computer yet has not loaded the screen library.
      const { openComputerScreen } = await import("../open-computer-screen.js");
      if (disposed) return;
      opened = openComputerScreen(client, picture, computerId, { mode: "view", background: "transparent" });
    } catch {
      if (!disposed) end("connection-failed");
      return;
    }
    screen = opened;
    opened.onPicture((arrived) => {
      waitForPicture(arrived);
      // Typing reaches the computer without a press on the picture first.
      if (arrived && mode === "control") opened.focus();
      draw();
    });
    opened.onModeChanged((reported) => {
      mode = reported;
      draw();
      holdFocus();
    });
    opened.onEnded(end);
    draw();
  };

  takeButton.addEventListener("click", () => screen?.setMode(mode === "view" ? "control" : "view"));
  maximizeButton.addEventListener("click", () => {
    if (!large && screen?.openHostViewer()) return;
    setLarge(!large);
  });
  retryButton.addEventListener("click", () => void open());
  // In control the picture keeps the keys it takes; Escape from elsewhere in the viewer does not reach the application,
  // and `preventDefault` keeps a dialog around the viewer open.
  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || (mode !== "control" && !large)) return;
    event.stopPropagation();
    event.preventDefault();
    if (mode !== "control") setLarge(false);
  });
  // In control, a press on the bar or beside the picture leaves the keyboard with the computer.
  root.addEventListener("mousedown", (event) => {
    if (mode === "control" && (event.target as Element).tagName !== "CANVAS") event.preventDefault();
  });

  element.append(root);
  const stopListening = language.onChange(draw);
  void open();

  return {
    giveBack: () => {
      // Only with control: `view` would also close a viewer of the host's that the user only watches.
      if (mode === "control") screen?.setMode("view");
    },
    dispose: () => {
      disposed = true;
      stopListening();
      clearTimeout(slowTimer);
      screen?.close();
      screen = null;
      root.remove();
    },
  };
}
