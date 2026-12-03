/**
 * How each migration registered before `20261203_old_team_member_attachment_links_v1` acts on what it reads and converts
 * (guideline §4, "Registry order and late predecessors"): Team members' old attachment links in run traces, judged by
 * the folder that holds the trace and its Team's tree (autobyteus-708 R2-b, AR-003). Checked against each migration's
 * code, starting from `20261130_message_sender_marks`'s classification of the same trace files:
 * - `prerequisite`: places the run folders and Team trees this one proves owners by. It must have succeeded first.
 * - `reader`: selects by the old link form. `20260926` converts the same links to the same targets; run late, it finds
 *   none left, or skips today's trees.
 * - `relocator`: moves, renames or rewrites raw trace files (or other fields of them), Team trees or run folders. This
 *   one reads every trace at its current place by content, so one finishing late moves lines already converted; none
 *   writes an old Team member link. A link this one could not prove before such a late write stays, named in its status.
 * - `none`: touches no raw trace, no Team tree and no run folder.
 * No earlier migration writes an old Team member link (only the runtime before `20260926` did). `20260926` writes the
 * Team-route form K4 converts, but only into the traces of a Team tree's members, in the Team's folder (and no migration
 * writes K5's Org-route form: only the v1.5.12 web did); a run gets to
 * `memory/agents/` only through `20261017`, `20261111` or `20261122`, its prerequisites, so no Team-route link reaches a
 * run of its own after this one ran. The `run_metadata.json` fields K5 reads are written by two of those prerequisites:
 * `delegatedFrom` by `20261111` (and by `20261122` for an Org's delegations), `containedIn` by `20261122`. So none is a
 * writer and no follow-up is needed.
 */
export type OldMemberLinkPredecessorClass = "prerequisite" | "reader" | "relocator" | "none";

const each = (ids: readonly string[], kind: OldMemberLinkPredecessorClass): [string, OldMemberLinkPredecessorClass][] => ids.map((id) => [id, kind]);

export const OLD_TEAM_MEMBER_ATTACHMENT_LINKS_PREDECESSORS: Readonly<Record<string, OldMemberLinkPredecessorClass>> = Object.freeze(Object.fromEntries([
  ...each(["20261017_task_agent_own_run_v1", "20261111_delegated_runs_own_runs_v1", "20261122_agent_org_units_own_runs_v1"], "prerequisite"),
  ...each(["20260926_team_context_file_execution_locators_v1"], "reader"),
  ...each([
    "20260814_team_run_execution_tree_v1", "20260824_team_run_execution_tree_v2",
    "20260617_raw_trace_rotation_layout", "20260707_raw_trace_active_file_name", "20260823_repair_team_agent_memory_layout",
    "20260901_agent_org_flat_team_families_v1", "20261015_collaborators_to_delegated_runs_v1", "20261019_delegated_copy_own_file_complete_v1",
    "20261114_preserved_items_after_task_agent_own_run_v1", "20261114_preserved_items_after_own_file_complete_v1",
    "20261114_preserved_items_after_append_only_logs_v1", "20261114_preserved_items_after_team_run_execution_tree_v1",
    "20261114_preserved_items_after_team_run_execution_tree_v2", "20261114_preserved_items_after_org_flat_team_families_v1",
    "20261114_preserved_items_after_collaborators_to_delegated_runs_v1", "20261114_preserved_items_after_team_run_history_index_v2",
    "20261114_preserved_items_after_remove_skill_improvement_data",
    "20261119_delegated_run_own_attachment_links", "20261119_delegated_run_own_attachment_links_after_task_agent_own_run",
    "20261122_agent_org_units_after_org_flat_team_families_v1", "20261122_agent_org_units_after_run_history_index_v2",
    "20261122_agent_org_units_after_append_only_message_logs_v1", "20261122_agent_org_units_after_delegated_runs_own_runs_v1",
    "20261122_agent_org_units_after_preserved_items_after_task_agent_own_run_v1",
    "20261122_agent_org_units_after_preserved_items_after_own_file_complete_v1",
    "20261122_agent_org_units_after_preserved_items_after_append_only_logs_v1",
    "20261122_agent_org_units_after_preserved_items_after_team_run_execution_tree_v1",
    "20261122_agent_org_units_after_preserved_items_after_team_run_execution_tree_v2",
    "20261122_agent_org_units_after_preserved_items_after_org_flat_team_families_v1",
    "20261122_agent_org_units_after_preserved_items_after_collaborators_to_delegated_runs_v1",
    "20261122_agent_org_units_after_preserved_items_after_team_run_history_index_v2",
    "20261122_agent_org_units_after_preserved_items_after_remove_skill_improvement_data",
    "20261122_agent_org_units_after_raw_trace_rotation_layout", "20261122_agent_org_units_after_team_communication_projection_addresses",
    "20261122_agent_org_units_after_raw_trace_active_file_name", "20261122_agent_org_units_after_delegated_run_own_attachment_links",
    "20261122_agent_org_units_after_delegated_run_own_attachment_links_after_task_agent_own_run",
    "20261122_agent_org_units_after_agent_org_history_first_message_summary_v1",
    "20261122_agent_org_units_after_team_context_file_execution_locators_v1",
    "20261122_agent_org_units_after_collaborators_to_delegated_runs_v1", "20261122_agent_org_units_after_task_agent_own_run_v1",
    "20261122_agent_org_units_after_delegated_copy_own_file_complete_v1",
    "20261130_message_sender_marks",
  ], "relocator"),
  ...each([
    "20260521_run_history_index_v2", "20260521_team_run_history_index_v2",
    "20260905_agent_org_history_first_message_summary_v1",
    "20260727_custom_provider_v1_secret_migration", "20260706_remove_global_skill_discovery_mode", "20260517_team_run_metadata_member_tree",
    "20260730_token_usage_custom_provider_model_value_backfill",
    "20260730_token_usage_provider_name_snapshot_backfill", "20260819_token_usage_run_records_v1",
    "20260731_remove_external_runtime_working_context_snapshots", "20260731_migrate_native_working_context_snapshots_v5",
    "20260701_team_communication_projection_addresses", "20260623_remove_self_evolution_run_metadata",
    "20260803_custom_provider_readable_identity", "20260924_remove_external_messaging_data", "20261005_projects_per_folder_v1",
    "20261017_project_task_keys_v1", "20261025_project_task_titles", "20261006_remove_built_in_project_task_manager",
    "20261018_append_only_message_logs_v1", "20261019_remove_work_trace_exports", "20261020_remove_skill_improvement_data",
    "20261024_node_identity_file_name", "20261024_memory_sync_source_id_names", "20261030_raw_trace_manifest_runtime_names",
    "20261118_remove_retired_built_in_agents", "20261201_peers_to_node_keys",
  ], "none"),
]));
