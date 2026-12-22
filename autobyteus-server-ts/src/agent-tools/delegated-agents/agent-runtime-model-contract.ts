import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { z } from "zod";
import { RuntimeChoiceError } from "../../agent-collaboration/runtime-choice/runtime-choice.js";
import type { TaskDelegationToolContext } from "../task-delegation/task-delegation-tool-contract.js";
import { parseRuntimeModel, runtimeModel } from "../task-delegation/runtime-model-input.js";
import { callerAndTarget, statusTool, targetFields, targetSchema } from "./agent-status-contract.js";

const readTool = {
  name: "get_agent_runtime_model",
  description: "Read the saved runtime, model and settings of a local agent or team you delegated, including each team member. Starts nothing.",
  inputSchema: new ParameterSchema(targetFields()),
  async execute(context: TaskDelegationToolContext, args: unknown) {
    const { target, services } = await callerAndTarget(context, targetSchema.parse(args));
    return services.model.read(target);
  },
};

const changeSchema = targetSchema.extend({ runtime_model: z.unknown(), stop_if_running: z.boolean().default(false) });
const changeTool = {
  name: "update_agent_runtime_model",
  description: "Change the runtime and model of a local agent or team you delegated. Check get_agent_status first. " +
    "Idle agents are stopped automatically. If any affected agent is running, nothing changes unless you set stop_if_running to true, " +
    "which cuts off current work. A whole-team choice stops the team. Named choices alone affect only those members. " +
    "The next message uses the new settings. Use list_available_agent_runtimes for choices.",
  inputSchema: new ParameterSchema([...targetFields(), runtimeModel(true),
    new ParameterDefinition({ name: "stop_if_running", type: ParameterType.BOOLEAN, required: false,
      description: "Allow cutting off running work. Defaults to false." })]),
  async execute(context: TaskDelegationToolContext, args: unknown) {
    const input = changeSchema.parse(args);
    const choice = parseRuntimeModel(input.runtime_model);
    const { target, services } = await callerAndTarget(context, input);
    return services.model.change(target, choice, input.stop_if_running);
  },
};

export const delegatedAgentTools = [statusTool, readTool, changeTool];
export type DelegatedAgentTool = typeof delegatedAgentTools[number];

export const executeDelegatedAgentTool = async (tool: DelegatedAgentTool, context: TaskDelegationToolContext, args: unknown) => {
  try {
    return await tool.execute(context, args);
  } catch (error) {
    const message = error instanceof RuntimeChoiceError ? "Invalid runtime_model: " + error.problems.join(" ")
      : error instanceof z.ZodError ? error.issues.map(issue => issue.path.join(".") + ": " + issue.message).join("; ")
      : error instanceof Error ? error.message : String(error);
    return tool === changeTool ? { updated: false, message } : { message };
  }
};
