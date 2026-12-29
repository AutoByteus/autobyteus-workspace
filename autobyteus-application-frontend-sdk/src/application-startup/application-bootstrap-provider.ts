import type { ApplicationRuntimeBootstrap } from "@autobyteus/application-sdk-contracts";
import type { ApplicationLanguageSource } from "../application-language.js";
import type { ApplicationExternalLinks, ApplicationLinksWindow } from "../application-external-links.js";
import type { ApplicationVoiceInput } from "../application-voice-input.js";
import type { HostComputerViewer } from "../host-computer-viewer.js";

export type ApplicationBootstrapProvider = {
  /** Listen before `acquire`: the host sends the language before the bootstrap. */
  createLanguage: () => ApplicationLanguageSource;
  acquire: (signal: AbortSignal) => Promise<ApplicationRuntimeBootstrap>;
  /** After bootstrap: how this page opens outside links (autobyteus-749). */
  createExternalLinks: () => ApplicationExternalLinks;
  /** After bootstrap: how this page asks its host to dictate (autobyteus-39, app chat voice); `null` without one. */
  createVoiceInput: () => ApplicationVoiceInput | null;
  /** After bootstrap: how this page asks its host for a viewer of a computer (autobyteus-986); `null` without one. */
  createHostComputerViewer: () => HostComputerViewer | null;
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
  navigator: { language: string };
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
