import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { z } from "zod";
import type { DelegatedTarget } from "../../agent-collaboration/execution/task/delegated-run-resolver.js";
import type { DelegatedAgentStatus } from "../../agent-collaboration/execution/task/delegated-agent-status.js";
import type { DelegatedRuntimeModel } from "../../agent-collaboration/execution/task/delegated-runtime-model.js";
import type { TaskDelegationToolContext } from "../task-delegation/task-delegation-tool-contract.js";

type Services = Readonly<{
  status: Pick<DelegatedAgentStatus, "read">;
  model: Pick<DelegatedRuntimeModel, "read" | "change">;
}>;
let services: Services | null = null;

export const setDelegatedAgentServices = (current: Services) => {
  services = current;
  return () => { if (services === current) services = null; };
};

export const targetFields = () => [
  new ParameterDefinition({ name: "target_agent_run_id", type: ParameterType.STRING, required: false,
    description: "An individual agent run you delegated. Give exactly one of the two run IDs." }),
  new ParameterDefinition({ name: "target_team_run_id", type: ParameterType.STRING, required: false,
    description: "A team run you delegated. Use its team ID, not a member's run ID." }),
];

const id = z.string().trim().min(1).optional();
export const targetSchema = z.strictObject({ target_agent_run_id: id, target_team_run_id: id });

export const callerAndTarget = async (context: TaskDelegationToolContext, args: z.infer<typeof targetSchema>):
  Promise<{ target: DelegatedTarget; services: Services }> => {
  const { target_agent_run_id: agentRunId, target_team_run_id: teamRunId } = args;
  if (!!agentRunId === !!teamRunId) throw new Error("Give exactly one of target_agent_run_id or target_team_run_id.");
  if (!services) throw new Error("Delegated agent tools are not available on this server.");
  const source = await context.commands.delegationSource(context.identity);
  if (!("sender" in source)) throw new Error(source.message);
  return { target: { sender: source.sender, senderRun: source.senderRun, execution: agentRunId ? { agentRunId } : { teamRunId: teamRunId! } }, services };
};

export const statusTool = {
  name: "get_agent_status",
  description: "Read the status (running, idle, error or stopped) of a local agent or team you delegated, including each team member. " +
    "A reason says that its last turn failed, and why; one that stopped normally has none. Starts nothing. " +
    "waiting_for_user says that it has asked the user for something, and what, and waits for the answer: its work is not finished. " +
    "Only the user can answer it, in that agent's chat; you may remind the user. " +
    "Also gives where each agent's memory is, to read or pass on: episodic_catalog (the list of all its runs), " +
    "semantic_memory_folder (what it has learned) and work_journal_folder (what it did in this run). " +
    "A path is left out when nothing is there yet.",
  inputSchema: new ParameterSchema(targetFields()),
  async execute(context: TaskDelegationToolContext, args: unknown) {
    const { target, services } = await callerAndTarget(context, targetSchema.parse(args));
    return services.status.read(target);
  },
};
