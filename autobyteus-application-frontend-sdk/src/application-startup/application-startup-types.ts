import type { ApplicationBackendCalls, ApplicationRuntimeBootstrap } from "@autobyteus/application-sdk-contracts";
import type { ApplicationLanguage } from "../application-language.js";
import type { ApplicationClient } from "../application-client.js";

export type ApplicationRootElement = HTMLElement;

/** `D`: the backend definition's type, which types the client's backend calls (`startApplication<typeof backend>`). */
export type ApplicationBootstrappedContext<D extends ApplicationBackendCalls = ApplicationBackendCalls> = {
  runtimeBootstrap: ApplicationRuntimeBootstrap;
  applicationClient: ApplicationClient<D>;
  rootElement: ApplicationRootElement;
  /**
   * Opens a link from the app's own code, on a click (a button, say). Inside AutoByteus it asks AutoByteus, which
   * checks it as it checks a link click; in a standalone page it opens a new tab. Only `http:`/`https:` addresses.
   */
  openExternalLink: (url: string) => void;
  /** The user's language, known before the first screen, and its changes (autobyteus-1003). */
  language: ApplicationLanguage;
};

export type StartApplicationOptions<D extends ApplicationBackendCalls = ApplicationBackendCalls> = {
  rootElement: ApplicationRootElement | null | undefined;
  onBootstrapped: (context: ApplicationBootstrappedContext<D>) => void | Promise<void>;
};

export type ApplicationStartupState =
  | "resolving_provider"
  | "acquiring_bootstrap"
  | "starting_application"
  | "handoff_complete"
  | "startup_failed"
  | "disposed";

export type ApplicationStartupHandle = {
  dispose: () => void;
  getState: () => ApplicationStartupState;
};
