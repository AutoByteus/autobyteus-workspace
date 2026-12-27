/**
 * Every migration registered before `20261227_application_memory_folders`, by whether it reads or writes run folders
 * (guideline §4, "Registry order and late predecessors"). Checked against each migration's code (autobyteus-978):
 * - `run-folders`: a prerequisite. It has succeeded before any folder moves, so it never misses one that was moved.
 * - `none`: touches no run folder of the memory folder.
 */
export type ApplicationMemoryPredecessorClass = "run-folders" | "none";

const each = (ids: readonly string[], kind: ApplicationMemoryPredecessorClass): [string, ApplicationMemoryPredecessorClass][] =>
  ids.map((id) => [id, kind]);

export const APPLICATION_MEMORY_FOLDERS_PREDECESSORS: Readonly<Record<string, ApplicationMemoryPredecessorClass>> = Object.freeze(Object.fromEntries([
  ...each([
    "20260706_remove_global_skill_discovery_mode", "20260517_team_run_metadata_member_tree",
    "20260814_team_run_execution_tree_v1", "20260823_repair_team_agent_memory_layout",
    "20260824_team_run_execution_tree_v2", "20260901_agent_org_flat_team_families_v1",
    "20260731_remove_external_runtime_working_context_snapshots", "20260617_raw_trace_rotation_layout",
    "20260707_raw_trace_active_file_name", "20260926_team_context_file_execution_locators_v1",
    "20260731_migrate_native_working_context_snapshots_v5", "20260905_agent_org_history_first_message_summary_v1",
    "20260701_team_communication_projection_addresses", "20260623_remove_self_evolution_run_metadata",
    "20260521_team_run_history_index_v2", "20260521_run_history_index_v2", "20260803_custom_provider_readable_identity",
    "20261015_collaborators_to_delegated_runs_v1", "20261017_task_agent_own_run_v1",
    "20261018_append_only_message_logs_v1", "20261019_remove_work_trace_exports",
    "20261019_delegated_copy_own_file_complete_v1", "20261020_remove_skill_improvement_data",
    "20261030_raw_trace_manifest_runtime_names", "20261111_delegated_runs_own_runs_v1",
    "20261114_preserved_items_after_task_agent_own_run_v1", "20261114_preserved_items_after_own_file_complete_v1",
    "20261114_preserved_items_after_append_only_logs_v1", "20261114_preserved_items_after_team_run_execution_tree_v1",
    "20261114_preserved_items_after_team_run_execution_tree_v2",
    "20261114_preserved_items_after_org_flat_team_families_v1",
    "20261114_preserved_items_after_collaborators_to_delegated_runs_v1",
    "20261114_preserved_items_after_team_run_history_index_v2",
    "20261114_preserved_items_after_remove_skill_improvement_data", "20261119_delegated_run_own_attachment_links",
    "20261119_delegated_run_own_attachment_links_after_task_agent_own_run", "20261122_agent_org_units_own_runs_v1",
    "20261122_agent_org_units_after_org_flat_team_families_v1", "20261122_agent_org_units_after_run_history_index_v2",
    "20261122_agent_org_units_after_append_only_message_logs_v1",
    "20261122_agent_org_units_after_delegated_runs_own_runs_v1",
    "20261122_agent_org_units_after_preserved_items_after_task_agent_own_run_v1",
    "20261122_agent_org_units_after_preserved_items_after_own_file_complete_v1",
    "20261122_agent_org_units_after_preserved_items_after_append_only_logs_v1",
    "20261122_agent_org_units_after_preserved_items_after_team_run_execution_tree_v1",
    "20261122_agent_org_units_after_preserved_items_after_team_run_execution_tree_v2",
    "20261122_agent_org_units_after_preserved_items_after_org_flat_team_families_v1",
    "20261122_agent_org_units_after_preserved_items_after_collaborators_to_delegated_runs_v1",
    "20261122_agent_org_units_after_preserved_items_after_team_run_history_index_v2",
    "20261122_agent_org_units_after_preserved_items_after_remove_skill_improvement_data",
    "20261122_agent_org_units_after_raw_trace_rotation_layout",
    "20261122_agent_org_units_after_team_communication_projection_addresses",
    "20261122_agent_org_units_after_raw_trace_active_file_name",
    "20261122_agent_org_units_after_delegated_run_own_attachment_links",
    "20261122_agent_org_units_after_delegated_run_own_attachment_links_after_task_agent_own_run",
    "20261122_agent_org_units_after_agent_org_history_first_message_summary_v1",
    "20261122_agent_org_units_after_team_context_file_execution_locators_v1",
    "20261122_agent_org_units_after_collaborators_to_delegated_runs_v1",
    "20261122_agent_org_units_after_task_agent_own_run_v1",
    "20261122_agent_org_units_after_delegated_copy_own_file_complete_v1", "20261130_message_sender_marks",
    "20261204_application_short_folders",
  ], "run-folders"),
  ...each([
    "20260727_custom_provider_v1_secret_migration", "20260730_token_usage_custom_provider_model_value_backfill",
    "20260730_token_usage_provider_name_snapshot_backfill", "20260819_token_usage_run_records_v1",
    "20260924_remove_external_messaging_data", "20261005_projects_per_folder_v1", "20261017_project_task_keys_v1",
    "20261025_project_task_titles", "20261006_remove_built_in_project_task_manager", "20261024_node_identity_file_name",
    "20261024_memory_sync_source_id_names", "20261118_remove_retired_built_in_agents", "20261201_peers_to_node_keys",
    "20261206_extension_private_network_tailscale_id", "20261206_peer_private_network_provider",
    "20261207_sandboxes_to_computers", "20261211_remove_docker_desktop_computers",
    "20261216_remove_old_model_routing_logs", "20261220_label_saved_keys", "20261223_token_usage_earlier_usage_rows",
  ], "none"),
]));

