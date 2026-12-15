import {
  ParameterDefinition,
  ParameterSchema,
  ParameterType,
} from "autobyteus-ts/utils/parameter-schema.js";
import {
  DELEGATE_TASK_TOOL_NAME,
  type TaskDelegationToolName,
} from "./task-delegation-tool-contract.js";
import {
  DELEGATE_TASK_DESCRIPTION_FIELD_DESCRIPTION,
  DELEGATE_TASK_ID_DESCRIPTION,
  DELEGATE_TASK_NODE_DESCRIPTION,
  DELEGATE_TASK_RECIPIENT_ADDRESS_DESCRIPTION,
  DELEGATE_TASK_REFERENCE_FILES_DESCRIPTION,
  DELEGATE_TASK_TARGET_AGENT_RUN_ID_DESCRIPTION,
  DELEGATE_TASK_TARGET_TEAM_RUN_ID_DESCRIPTION,
} from "../../agent-collaboration/domain/agent-team-collaboration-llm-contract.js";

const launchFields = (required: boolean) => [
  new ParameterDefinition({ name: "runtime", type: ParameterType.STRING, description: "Runtime ID on the node the run starts on.", required }),
  new ParameterDefinition({ name: "model", type: ParameterType.STRING, description: "Exact model ID offered by that runtime.", required }),
  new ParameterDefinition({ name: "settings", type: ParameterType.OBJECT, description: "Model settings by name. Omit for model defaults.", required: false }),
];

const runtimeModel = () => new ParameterDefinition({
  name: "runtime_model",
  type: ParameterType.OBJECT,
  required: false,
  description: "Launch a new delegated run on runtime + model, optionally with settings (with node, on that node). For a team, named members take precedence over a whole-team choice; omit both to keep normal selection.",
  objectSchema: new ParameterSchema([
    ...launchFields(false),
    new ParameterDefinition({
      name: "members",
      type: ParameterType.ARRAY,
      required: false,
      description: "Individual team member choices, with or without a whole-team choice.",
      arrayItemSchema: new ParameterSchema([
        new ParameterDefinition({ name: "name", type: ParameterType.STRING, description: "Member name from list_available_agents({team}).", required: true }),
        ...launchFields(true),
      ]),
    }),
  ]),
});

export const buildDelegateTaskParameterSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({
    name: "recipient_address",
    type: ParameterType.STRING,
    description: DELEGATE_TASK_RECIPIENT_ADDRESS_DESCRIPTION,
    required: false,
  }),
  new ParameterDefinition({ name: "target_team_run_id", type: ParameterType.STRING, description: DELEGATE_TASK_TARGET_TEAM_RUN_ID_DESCRIPTION, required: false }),
  new ParameterDefinition({ name: "target_agent_run_id", type: ParameterType.STRING, description: DELEGATE_TASK_TARGET_AGENT_RUN_ID_DESCRIPTION, required: false }),
  new ParameterDefinition({ name: "task_id", type: ParameterType.STRING, description: DELEGATE_TASK_ID_DESCRIPTION, required: false }),
  new ParameterDefinition({
    name: "description",
    type: ParameterType.STRING,
    description: DELEGATE_TASK_DESCRIPTION_FIELD_DESCRIPTION,
    required: false,
  }),
  runtimeModel(),
  new ParameterDefinition({ name: "node", type: ParameterType.STRING, description: DELEGATE_TASK_NODE_DESCRIPTION, required: false }),
  new ParameterDefinition({
    name: "reference_files",
    type: ParameterType.ARRAY,
    description: DELEGATE_TASK_REFERENCE_FILES_DESCRIPTION,
    required: false,
    arrayItemSchema: { type: "string" },
  }),
]);

export const buildTaskDelegationToolParameterSchema = (
  toolName: TaskDelegationToolName,
): ParameterSchema => {
  if (toolName === DELEGATE_TASK_TOOL_NAME) return buildDelegateTaskParameterSchema();
  throw new Error(`Unknown task delegation tool '${toolName}'.`);
};
