import {
  createApplicationOpenLinkEnvelope,
  type ApplicationIframeLaunchHints,
} from "@autobyteus/application-sdk-contracts";

/**
 * How the page opens links outside the application (autobyteus-749, DS-003). Inside AutoByteus the page never opens
 * anything itself: its sandbox allows no new window. The router turns a click on an outside web link into a request
 * (event L) to AutoByteus, which decides; `openExternalLink` is the same request from the app's own code.
 */
export type ApplicationExternalLinks = {
  /** Asks to open `url` (absolute, or relative to the page) in the user's browser. Call it on a click. */
  openExternalLink: (url: string) => void;
  dispose: () => void;
};

type LinkElement = {
  localName?: string;
  getAttribute?: (name: string) => string | null;
  hasAttribute?: (name: string) => boolean;
};

export type ApplicationLinkClickEvent = {
  type: string;
  button: number;
  defaultPrevented: boolean;
  target?: unknown;
  composedPath?: () => unknown[];
  preventDefault: () => void;
};

type LinkClickListener = (event: ApplicationLinkClickEvent) => void;

export type ApplicationLinksWindow = {
  location: { href: string };
  document: { baseURI: string };
  parent: unknown;
  open?: (url: string, target: string, features: string) => unknown;
  addEventListener: (type: "click" | "auxclick", listener: LinkClickListener) => void;
  removeEventListener: (type: "click" | "auxclick", listener: LinkClickListener) => void;
};

const NEW_TAB_FEATURES = "noopener,noreferrer";
/** The packaged desktop app's host origin; a `file:` parent is reached with "*", as the ready event is. */
const PACKAGED_HOST_ORIGIN = "file://";

const webUrlOf = (raw: string, base: string): URL | null => {
  try {
    const url = new URL(raw, base);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
};

/**
 * The page's own path: the node serves an application page under `/application-pages/<applicationId>/<pageToken>/`
 * (contract `pagePath`), and links under it are the app's own pages. A page served elsewhere owns its directory.
 */
const pageRootOf = (href: string): URL => {
  const page = new URL(href);
  const match = /^(.*?\/application-pages\/[^/]+\/[^/]+\/)/.exec(page.pathname);
  return new URL(match ? match[1] : "./", match ? page.origin : page);
};

const isInsidePage = (url: URL, pageRoot: URL): boolean =>
  url.origin === pageRoot.origin && url.pathname.startsWith(pageRoot.pathname);

/** The `<a>` the click is on: found through the composed path, so a link in a shadow root or an SVG `<a>` counts. */
const linkOf = (event: ApplicationLinkClickEvent): LinkElement | null => {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [event.target];
  for (const node of path) {
    const element = node as LinkElement | null;
    if (element?.localName === "a" && typeof element.getAttribute === "function") {
      if (element.getAttribute("href") !== null || element.getAttribute("xlink:href") !== null) return element;
    }
  }
  return null;
};

const hrefOf = (link: LinkElement): string => link.getAttribute?.("href") ?? link.getAttribute?.("xlink:href") ?? "";

/** Inside AutoByteus (studio-iframe mode, after bootstrap): routes outside-link clicks and offers `openExternalLink`. */
export const createStudioIframeExternalLinks = (
  linksWindow: ApplicationLinksWindow,
  launchHints: ApplicationIframeLaunchHints,
): ApplicationExternalLinks => {
  const pageRoot = pageRootOf(linksWindow.location.href);
  const targetOrigin = launchHints.hostOrigin === PACKAGED_HOST_ORIGIN ? "*" : launchHints.hostOrigin;

  const post = (url: URL): void => {
    const parentWindow = linksWindow.parent as { postMessage?: (message: unknown, targetOrigin: string) => void };
    parentWindow.postMessage?.(createApplicationOpenLinkEnvelope({
      applicationId: launchHints.applicationId,
      iframeLaunchId: launchHints.iframeLaunchId,
      url: url.href,
    }), targetOrigin);
  };

  const onClick: LinkClickListener = (event) => {
    if (event.defaultPrevented) return;
    if (event.type === "click" ? event.button !== 0 : event.button !== 1) return;
    const link = linkOf(event);
    if (!link || link.hasAttribute?.("download")) return;
    const url = webUrlOf(hrefOf(link), linksWindow.document.baseURI);
    if (!url || isInsidePage(url, pageRoot)) return;
    // The page stays as it is; AutoByteus decides whether the link opens.
    event.preventDefault();
    post(url);
  };

  linksWindow.addEventListener("click", onClick);
  linksWindow.addEventListener("auxclick", onClick);
  return {
    openExternalLink: (raw) => {
      const url = webUrlOf(raw, linksWindow.document.baseURI);
      if (url && !isInsidePage(url, pageRoot)) post(url);
    },
    dispose: () => {
      linksWindow.removeEventListener("click", onClick);
      linksWindow.removeEventListener("auxclick", onClick);
    },
  };
};

/** A standalone (top-level) page opens links natively; `openExternalLink` opens a new tab. */
export const createStandaloneExternalLinks = (linksWindow: ApplicationLinksWindow): ApplicationExternalLinks => ({
  openExternalLink: (raw) => {
    const url = webUrlOf(raw, linksWindow.document.baseURI);
    if (url) linksWindow.open?.(url.href, "_blank", NEW_TAB_FEATURES);
  },
  dispose: () => undefined,
});
