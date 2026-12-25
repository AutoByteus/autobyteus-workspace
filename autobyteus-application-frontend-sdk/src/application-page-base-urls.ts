import type { ApplicationComputerScreenMode } from "./application-client-transport.js";

/**
 * The page base (autobyteus-752, C3): both hosts build every transport URL of a page as `<page base>/<name>` (Studio's
 * `/rest|/ws/application-pages/<application>/<page token>/…`, the standalone host's `/_autobyteus/…`). So a page base is
 * a transport base URL without its last path segment. String operations only: a relative URL keeps working.
 */
const pageBaseOf = (transportBaseUrl: string): string =>
  transportBaseUrl.trim().replace(/\/+$/, "").replace(/\/[^/]*$/, "");

/** The page's HTTP page base, from the backend base URL: its conversation routes live under it (autobyteus-789). */
export const applicationPageBaseUrl = (backendBaseUrl: string): string => pageBaseOf(backendBaseUrl);

/** The page's computer list: `<HTTP page base>/computers`, from the backend base URL. */
export const applicationPageComputersUrl = (backendBaseUrl: string): string => `${pageBaseOf(backendBaseUrl)}/computers`;

/** The page's required extensions: `<HTTP page base>/required-extensions`, from the backend base URL (autobyteus-72). */
export const applicationPageRequiredExtensionsUrl = (backendBaseUrl: string): string =>
  `${pageBaseOf(backendBaseUrl)}/required-extensions`;

/**
 * One computer's desktop stream: `<WS page base>/computers/<computerId>/desktop?mode=…`, from the agent-communication
 * WebSocket base URL (Studio's REST and WebSocket page bases differ). `null` when the host gives no such base.
 */
export const applicationPageComputerDesktopUrl = (
  agentCommunicationWebSocketBaseUrl: string | null | undefined,
  computerId: string,
  mode: ApplicationComputerScreenMode,
): string | null => {
  const base = agentCommunicationWebSocketBaseUrl?.trim();
  if (!base) return null;
  return `${pageBaseOf(base)}/computers/${encodeURIComponent(computerId)}/desktop?mode=${mode}`;
};
