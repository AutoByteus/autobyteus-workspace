import { BaseTool } from "autobyteus-ts/tools/base-tool.js";
import { ToolCategory } from "autobyteus-ts/tools/tool-category.js";
import { ToolDefinition } from "autobyteus-ts/tools/registry/tool-definition.js";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import { ToolOrigin } from "autobyteus-ts/tools/tool-origin.js";
import { toToolResultJson } from "autobyteus-ts/tools/tool-result-json.js";
import type { ParameterSchema } from "autobyteus-ts/utils/parameter-schema.js";
import {
  START_EVALUATION_INSTANCE_TOOL_DESCRIPTION, START_EVALUATION_INSTANCE_TOOL_NAME,
  STOP_EVALUATION_INSTANCE_TOOL_DESCRIPTION, STOP_EVALUATION_INSTANCE_TOOL_NAME,
  buildStartEvaluationInstanceParameterSchema, buildStopEvaluationInstanceParameterSchema,
  startEvaluationInstance, stopEvaluationInstance,
} from "./evaluation-instance-tool-contract.js";

const OWNER = "server-owned-evaluation-instances";

const answered = (answer: object | string): string => {
  if (typeof answer === "string") throw new Error(answer);
  return toToolResultJson(answer);
};

/** The opt-in `start_evaluation_instance` tool on the AutoByteus runtime; the asking run is the agent that runs it. */
export class AutoByteusStartEvaluationInstanceTool extends BaseTool<unknown, Record<string, unknown>, string> {
  static CATEGORY = ToolCategory.SYSTEM;

  static getName() { return START_EVALUATION_INSTANCE_TOOL_NAME; }
  static getDescription() { return START_EVALUATION_INSTANCE_TOOL_DESCRIPTION; }
  static getArgumentSchema() { return buildStartEvaluationInstanceParameterSchema(); }

  protected async _execute(_context: unknown, args: Record<string, unknown> = {}): Promise<string> {
    return answered(await startEvaluationInstance(args, this.agentId ?? ""));
  }
}

export class AutoByteusStopEvaluationInstanceTool extends BaseTool<unknown, Record<string, unknown>, string> {
  static CATEGORY = ToolCategory.SYSTEM;

  static getName() { return STOP_EVALUATION_INSTANCE_TOOL_NAME; }
  static getDescription() { return STOP_EVALUATION_INSTANCE_TOOL_DESCRIPTION; }
  static getArgumentSchema() { return buildStopEvaluationInstanceParameterSchema(); }

  protected async _execute(_context: unknown, args: Record<string, unknown> = {}): Promise<string> {
    return answered(await stopEvaluationInstance(args, this.agentId ?? ""));
  }
}

const ensureRegistered = (
  name: string, description: string, schema: () => ParameterSchema,
  toolClass: typeof AutoByteusStartEvaluationInstanceTool | typeof AutoByteusStopEvaluationInstanceTool,
): void => {
  if (defaultToolRegistry.getToolDefinition(name)?.metadata?.owner === OWNER) return;
  defaultToolRegistry.registerTool(new ToolDefinition(
    name, description, ToolOrigin.LOCAL, ToolCategory.SYSTEM, schema, () => null, { toolClass, metadata: { owner: OWNER } }));
};

export const ensureEvaluationInstanceToolsRegistered = (): void => {
  ensureRegistered(START_EVALUATION_INSTANCE_TOOL_NAME, START_EVALUATION_INSTANCE_TOOL_DESCRIPTION,
    buildStartEvaluationInstanceParameterSchema, AutoByteusStartEvaluationInstanceTool);
  ensureRegistered(STOP_EVALUATION_INSTANCE_TOOL_NAME, STOP_EVALUATION_INSTANCE_TOOL_DESCRIPTION,
    buildStopEvaluationInstanceParameterSchema, AutoByteusStopEvaluationInstanceTool);
};
