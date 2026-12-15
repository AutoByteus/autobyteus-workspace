import {
  TaskDelegationError,
  type TaskDelegationOutcome,
} from "../../agent-collaboration/execution/task/task-delegation-command.js";
import type { DelegateTaskResult } from "../../agent-team-execution/task-delegation/task-delegation-result-contract.js";
import type { TaskDelegationToolErrorPayload } from "./task-delegation-tool-contract.js";
import { collaborationErrorTextForAgent, isCollaborationContractError } from "../../agent-collaboration/domain/collaboration-contract-error.js";

export const toTaskDelegationToolErrorPayload = (
  error: unknown,
): TaskDelegationToolErrorPayload => {
  if (error instanceof TaskDelegationError || isCollaborationContractError(error)) {
    return {
      error: {
        code: error.code,
        message: collaborationErrorTextForAgent(error, "delegate_task"),
      },
    };
  }
  return {
    error: {
      code: "TASK_DELEGATION_ERROR",
      message: error instanceof Error ? error.message : String(error),
    },
  };
};

/** The internal outcome as the tool's explicit-ID result (snake_case only at this edge). */
export const toDelegateTaskResult = (outcome: TaskDelegationOutcome): DelegateTaskResult => {
  if (!outcome.delegated) {
    // autobyteus-771 UC-007: a remote start held for the person's launch choice (AR-017).
    return "pending" in outcome && outcome.pending
      ? { delegated: false, pending_start_id: outcome.pending.pendingStartId, node: outcome.pending.node, message: outcome.message }
      : { delegated: false, message: outcome.message };
  }
  // `node`: the peer's name, for a task agent or a task agent team on a peer node (REQ-304).
  const extras = {
    ...(outcome.node ? { node: outcome.node } : {}),
    ...(outcome.taskId ? { task_id: outcome.taskId } : {}),
    ...(outcome.launches ? { launches: outcome.launches.map(({ chosenBy, ...launch }) => ({ ...launch, chosen_by: chosenBy })) } : {}),
    ...(outcome.launchNotes?.length ? { launch_notes: [...outcome.launchNotes] } : {}),
    ...(outcome.filesSent ? { files_sent: outcome.filesSent } : {}),
  };
  return outcome.delegatedRun.kind === "agent"
    ? { delegated: true, target_kind: "agent", target_agent_run_id: outcome.delegatedRun.agentRunId, ...extras }
    : { delegated: true, target_kind: "team", target_team_run_id: outcome.delegatedRun.teamRunId,
      target_team_coordinator_agent_run_id: outcome.delegatedRun.teamCoordinatorAgentRunId, ...extras };
};
