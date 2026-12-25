import type { ParameterSchema } from "autobyteus-ts/utils/parameter-schema.js";
import { DesktopControlError, type DesktopAction } from "../../desktop-control/desktop-control-contract.js";
import { getProcessDesktopControl } from "../../desktop-control/desktop-control-process-binding.js";
import {
  buildClickOnDesktopSchema,
  buildDragOnDesktopSchema,
  buildPressKeysOnDesktopSchema,
  buildScrollOnDesktopSchema,
  buildTypeOnDesktopSchema,
  buildViewDesktopSchema,
  CLICK_ON_DESKTOP_TOOL_DESCRIPTION,
  CLICK_ON_DESKTOP_TOOL_NAME,
  DesktopControlArgumentError,
  DRAG_ON_DESKTOP_TOOL_DESCRIPTION,
  DRAG_ON_DESKTOP_TOOL_NAME,
  parseClickOnDesktopInput,
  parseDragOnDesktopInput,
  parsePressKeysOnDesktopInput,
  parseScrollOnDesktopInput,
  parseTypeOnDesktopInput,
  parseViewDesktopInput,
  PRESS_KEYS_ON_DESKTOP_TOOL_DESCRIPTION,
  PRESS_KEYS_ON_DESKTOP_TOOL_NAME,
  SCROLL_ON_DESKTOP_TOOL_DESCRIPTION,
  SCROLL_ON_DESKTOP_TOOL_NAME,
  TYPE_ON_DESKTOP_TOOL_DESCRIPTION,
  TYPE_ON_DESKTOP_TOOL_NAME,
  VIEW_DESKTOP_TOOL_DESCRIPTION,
  VIEW_DESKTOP_TOOL_NAME,
} from "./desktop-control-tool-contract.js";

const callingRun = (runId: string | null): string => {
  if (!runId) throw new DesktopControlArgumentError("The desktop tools need the calling run.");
  return runId;
};

/** A refusal or failure as the tool result's error: its code, the extension's `reason` when it refused, and the message. */
export const desktopControlToolError = (error: unknown) => ({
  error: {
    code: error instanceof DesktopControlError || error instanceof DesktopControlArgumentError ? error.code : "DESKTOP_CONTROL_FAILED",
    ...(error instanceof DesktopControlError && error.reason ? { reason: error.reason } : {}),
    message: error instanceof Error ? error.message : String(error),
  },
});

/** A tool that does one thing on the desktop and answers `{ done: true }`. */
const actionTool = (name: string, description: string, parameterSchema: ParameterSchema, parse: (raw: unknown) => DesktopAction) => ({
  name,
  description,
  parameterSchema,
  parse,
  execute: async (raw: unknown, runId: string | null) => {
    await getProcessDesktopControl().act(callingRun(runId), parse(raw));
    return Object.freeze({ done: true });
  },
});

/** The one contract of each desktop tool's two entry forms (native tool and MCP adapter). */
export const DESKTOP_CONTROL_TOOL_MANIFESTS = [
  {
    name: VIEW_DESKTOP_TOOL_NAME,
    description: VIEW_DESKTOP_TOOL_DESCRIPTION,
    parameterSchema: buildViewDesktopSchema(),
    parse: parseViewDesktopInput,
    execute: async (raw: unknown, runId: string | null) => {
      parseViewDesktopInput(raw);
      return getProcessDesktopControl().view(callingRun(runId));
    },
  },
  actionTool(CLICK_ON_DESKTOP_TOOL_NAME, CLICK_ON_DESKTOP_TOOL_DESCRIPTION, buildClickOnDesktopSchema(), parseClickOnDesktopInput),
  actionTool(DRAG_ON_DESKTOP_TOOL_NAME, DRAG_ON_DESKTOP_TOOL_DESCRIPTION, buildDragOnDesktopSchema(), parseDragOnDesktopInput),
  actionTool(SCROLL_ON_DESKTOP_TOOL_NAME, SCROLL_ON_DESKTOP_TOOL_DESCRIPTION, buildScrollOnDesktopSchema(), parseScrollOnDesktopInput),
  actionTool(TYPE_ON_DESKTOP_TOOL_NAME, TYPE_ON_DESKTOP_TOOL_DESCRIPTION, buildTypeOnDesktopSchema(), parseTypeOnDesktopInput),
  actionTool(PRESS_KEYS_ON_DESKTOP_TOOL_NAME, PRESS_KEYS_ON_DESKTOP_TOOL_DESCRIPTION, buildPressKeysOnDesktopSchema(),
    parsePressKeysOnDesktopInput),
] as const;
