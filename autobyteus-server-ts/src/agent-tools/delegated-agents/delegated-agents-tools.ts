import { BaseTool, type ToolClass } from "autobyteus-ts/tools/base-tool.js";
import type { ToolConfig } from "autobyteus-ts/tools/tool-config.js";
import { ToolCategory } from "autobyteus-ts/tools/tool-category.js";
import { toToolResultJson } from "autobyteus-ts/tools/tool-result-json.js";
import { requireConfiguredTaskDelegationToolContext, type TaskDelegationToolContext } from "../task-delegation/task-delegation-tool-contract.js";
import { executeDelegatedAgentTool, type DelegatedAgentTool } from "./agent-runtime-model-contract.js";

export const delegatedAgentToolClass = (entry: DelegatedAgentTool): ToolClass =>
  class DelegatedAgentTool extends BaseTool<unknown, Record<string, unknown>, string> {
    static CATEGORY = ToolCategory.TASK_MANAGEMENT;
    static getName() { return entry.name; }
    static getDescription() { return entry.description; }
    static getArgumentSchema() { return entry.inputSchema; }
    private readonly caller: TaskDelegationToolContext;
    constructor(config?: ToolConfig) {
      super(config);
      this.caller = requireConfiguredTaskDelegationToolContext(config);
    }
    protected async _execute(_context: unknown, kwargs: Record<string, unknown> = {}) {
      return toToolResultJson(await executeDelegatedAgentTool(entry, this.caller, kwargs));
    }
  };