export const APPLICATION_MEMORY_FOLDERS_PREREQUISITES: readonly string[] = Object.freeze(
  Object.entries(APPLICATION_MEMORY_FOLDERS_PREDECESSORS).filter(([, kind]) => kind === "run-folders").map(([id]) => id),
);

/**
 * What a second run of a `run-folders` migration does after the move. Settings can run an `ANYTIME` one again when its
 * status is not `SUCCEEDED`; every other one is `STARTUP_ONLY` and not run again after it succeeded.
 * - `keeps-rows`: rebuilds a history index; the row of a run in an application's memory folder stays (D-8).
 * - `memory-folder-only`: lists run folders under `memory/` and converts those; a moved run was converted before it moved.
 * - `empties-team-list`: rebuilds the team history list from its own source and empties it, for the node's teams too,
 *   with or without this move (Task autobyteus-982, which covers the application folders).
 */
export type RunAgainAfterTheMove = "keeps-rows" | "memory-folder-only" | "empties-team-list";

const after = (ids: readonly string[], effect: RunAgainAfterTheMove): [string, RunAgainAfterTheMove][] => ids.map((id) => [id, effect]);

export const APPLICATION_MEMORY_FOLDERS_RUN_AGAIN: Readonly<Record<string, RunAgainAfterTheMove>> = Object.freeze(Object.fromEntries([
  ...after([
    "20260521_run_history_index_v2", "20260521_team_run_history_index_v2",
  ], "keeps-rows"),
  ...after([
    "20260706_remove_global_skill_discovery_mode", "20260517_team_run_metadata_member_tree",
    "20260823_repair_team_agent_memory_layout", "20260824_team_run_execution_tree_v2",
    "20260731_remove_external_runtime_working_context_snapshots", "20260617_raw_trace_rotation_layout",
    "20260707_raw_trace_active_file_name", "20260731_migrate_native_working_context_snapshots_v5",
    "20260701_team_communication_projection_addresses", "20260623_remove_self_evolution_run_metadata",
    "20260803_custom_provider_readable_identity", "20261019_remove_work_trace_exports",
  ], "memory-folder-only"),
  ...after([
    "20260814_team_run_execution_tree_v1",
  ], "empties-team-list"),
]));
