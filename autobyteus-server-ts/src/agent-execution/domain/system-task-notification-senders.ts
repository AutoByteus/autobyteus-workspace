/**
 * `sender_id` of the conversation notice a Claude session emits before a turn the Claude
 * CLI started itself (a background task completed). Shared by the Claude backend, which
 * produces it, and agent memory, which records only this producer's notices.
 */
export const CLAUDE_BACKGROUND_TASK_NOTICE_SENDER_ID = "system.claude_background_task";

/**
 * `sender_id` of the conversation notice an ACP session emits when Grok Build starts a turn itself (a provider-started
 * turn, for example after a background command ended); the content is Grok's own reminder text (autobyteus-517).
 * Shared by the Grok session profile, which produces it, and agent memory, which records it.
 */
export const GROK_PROVIDER_TURN_NOTICE_SENDER_ID = "system.grok_provider_turn";

/**
 * `sender_id` of the platform notice that tells a run a skill it uses changed on disk. Shared by
 * the skill update notice service, which produces it, and agent memory, which records it.
 */
export const SKILL_UPDATE_NOTICE_SENDER_ID = "system.skill_update_notifier";

/**
 * `sender_id` of the platform notice that tells a run its tool list changed. Shared by the tool
 * list update service, which produces it, and agent memory, which records it.
 */
export const TOOL_LIST_UPDATE_NOTICE_SENDER_ID = "system.tool_list_update_notifier";

/**
 * `sender_id` of the platform notice that tells a native run its background tasks finished (autobyteus-338). Shared
 * by the background task notice service, which produces it, and agent memory, which records it.
 */
export const BACKGROUND_TASK_NOTICE_SENDER_ID = "system.background_task_notifier";

/**
 * `sender_id` of the platform notice that tells a team member its team changed (members joined or left, its rules).
 * Shared by the team change notice source, which produces it, and agent memory, which records it.
 */
export const TEAM_CHANGE_NOTICE_SENDER_ID = "system.team_change_notifier";

/**
 * `sender_id` of a routing request posted into the node's Model Router agent (autobyteus-32 A-31). Shared by Model
 * Routing, which produces it, and agent memory, which records it so the agent's conversation keeps its requests.
 */
export const MODEL_ROUTER_REQUEST_SENDER_ID = "system.model_router";

/**
 * `sender_id` of the notice a run receives when it is resumed after an update restart (autobyteus-285). Shared by
 * restart resume, which produces it, and agent memory, which records it in the run's conversation.
 */
export const RESTART_RESUME_NOTICE_SENDER_ID = "system.restart_resume";

/**
 * `sender_id` of the agent runtime switch marker and of the hand-over notice the new agent receives with its first input.
 * The marker is recorded once at the activation; the live notice only shows it, so this id is deliberately not recorded
 * by the live-event path.
 */
export const RUNTIME_HANDOVER_NOTICE_SENDER_ID = "system.runtime_handover";

/**
 * `sender_id` of the notice a run shows when its runtime reached a usage limit and no other runtime is usable
 * (autobyteus-646 C-5, REQ-007). Shared by the usage-limit switch listener, which produces it, and agent memory, which
 * records it in the run's conversation.
 */
export const USAGE_LIMIT_NOTICE_SENDER_ID = "system.usage_limit";

/**
 * `sender_id` of the notice a run receives when the user continues a failed turn (autobyteus-83): "Continue the task where
 * it was left off." Shared by the continue notice builder, which produces it, and agent memory, which records it in the
 * run's conversation (shown as "Continued after an error").
 */
export const FAILED_TURN_CONTINUE_SENDER_ID = "system.failed_turn_continue";

/**
 * `sender_id` of a delegation's work packet, shown as the delegated run's first notice ("New task", autobyteus-677
 * REQ-002) instead of a message from the person. Shared by the packet's builder, which tags it, and agent memory, which
 * records it.
 */
export const TASK_DELEGATION_NOTICE_SENDER_ID = "system.task_delegation";

/**
 * `sender_id` of the notice that tells a delegating agent what became of a delegation that waited at the delegation card
 * (autobyteus-771 UC-007): started on the other node (with the run IDs), or cancelled by the person.
 */
export const DELEGATION_NOTICE_SENDER_ID = "system.delegation";

/**
 * `sender_id` of the notice that continues a run after the account of its runtime was switched or signed in again
 * (autobyteus-959). Shared by the account change notice, which produces it, agent memory, which records it in the run's
 * conversation, and the turn failure records, for which it continues a failed turn.
 */
export const ACCOUNT_CHANGE_NOTICE_SENDER_ID = "system.account_change";

/**
 * `sender_id` of the notice that tells a run stopped at work for a change of its runtime or model to go on
 * (autobyteus-98). Shared by the runtime change notice, which produces it, agent memory, which records it in the run's
 * conversation, and the turn failure records, for which it continues a failed turn.
 */
export const RUNTIME_CHANGE_NOTICE_SENDER_ID = "system.runtime_change";
