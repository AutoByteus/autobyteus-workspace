import type { ApplicationRuntimeBootstrap } from "@autobyteus/application-sdk-contracts";
import type { ApplicationExternalLinks, ApplicationLinksWindow } from "../application-external-links.js";

export type ApplicationBootstrapProvider = {
  acquire: (signal: AbortSignal) => Promise<ApplicationRuntimeBootstrap>;
  /** After bootstrap: how this page opens outside links (autobyteus-749). */
  createExternalLinks: () => ApplicationExternalLinks;
};

export type ApplicationMessageEvent = {
  data: unknown;
  origin: string;
  source: unknown;
};

export type ApplicationStartupWindow = ApplicationLinksWindow & {
  location: {
    origin: string;
    protocol: string;
    search: string;
  };
  parent: unknown;
  fetch: typeof fetch;
  postMessage?: (message: unknown, targetOrigin: string) => void;
  addEventListener: (
    type: "message",
    listener: (event: ApplicationMessageEvent) => void,
  ) => void;
  removeEventListener: (
    type: "message",
    listener: (event: ApplicationMessageEvent) => void,
  ) => void;
};

export const resolveApplicationStartupWindow = (): ApplicationStartupWindow => {
  const startupWindow = (globalThis as { window?: Window }).window;
  if (!startupWindow) {
    throw new Error("A browser window is required to start an application.");
  }
  return startupWindow as unknown as ApplicationStartupWindow;
};
