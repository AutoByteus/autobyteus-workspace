import { RuntimeChoiceError, type RuntimeChoice } from "../../agent-collaboration/runtime-choice/runtime-choice.js";
import { z } from "zod";
import type { AssignToExistingDelegatedRunInput, SpawnTaskInput } from "../../agent-collaboration/execution/task/task-delegation-command.js";
import { CollaborationContractError } from "../../agent-collaboration/domain/collaboration-contract-error.js";

/** `delegate_task` input by subject: a new delegated run from an address, or an existing delegated run by its own ID. */
export type DelegateTaskToolInput =
  | Readonly<{ subject: "refused"; message: string }>
  | Readonly<{ subject: "new_copy"; input: SpawnTaskInput; runtimeChoice?: Omit<RuntimeChoice, "chooser"> }>
  | Readonly<{ subject: "existing_delegated_run"; input: AssignToExistingDelegatedRunInput }>;

const nonEmptyString = (fieldName: string) =>
  z.string({ error: `${fieldName} is required` }).trim().min(1, `${fieldName} is required`);

/** `node` (DEC-111): a registered peer's name: where a new task agent starts, or (autobyteus-587 SR-011) where an existing one runs. */
const PeerNodeSchema = nonEmptyString("node").optional();

const DescribedTaskInputSchema = z.object({
  recipient_address: z.string(),
  description: nonEmptyString("description"),
  reference_files: z.array(nonEmptyString("reference_files item")).default([]),
  node: PeerNodeSchema,
}).strict();

const LinkedTaskInputSchema = z.object({ recipient_address: z.string(), task_id: nonEmptyString("task_id"), node: PeerNodeSchema }).strict();

const EXISTING_DELEGATED_RUN_TASK_ID = "task_id (the saved Task to give)";
const ExistingTeamDelegatedRunInputSchema = z.object({
  target_team_run_id: nonEmptyString("target_team_run_id"), task_id: nonEmptyString(EXISTING_DELEGATED_RUN_TASK_ID), node: PeerNodeSchema,
}).strict();
const ExistingAgentDelegatedRunInputSchema = z.object({
  target_agent_run_id: nonEmptyString("target_agent_run_id"), task_id: nonEmptyString(EXISTING_DELEGATED_RUN_TASK_ID), node: PeerNodeSchema,
}).strict();
/** `node` passes on only when given (a task agent on another node, RF-14). */
const withNode = <T extends object>(input: T, node: string | undefined): T => node === undefined ? input : { ...input, node };

const parseZodIssues = (error: z.ZodError): string =>
  error.issues.map((issue) => issue.message).join("; ");

const parseExistingDelegatedRunInput = (rawArguments: Record<string, unknown>): DelegateTaskToolInput => {
  if (Object.hasOwn(rawArguments, "target_team_run_id") && Object.hasOwn(rawArguments, "target_agent_run_id")) {
    throw new Error("Invalid delegate_task input: supply exactly one of target_team_run_id (a task agent team) or target_agent_run_id (a task agent).");
  }
  const extra = Object.keys(rawArguments).filter(key => !["target_team_run_id", "target_agent_run_id", "task_id", "node"].includes(key));
  if (extra.length) {
    throw new Error(`Invalid delegate_task input: with target_team_run_id or target_agent_run_id, supply only that run id, task_id and, for a task agent on another node, node (not ${extra.join(", ")}).`);
  }
  if (Object.hasOwn(rawArguments, "target_team_run_id")) {
    const result = ExistingTeamDelegatedRunInputSchema.safeParse(rawArguments);
    if (!result.success) throw new Error(`Invalid delegate_task input: ${parseZodIssues(result.error)}`);
    return { subject: "existing_delegated_run", input: withNode({ delegatedRun: { teamRunId: result.data.target_team_run_id }, taskId: result.data.task_id }, result.data.node) };
  }
  const result = ExistingAgentDelegatedRunInputSchema.safeParse(rawArguments);
  if (!result.success) throw new Error(`Invalid delegate_task input: ${parseZodIssues(result.error)}`);
  return { subject: "existing_delegated_run", input: withNode({ delegatedRun: { agentRunId: result.data.target_agent_run_id }, taskId: result.data.task_id }, result.data.node) };
};

