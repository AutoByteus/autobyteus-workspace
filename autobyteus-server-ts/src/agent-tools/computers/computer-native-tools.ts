import { BaseTool, type ToolExecutionOptions } from "autobyteus-ts/tools/base-tool.js";
import { ToolCategory } from "autobyteus-ts/tools/tool-category.js";
import { registerToolClass } from "autobyteus-ts/tools/tool-meta.js";
import { toToolResultJson } from "autobyteus-ts/tools/tool-result-json.js";
import { COMPUTER_TOOL_MANIFESTS, computerToolError } from "./computer-tool-manifest.js";

type ComputerToolManifest = (typeof COMPUTER_TOOL_MANIFESTS)[number];
const [CREATE, RUN_IN, STOP, DESTROY, LIST] = COMPUTER_TOOL_MANIFESTS;

/** One computer tool as a native tool; the asking run is the agent that runs it. Arguments are checked before it runs. */
abstract class ComputerNativeTool extends BaseTool<unknown, Record<string, unknown>, string> {
  static CATEGORY = ToolCategory.SYSTEM;
  protected abstract readonly manifest: ComputerToolManifest;

  async prepareExecution(context: unknown, args: Record<string, unknown> = {}, options: ToolExecutionOptions = {}) {
    try { this.manifest.parse(args); }
    catch (error) { throw new Error(toToolResultJson(computerToolError(error))); }
    return super.prepareExecution(context, args, options);
  }

  protected async _execute(_context: unknown, args: Record<string, unknown> = {}): Promise<string> {
    try { return toToolResultJson(await this.manifest.execute(args, this.agentId)); }
    catch (error) { throw new Error(toToolResultJson(computerToolError(error))); }
  }
}

export class CreateComputerTool extends ComputerNativeTool {
  static getName() { return CREATE.name; }
  static getDescription() { return CREATE.description; }
  static getArgumentSchema() { return CREATE.parameterSchema; }
  protected readonly manifest = CREATE;
}

export class RunInComputerTool extends ComputerNativeTool {
  static getName() { return RUN_IN.name; }
  static getDescription() { return RUN_IN.description; }
  static getArgumentSchema() { return RUN_IN.parameterSchema; }
  protected readonly manifest = RUN_IN;
}

export class StopComputerTool extends ComputerNativeTool {
  static getName() { return STOP.name; }
  static getDescription() { return STOP.description; }
  static getArgumentSchema() { return STOP.parameterSchema; }
  protected readonly manifest = STOP;
}

export class DestroyComputerTool extends ComputerNativeTool {
  static getName() { return DESTROY.name; }
  static getDescription() { return DESTROY.description; }
  static getArgumentSchema() { return DESTROY.parameterSchema; }
  protected readonly manifest = DESTROY;
}

export class ListComputersTool extends ComputerNativeTool {
  static getName() { return LIST.name; }
  static getDescription() { return LIST.description; }
  static getArgumentSchema() { return LIST.parameterSchema; }
  protected readonly manifest = LIST;
}

/** The opt-in computer tools in the tool registry: an agent gets them only when its definition lists them. */
export function registerComputerTools(): void {
  registerToolClass(CreateComputerTool);
  registerToolClass(RunInComputerTool);
  registerToolClass(StopComputerTool);
  registerToolClass(DestroyComputerTool);
  registerToolClass(ListComputersTool);
}
