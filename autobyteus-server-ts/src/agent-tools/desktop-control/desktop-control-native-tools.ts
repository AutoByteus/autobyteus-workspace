import { BaseTool, type ToolExecutionOptions } from "autobyteus-ts/tools/base-tool.js";
import { ToolCategory } from "autobyteus-ts/tools/tool-category.js";
import { registerToolClass } from "autobyteus-ts/tools/tool-meta.js";
import { toToolResultJson } from "autobyteus-ts/tools/tool-result-json.js";
import { DESKTOP_CONTROL_TOOL_MANIFESTS, desktopControlToolError } from "./desktop-control-tool-manifest.js";

type DesktopControlToolManifest = (typeof DESKTOP_CONTROL_TOOL_MANIFESTS)[number];
const [VIEW, CLICK, DRAG, SCROLL, TYPE, PRESS_KEYS] = DESKTOP_CONTROL_TOOL_MANIFESTS;

/**
 * One desktop tool as a native tool; the asking run is the agent that runs it. The arguments are checked before it runs,
 * after their types were coerced (a text-format tool call spells numbers as text).
 */
abstract class DesktopControlNativeTool extends BaseTool<unknown, Record<string, unknown>, string> {
  static CATEGORY = ToolCategory.SYSTEM;
  protected abstract readonly manifest: DesktopControlToolManifest;

  async prepareExecution(context: unknown, args: Record<string, unknown> = {}, options: ToolExecutionOptions = {}) {
    const prepared = await super.prepareExecution(context, args, options);
    try { this.manifest.parse(prepared.args); }
    catch (error) { throw new Error(toToolResultJson(desktopControlToolError(error))); }
    return prepared;
  }

  protected async _execute(_context: unknown, args: Record<string, unknown> = {}): Promise<string> {
    try { return toToolResultJson(await this.manifest.execute(args, this.agentId)); }
    catch (error) { throw new Error(toToolResultJson(desktopControlToolError(error))); }
  }
}

export class ViewDesktopTool extends DesktopControlNativeTool {
  static getName() { return VIEW.name; }
  static getDescription() { return VIEW.description; }
  static getArgumentSchema() { return VIEW.parameterSchema; }
  protected readonly manifest = VIEW;
}

export class ClickOnDesktopTool extends DesktopControlNativeTool {
  static getName() { return CLICK.name; }
  static getDescription() { return CLICK.description; }
  static getArgumentSchema() { return CLICK.parameterSchema; }
  protected readonly manifest = CLICK;
}

export class DragOnDesktopTool extends DesktopControlNativeTool {
  static getName() { return DRAG.name; }
  static getDescription() { return DRAG.description; }
  static getArgumentSchema() { return DRAG.parameterSchema; }
  protected readonly manifest = DRAG;
}

export class ScrollOnDesktopTool extends DesktopControlNativeTool {
  static getName() { return SCROLL.name; }
  static getDescription() { return SCROLL.description; }
  static getArgumentSchema() { return SCROLL.parameterSchema; }
  protected readonly manifest = SCROLL;
}

export class TypeOnDesktopTool extends DesktopControlNativeTool {
  static getName() { return TYPE.name; }
  static getDescription() { return TYPE.description; }
  static getArgumentSchema() { return TYPE.parameterSchema; }
  protected readonly manifest = TYPE;
}

export class PressKeysOnDesktopTool extends DesktopControlNativeTool {
  static getName() { return PRESS_KEYS.name; }
  static getDescription() { return PRESS_KEYS.description; }
  static getArgumentSchema() { return PRESS_KEYS.parameterSchema; }
  protected readonly manifest = PRESS_KEYS;
}

/** The opt-in desktop tools in the tool registry: an agent gets them only when its definition lists them. */
export function registerDesktopControlTools(): void {
  registerToolClass(ViewDesktopTool);
  registerToolClass(ClickOnDesktopTool);
  registerToolClass(DragOnDesktopTool);
  registerToolClass(ScrollOnDesktopTool);
  registerToolClass(TypeOnDesktopTool);
  registerToolClass(PressKeysOnDesktopTool);
}