const requiredText = z.string().trim().min(1);
// Keep every supplied key for the strict check. A parsed Zod record silently drops "__proto__".
const settings = z.custom<Record<string, unknown>>(value =>
  value !== null && typeof value === "object" && !Array.isArray(value),
  "Give a settings object with the model's setting names.",
).refine(value => !Object.hasOwn(value, "__proto__"), "__proto__ is not a model setting.").optional();
const RuntimeModelSchema = z.strictObject({
  runtime: requiredText.optional(), model: requiredText.optional(), settings,
  members: z.array(z.strictObject({ name: requiredText, runtime: requiredText, model: requiredText, settings })).min(1).optional(),
}).superRefine(({ runtime, model, settings, members }, ctx) => {
  if (!!runtime !== !!model) ctx.addIssue({ code: "custom", message: "runtime and model go together: give both or neither." });
  if (settings && !model) ctx.addIssue({ code: "custom", message: "settings need a runtime and a model." });
  if (!runtime && !members) ctx.addIssue({ code: "custom", message: "Give runtime and model, members, or both." });
});

/** Keep a member identifiable even when its model, settings or another field failed to parse. */
const choiceIssue = (raw: unknown, issue: z.core.$ZodIssue): string => {
  const [field, index, ...rest] = issue.path;
  if (field === "members" && typeof index === "number" && raw && typeof raw === "object"
      && "members" in raw && Array.isArray(raw.members)) {
    const name = raw.members[index]?.name;
    const label = typeof name === "string" && name.trim() ? name.trim() : index;
    return [`runtime_model.members[${label}]`, ...rest].join(".") + ": " + issue.message;
  }
  return ["runtime_model", ...issue.path].join(".") + ": " + issue.message;
};

const refused = (...problems: string[]): DelegateTaskToolInput =>
  ({ subject: "refused", message: new RuntimeChoiceError(problems).message });

export const parseDelegateTaskInput = (
  rawArguments: Record<string, unknown>,
): DelegateTaskToolInput => {
  if (!Object.hasOwn(rawArguments, "runtime_model")) return parseWork(rawArguments);
  if (Object.hasOwn(rawArguments, "node")) return refused("A runtime choice applies only on this node. Omit node or delegate to the peer without runtime_model.");
  if (Object.hasOwn(rawArguments, "target_team_run_id") || Object.hasOwn(rawArguments, "target_agent_run_id")) {
    return refused("A runtime choice applies only when a new delegated run starts. Use recipient_address or assign without runtime_model.");
  }
  const { runtime_model, ...work } = rawArguments;
  const parsed = RuntimeModelSchema.safeParse(runtime_model);
  if (!parsed.success) return refused(...parsed.error.issues.map(issue => choiceIssue(runtime_model, issue)));
  const result = parseWork(work);
  if (result.subject !== "new_copy") return result;
  const { runtime, model, settings, members } = parsed.data;
  return { ...result, runtimeChoice: {
    whole: runtime && model ? { runtime, model, ...(settings ? { settings } : {}) } : null,
    members: (members ?? []).map(({ name, ...request }) => ({ name, request })),
  } };
};

const parseWork = (
  rawArguments: Record<string, unknown>,
): DelegateTaskToolInput => {
  if (Object.hasOwn(rawArguments, "target_team_run_id") || Object.hasOwn(rawArguments, "target_agent_run_id")) {
    return parseExistingDelegatedRunInput(rawArguments);
  }
  const result = (Object.hasOwn(rawArguments, "task_id") ? LinkedTaskInputSchema : DescribedTaskInputSchema).safeParse(rawArguments);
  if (!result.success) {
    if (typeof rawArguments.recipient_address !== "string") {
      throw new CollaborationContractError(
        "COLLABORATION_ADDRESS_INVALID",
        "delegate_task needs recipient_address (an address beginning with '/') to create a new task agent, or target_agent_run_id / target_team_run_id with task_id to give a saved Task to one of your task agents.",
      );
    }
    throw new Error(`Invalid delegate_task input: ${parseZodIssues(result.error)}`);
  }
  const { node, ...input } = result.data;
  return { subject: "new_copy", input: node === undefined ? input : { ...input, node } };
};
