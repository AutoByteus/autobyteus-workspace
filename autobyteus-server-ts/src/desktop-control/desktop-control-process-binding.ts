import type { DesktopControl } from "./desktop-control.js";

let processDesktopControl: DesktopControl | null = null;

/**
 * The studio's desktop control, for the desktop tools (registered statically in the tool registry and the Agent Tools
 * MCP, before the studio is composed). Bound by the studio composition before the server serves; released at close. A
 * tool call with none refuses loudly (`getProcessDesktopControl`).
 */
export const bindProcessDesktopControl = (desktopControl: DesktopControl | null): void => {
  processDesktopControl = desktopControl;
};

export const getProcessDesktopControl = (): DesktopControl => {
  if (!processDesktopControl) throw new Error("Desktop Control is not available on this server.");
  return processDesktopControl;
};
