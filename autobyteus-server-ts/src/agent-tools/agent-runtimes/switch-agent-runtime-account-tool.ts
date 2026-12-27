import { BaseTool } from "autobyteus-ts/tools/base-tool.js";
import { ToolCategory } from "autobyteus-ts/tools/tool-category.js";
import { ToolDefinition } from "autobyteus-ts/tools/registry/tool-definition.js";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import { ToolOrigin } from "autobyteus-ts/tools/tool-origin.js";
import { toToolResultJson } from "autobyteus-ts/tools/tool-result-json.js";
import {
  SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_DESCRIPTION,
  SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME,
  buildSwitchAgentRuntimeAccountParameterSchema,
  switchAgentRuntimeAccount,
} from "./switch-agent-runtime-account-contract.js";

const OWNER = "server-owned-agent-runtimes";

/**
 * The opt-in `switch_agent_runtime_account` tool on the AutoByteus runtime. It passes no caller: an AutoByteus agent
 * runs on no account, so its own switch never stops it.
 */
export class AutoByteusSwitchAgentRuntimeAccountTool extends BaseTool<unknown, Record<string, unknown>, string> {
  static CATEGORY = ToolCategory.SYSTEM;

  static getName() { return SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME; }
  static getDescription() { return SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_DESCRIPTION; }
  static getArgumentSchema() { return buildSwitchAgentRuntimeAccountParameterSchema(); }

  protected async _execute(_context: unknown, args: Record<string, unknown> = {}): Promise<string> {
    const answer = await switchAgentRuntimeAccount(args);
    if (typeof answer === "string") throw new Error(answer);
    return toToolResultJson(answer);
  }
}

export const ensureSwitchAgentRuntimeAccountToolRegistered = (): ToolDefinition => {
  const existing = defaultToolRegistry.getToolDefinition(SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME);
  if (existing?.metadata?.owner === OWNER) return existing;
  const definition = new ToolDefinition(
    SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME,
    SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_DESCRIPTION,
    ToolOrigin.LOCAL,
    ToolCategory.SYSTEM,
    buildSwitchAgentRuntimeAccountParameterSchema,
    () => null,
    { toolClass: AutoByteusSwitchAgentRuntimeAccountTool, metadata: { owner: OWNER } },
  );
  defaultToolRegistry.registerTool(definition);
  return definition;
};
