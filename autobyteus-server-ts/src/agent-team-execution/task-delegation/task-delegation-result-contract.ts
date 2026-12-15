import { z } from "zod";

const NonBlankTaskResultStringSchema = z.string().trim().min(1);
const LaunchesSchema = z.array(z.strictObject({
  name: NonBlankTaskResultStringSchema, runtime: NonBlankTaskResultStringSchema, model: NonBlankTaskResultStringSchema,
  settings: z.record(z.string(), z.unknown()).optional(),
  chosen_by: z.enum(["delegator", "agent_default", "team_default", "model_router", "agent_history", "node_fallback",
    "inherited", "configured", "not_recorded"]),
  chooser: NonBlankTaskResultStringSchema.optional(),
  reason: NonBlankTaskResultStringSchema.optional(),
})).min(1);

const LaunchNotesSchema = z.array(NonBlankTaskResultStringSchema).min(1);

/**
 * The `delegate_task` result. Success names the delegated run for what it is: a delegated Agent run by its
 * `target_agent_run_id`; a delegated Team run by its `target_team_run_id` and its coordinator's
 * `target_team_coordinator_agent_run_id`. `task_id` is present only when the delegation created a Task
 * with no Project. `node` is present only when the task agent runs on a peer node (the peer's name here);
 * `files_sent` only when reference files were copied to that node (autobyteus-587 RF-6).
 * `launches` is present for new runs only. Notes describe skipped layers, routing and unknown usage. Failure (`delegated: false`) carries the
 * reason and no run ID; a remote start that waits for the person's launch choice (autobyteus-771 UC-007) also carries
 * `pending_start_id` and `node`, and the agent is told later when it starts or is cancelled.
 */
export const DelegateTaskResultSchema = z.union([
  z.strictObject({
    delegated: z.literal(true),
    target_kind: z.literal("agent"),
    target_agent_run_id: NonBlankTaskResultStringSchema,
    node: NonBlankTaskResultStringSchema.optional(),
    task_id: NonBlankTaskResultStringSchema.optional(),
    launches: LaunchesSchema.optional(),
    launch_notes: LaunchNotesSchema.optional(),
    files_sent: z.number().int().positive().optional(),
  }),
  z.strictObject({
    delegated: z.literal(true),
    target_kind: z.literal("team"),
    target_team_run_id: NonBlankTaskResultStringSchema,
    target_team_coordinator_agent_run_id: NonBlankTaskResultStringSchema,
    node: NonBlankTaskResultStringSchema.optional(),
    task_id: NonBlankTaskResultStringSchema.optional(),
    launches: LaunchesSchema.optional(),
    launch_notes: LaunchNotesSchema.optional(),
    files_sent: z.number().int().positive().optional(),
  }),
  z.strictObject({ delegated: z.literal(false), message: NonBlankTaskResultStringSchema }),
  z.strictObject({
    delegated: z.literal(false),
    pending_start_id: NonBlankTaskResultStringSchema,
    node: NonBlankTaskResultStringSchema,
    message: NonBlankTaskResultStringSchema,
  }),
]);

export type DelegateTaskResult = z.infer<typeof DelegateTaskResultSchema>;
