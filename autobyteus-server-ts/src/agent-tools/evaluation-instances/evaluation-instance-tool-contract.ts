import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { EvaluationInstanceRefusal, type StartedEvaluationInstance } from "../../evaluation-instances/evaluation-instance-calls.js";
import { findEvaluationInstances, type EvaluationInstances } from "../../evaluation-instances/evaluation-instances.js";

export const START_EVALUATION_INSTANCE_TOOL_NAME = "start_evaluation_instance";
export const STOP_EVALUATION_INSTANCE_TOOL_NAME = "stop_evaluation_instance";

/** Said by both tools: what a test found is only in the instance. */
const EVERYTHING_IS_DELETED =
  "A stop, also the automatic one after 60 minutes without activity, deletes everything in the instance: copy the results and transcripts you need into your own work folder first, as soon as a run ends.";

/** The same wording on every runtime (local tool and Agent Tools MCP); only agents that list the tool read it. */
export const START_EVALUATION_INSTANCE_TOOL_DESCRIPTION = [
  "Start an evaluation instance: a second, temporary AutoByteus server on this computer with its own empty data, for testing agents, agent teams and Agent Orgs.",
  "It loads the agent packages you give and has the model keys, custom providers and runtime accounts this node uses; a runtime without a login or key is no refusal, the tested agent's first message says what is missing.",
  "The answer has the instance's ID and address; answerFile, the same answer as a file, to give a script instead of typing it; appVersion, the release of this AutoByteus (missing for one run from source); agentPackages, the package folders in use; credentialFile, a file with the credential of the instance's API, sent as `Authorization: Bearer <content>`; nodeJsProgram, which runs a JavaScript file with nothing to install; memoryFolder, the run records of the tests, where a script waits for an answer, finds the members of a team and reads a run; workFolder, a folder inside the instance for the project the tested agent works on: put a full copy (a clone, not a git worktree of yours) into a folder of its own there, such as workFolder/shop, and give that folder as the run's workspace; worktrees beside it stay inside, and you read all of it from outside; the agents, teams and orgs the packages brought, with the IDs that start a run (loadIssue when a file of theirs is broken); and keysNotCopied when a key or custom provider could not be put into the instance, to tell the user when the tested agent needs it.",
  "The instance runs in a sandbox: its agents see only the instance's own programs, have a temporary folder of their own, and can't reach other instances, the visible folders of the user's home folder or AutoByteus data; sign-ins, tools and network are this computer's. So several can run at once. When this computer can't make the sandbox, withoutSandbox says why: the agents then see the whole computer, so run one evaluation at a time.",
  "At most 6 instances can run on a node, for all conversations together, so start only those you use now. When the node is full, wait and try again.",
  "Stop an instance with stop_evaluation_instance when its test is done; it is also removed when your conversation is stopped, archived or deleted, or the app closes.",
  EVERYTHING_IS_DELETED,
].join(" ");

export const STOP_EVALUATION_INSTANCE_TOOL_DESCRIPTION = [
  "Stop an evaluation instance you started and delete it: its server and its data.",
  EVERYTHING_IS_DELETED,
].join(" ");

export const buildStartEvaluationInstanceParameterSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "agentPackages", type: ParameterType.ARRAY, arrayItemSchema: ParameterType.STRING, required: true,
    description: "Absolute paths of one or more agent package folders, each with an `agents/`, `agent-teams/` or `agent-orgs/` folder. They are used in place: give copies that you do not change during the test." }),
]);

export const buildStopEvaluationInstanceParameterSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "instanceId", type: ParameterType.STRING, required: true,
    description: "The instanceId that start_evaluation_instance answered." }),
]);

const UNAVAILABLE = "EVALUATION_INSTANCE_UNAVAILABLE: Evaluation instances are not available here: "
  + "the Studio, which starts them, does not run on this server.";

/** A refusal as the text the agent reads; any other error is logged and said to have failed. */
const refusalOf = (tool: string, error: unknown): string => {
  if (error instanceof EvaluationInstanceRefusal) return `${error.code}: ${error.message}`;
  console.warn("EVALUATION_INSTANCE_TOOL_FAILED", { tool, reason: error instanceof Error ? error.message : String(error) });
  return `${tool} failed.`;
};

/** The one call of both entry forms. A string is the text the agent reads as the error. */
export const startEvaluationInstance = async (
  args: Readonly<Record<string, unknown>>,
  runId: string,
  instances: Pick<EvaluationInstances, "start"> | null = findEvaluationInstances(),
): Promise<StartedEvaluationInstance | string> => {
  if (!instances) return UNAVAILABLE;
  const packages = args.agentPackages;
  if (!Array.isArray(packages) || !packages.every((entry) => typeof entry === "string" && entry.trim())) {
    return "EVALUATION_INSTANCE_PACKAGE_INVALID: agentPackages must be a list of absolute folder paths. Nothing was started.";
  }
  try {
    return await instances.start(runId, packages.map((entry: string) => entry.trim()));
  } catch (error) {
    return refusalOf(START_EVALUATION_INSTANCE_TOOL_NAME, error);
  }
};

export const stopEvaluationInstance = async (
  args: Readonly<Record<string, unknown>>,
  runId: string,
  instances: Pick<EvaluationInstances, "stop"> | null = findEvaluationInstances(),
): Promise<Readonly<{ stopped: true }> | string> => {
  if (!instances) return UNAVAILABLE;
  const instanceId = typeof args.instanceId === "string" ? args.instanceId.trim() : "";
  if (!instanceId) return "EVALUATION_INSTANCE_NOT_FOUND: instanceId is required.";
  try {
    await instances.stop(runId, instanceId);
    return { stopped: true };
  } catch (error) {
    return refusalOf(STOP_EVALUATION_INSTANCE_TOOL_NAME, error);
  }
};
