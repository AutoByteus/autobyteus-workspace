import type { ApplicationBackendCalls, ApplicationComputerScreenMode } from "@autobyteus/application-sdk-contracts";
import type { ApplicationClient } from "./application-client.js";
import type { ComputerScreen } from "./computer-screen-session.js";
import { openComputerScreen } from "./open-computer-screen.js";

export type { ComputerScreen, ComputerScreenEndReason } from "./computer-screen-session.js";
export type { ApplicationComputerScreenMode } from "./application-client-transport.js";

/**
 * `@autobyteus/application-frontend-sdk/computer-screen` (autobyteus-752, C4): shows one of the application's computers'
 * screens in `element`, the picture alone, for an application with controls of its own. The ready-made part with Take
 * over, Give back and Maximize is the `computer-viewer` entry. `view` watches; `control` also types and points, which
 * keeps the computer in use. Show a `ready` computer from `applicationClient.computers.list()`. On a phone in AutoByteus
 * (autobyteus-986), `control` and a tap on the picture open AutoByteus's viewer of the computer, which zooms and types;
 * when the user leaves it, the picture is back here in View only (`onModeChanged`). The screen ends by itself with
 * `removed`, `not-available` (not ready, removed, or not this application's), `too-many-screens` (the node shows 4
 * screens at a time) or `connection-failed`. Any client, typed or not.
 */
export const showComputerScreen = <D extends ApplicationBackendCalls>(
  applicationClient: ApplicationClient<D>,
  element: HTMLElement,
  computerId: string,
  options: { mode: ApplicationComputerScreenMode },
): ComputerScreen => openComputerScreen(applicationClient, element, computerId, { mode: options.mode });
