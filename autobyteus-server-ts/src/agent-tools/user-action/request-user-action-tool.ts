import { BaseTool, type ToolExecutionOptions } from "autobyteus-ts/tools/base-tool.js";
import { ToolCategory } from "autobyteus-ts/tools/tool-category.js";
import { registerToolClass } from "autobyteus-ts/tools/tool-meta.js";
import { toToolResultJson } from "autobyteus-ts/tools/tool-result-json.js";
import { parseUserActionRequest } from "@autobyteus/agent-presentation-contracts";
import { requestUserAction, requestUserActionError } from "./request-user-action.js";
import { REQUEST_USER_ACTION_TOOL_DESCRIPTION, REQUEST_USER_ACTION_TOOL_NAME, buildRequestUserActionSchema } from "./request-user-action-tool-contract.js";

/** `request_user_action` as a native tool; the asking run is the agent that runs it. */
export class RequestUserActionTool extends BaseTool<unknown, Record<string, unknown>, string> {
  static CATEGORY = ToolCategory.GENERAL;
  static getName() { return REQUEST_USER_ACTION_TOOL_NAME; }
  static getDescription() { return REQUEST_USER_ACTION_TOOL_DESCRIPTION; }
  static getArgumentSchema() { return buildRequestUserActionSchema(); }

  async prepareExecution(context: unknown, args: Record<string, unknown> = {}, options: ToolExecutionOptions = {}) {
    // First, so a refusal is this tool's own and the schema check never logs what was passed (QR-002).
    try { parseUserActionRequest(args); }
    catch (error) { throw new Error(toToolResultJson(requestUserActionError(error))); }
    return super.prepareExecution(context, args, options);
  }

  protected async _execute(_context: unknown, args: Record<string, unknown> = {}): Promise<string> {
    try { return toToolResultJson(await requestUserAction(args, this.agentId)); }
    catch (error) { throw new Error(toToolResultJson(requestUserActionError(error))); }
  }
}

export function registerUserActionTools(): void {
  registerToolClass(RequestUserActionTool);
}
