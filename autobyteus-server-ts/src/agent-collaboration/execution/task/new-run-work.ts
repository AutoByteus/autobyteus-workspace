import { ownTeamDelegationRefusedMessage, selfDelegationRefusedMessage } from "../../collaborators/collaborator-errors.js";
import { CollaborationContractError } from "../../domain/collaboration-contract-error.js";
import type { DelegationIndex } from "../../delegation/delegation-index.js";
import type { DelegationWork } from "../../../model-routing/domain/model-routing-types.js";
import type { RootExecutionIdentity } from "../domain/root-execution-identity.js";
import { runReferenceOf, type TaskExecutionResourcePort } from "./task-execution-resource-port.js";
import { TaskDelegationError, type SpawnTaskInput } from "./task-delegation-command.js";
import { requireTaskString, validateTaskReferenceFiles, type DelegatedProjectTask } from "./task-execution-input.js";

type Join = Readonly<{ role: "assigned"; taskId: string } | { role: "assigned"; adHocTask: { description: string; referenceFiles: readonly string[] } } | { role: "subWork" }>;
export type NewRunWork = Readonly<{ description: string; comments: readonly string[]; referenceFiles: readonly string[]; task?: DelegatedProjectTask; join: Join; delegation: DelegationWork }>;

/**
 * CM-1 for a delegated run (CR-461-050): the address it was delegated to (its Task entry's `recipientAddress`), or one
 * inside it, is itself, as base's hosted delegated run at that address was; refused before any placement. `null` otherwise.
 */
export const ownNameRefusal = (senderRun: RootExecutionIdentity, ownName: string | undefined, address: string): CollaborationContractError | null => {
  const target = address.trim();
  if (!ownName || (target !== ownName && !target.startsWith(`${ownName}/`))) return null;
  return new CollaborationContractError("COLLABORATION_SELF_TARGET_REJECTED",
    senderRun.rootSubjectKind === "agent_team" ? ownTeamDelegationRefusedMessage(target) : selfDelegationRefusedMessage(target));
};
const firstLineOf = (description: string): string => description.split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? "";
const workText = (description: string, comments: readonly string[]): string =>
  comments.length ? [description, "", "Comments:", ...comments.map((comment) => `- ${comment}`)].join("\n") : description;

/** Step 1 (DS-1): the work and how the new run joins a Task, from the sender's own run's Task work (the tree). */
export const prepareWork = async (
  senderRun: RootExecutionIdentity, spawn: SpawnTaskInput,
  tasks: TaskExecutionResourcePort, tree: () => Pick<DelegationIndex, "currentTaskOf">,
): Promise<NewRunWork> => {
  const linked = Object.prototype.hasOwnProperty.call(spawn, "task_id");
  const allowed = linked ? ["recipient_address", "task_id"] : ["recipient_address", "description", "reference_files"];
  if (Object.keys(spawn).some((key) => !allowed.includes(key))) throw new TaskDelegationError("VALIDATION_ERROR", "Delegation accepts exactly one work source.");
  const senderReference = runReferenceOf(senderRun);
  const current = senderReference ? tree().currentTaskOf(senderReference) : null;
  if (linked) {
    if (current) throw new TaskDelegationError("TASK_AGENT_RESOURCE_OWNED_SENDER", "You are a task agent, so you can't use task_id. Delegate with a description instead; that work is part of your Task.");
    const saved = await tasks.resolveAssignment(requireTaskString(spawn.task_id, "task_id"));
    return {
      description: saved.description, comments: saved.comments, task: { taskKey: saved.taskReference, projectId: saved.projectId },
      referenceFiles: await validateTaskReferenceFiles(saved.referenceFiles), join: { role: "assigned", taskId: saved.taskId },
      delegation: { text: workText(saved.description, saved.comments), task: { taskId: saved.taskId, taskKey: saved.taskReference, projectId: saved.projectId, title: saved.title } },
    };
  }
  if (current && !current.open) throw new TaskDelegationError("TASK_AGENT_RESOURCE_CLOSED", "Your Task is DONE or CANCELLED, so you can't start new work.");
  // A run no Task names could not be told apart from an unreadable Task's work: refuse before any planning.
  if (!current) tasks.assertResourceDataReadable();
  const description = requireTaskString(spawn.description, "description");
  const referenceFiles = await validateTaskReferenceFiles(spawn.reference_files ?? []);
  if (current) {
    const identity = await tasks.describeTask(current.taskId);
    return { description, comments: [], referenceFiles, join: { role: "subWork" }, delegation: { text: description, task: { taskId: current.taskId, ...identity } } };
  }
  return { description, comments: [], referenceFiles, join: { role: "assigned", adHocTask: { description, referenceFiles } },
    delegation: { text: description, task: { taskId: null, taskKey: null, projectId: null, title: firstLineOf(description) } } };
};
