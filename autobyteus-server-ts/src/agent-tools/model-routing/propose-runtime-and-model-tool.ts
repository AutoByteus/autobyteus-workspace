import { BaseTool } from "autobyteus-ts/tools/base-tool.js";
import { ToolCategory } from "autobyteus-ts/tools/tool-category.js";
import { ToolDefinition } from "autobyteus-ts/tools/registry/tool-definition.js";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import { ToolOrigin } from "autobyteus-ts/tools/tool-origin.js";
import {
  PROPOSE_RUNTIME_AND_MODEL_TOOL_DESCRIPTION,
  PROPOSE_RUNTIME_AND_MODEL_TOOL_NAME,
  buildProposeRuntimeAndModelParameterSchema,
  proposeRuntimeAndModel,
} from "./propose-runtime-and-model-contract.js";

const OWNER = "server-owned-model-routing";

type CallerContext = Readonly<{ agentId?: string; customData?: Record<string, unknown> | null }>;

const callerRunId = (context: CallerContext | undefined): string | null => {
  const member = context?.customData?.member_run_id;
  return typeof member === "string" && member.trim() ? member.trim() : context?.agentId?.trim() || null;
};

/** `propose_runtime_and_model` on the AutoByteus runtime; the Model Router agent's definition lists it. */
export class AutoByteusProposeRuntimeAndModelTool extends BaseTool<unknown, Record<string, unknown>, string> {
  static CATEGORY = ToolCategory.SYSTEM;

  static getName() { return PROPOSE_RUNTIME_AND_MODEL_TOOL_NAME; }
  static getDescription() { return PROPOSE_RUNTIME_AND_MODEL_TOOL_DESCRIPTION; }
  static getArgumentSchema() { return buildProposeRuntimeAndModelParameterSchema(); }

  protected async _execute(context: unknown, args: Record<string, unknown> = {}): Promise<string> {
    const result = await proposeRuntimeAndModel(callerRunId(context as CallerContext), args);
    if (result.isError) throw new Error(result.text);
    return result.text;
  }
}

export const ensureProposeRuntimeAndModelToolRegistered = (): ToolDefinition => {
  const existing = defaultToolRegistry.getToolDefinition(PROPOSE_RUNTIME_AND_MODEL_TOOL_NAME);
  if (existing?.metadata?.owner === OWNER) return existing;
  const definition = new ToolDefinition(
    PROPOSE_RUNTIME_AND_MODEL_TOOL_NAME,
    PROPOSE_RUNTIME_AND_MODEL_TOOL_DESCRIPTION,
    ToolOrigin.LOCAL,
    ToolCategory.SYSTEM,
    buildProposeRuntimeAndModelParameterSchema,
    () => null,
    { toolClass: AutoByteusProposeRuntimeAndModelTool, metadata: { owner: OWNER } },
  );
  defaultToolRegistry.registerTool(definition);
  return definition;
};
