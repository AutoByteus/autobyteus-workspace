import type { ApplicationRuntimeBootstrap } from "@autobyteus/application-sdk-contracts";
import type { ApplicationClient } from "../application-client.js";

export type ApplicationRootElement = HTMLElement;

export type ApplicationBootstrappedContext = {
  runtimeBootstrap: ApplicationRuntimeBootstrap;
  applicationClient: ApplicationClient;
  rootElement: ApplicationRootElement;
  /**
   * Opens a link from the app's own code, on a click (a button, say). Inside AutoByteus it asks AutoByteus, which
   * checks it as it checks a link click; in a standalone page it opens a new tab. Only `http:`/`https:` addresses.
   */
  openExternalLink: (url: string) => void;
};

export type StartApplicationOptions = {
  rootElement: ApplicationRootElement | null | undefined;
  onBootstrapped: (context: ApplicationBootstrappedContext) => void | Promise<void>;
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
