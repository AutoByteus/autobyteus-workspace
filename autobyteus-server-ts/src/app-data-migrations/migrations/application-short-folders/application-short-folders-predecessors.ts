/**
 * How each migration registered before `20261204_application_short_folders` acts on what it moves (guideline §4,
 * "Registry order and late predecessors"): `workspaceRootPath` values that point into an application's folder. Checked
 * against each migration's code (autobyteus-732 implementation, A-07):
 * - `copier`: writes `workspaceRootPath` values into run records or history indexes, built only from files step 6 also
 *   rewrites (`REFERENCE_FILE_NAMES`: run metadata, team and Org trees, the retired `team_run_metadata.json`, the three
 *   indexes). One finishing late, after this migration, copies new paths: it is not a writer of old ones, so it needs
 *   no follow-up.
 * - `launch-selectors`: rewrites only the model selector of an app's saved launch overrides and keeps every other field
 *   of the current cell (`custom-provider-readable-id`), so a late run keeps the new `workspaceRootPath`.
 * - `project-links`: writes Project folder links: folders the user chose, not run references; step 6 does not touch them.
 * - `none`: writes no `workspaceRootPath`.
 * No earlier migration writes an old folder path after this one ran, so none gets a follow-up.
 */
export type ApplicationShortFoldersPredecessorClass = "copier" | "launch-selectors" | "project-links" | "none";

const each = (ids: readonly string[], kind: ApplicationShortFoldersPredecessorClass): [string, ApplicationShortFoldersPredecessorClass][] =>
  ids.map((id) => [id, kind]);

const PRESERVED_ITEMS_FOLLOW_UPS = [
  "task_agent_own_run_v1", "own_file_complete_v1", "append_only_logs_v1", "team_run_execution_tree_v1",
  "team_run_execution_tree_v2", "org_flat_team_families_v1", "collaborators_to_delegated_runs_v1",
  "team_run_history_index_v2", "remove_skill_improvement_data",
].map((suffix) => `20261114_preserved_items_after_${suffix}`);

const ORG_UNITS_FOLLOW_UPS = [
  "org_flat_team_families_v1", "run_history_index_v2", "append_only_message_logs_v1", "delegated_runs_own_runs_v1",
  ...["task_agent_own_run_v1", "own_file_complete_v1", "append_only_logs_v1", "team_run_execution_tree_v1",
    "team_run_execution_tree_v2", "org_flat_team_families_v1", "collaborators_to_delegated_runs_v1",
    "team_run_history_index_v2", "remove_skill_improvement_data"].map((suffix) => `preserved_items_after_${suffix}`),
  "raw_trace_rotation_layout", "team_communication_projection_addresses", "raw_trace_active_file_name",
  "delegated_run_own_attachment_links", "delegated_run_own_attachment_links_after_task_agent_own_run",
  "agent_org_history_first_message_summary_v1", "team_context_file_execution_locators_v1",
  "collaborators_to_delegated_runs_v1", "task_agent_own_run_v1", "delegated_copy_own_file_complete_v1",
].map((suffix) => `20261122_agent_org_units_after_${suffix}`);

export const APPLICATION_SHORT_FOLDERS_PREDECESSORS: Readonly<Record<string, ApplicationShortFoldersPredecessorClass>> = Object.freeze(Object.fromEntries([
  ...each([
    // The retired team_run_metadata.json, rewritten from itself into the member tree shape.
    "20260517_team_run_metadata_member_tree",
    // Team trees and their index rows, from the retired team_run_metadata.json and member run metadata.
    "20260814_team_run_execution_tree_v1",
    // Tree v2 from tree v1 (the same file name).
    "20260824_team_run_execution_tree_v2",
    // Org trees and the Org index, from released Org trees.
    "20260901_agent_org_flat_team_families_v1",
    // The two indexes, rebuilt from run metadata, the retired team metadata and their existing rows.
    "20260521_team_run_history_index_v2", "20260521_run_history_index_v2",
    // Delegated runs' own files and index rows, from the coordinating runs' metadata and trees.
    "20261015_collaborators_to_delegated_runs_v1", "20261017_task_agent_own_run_v1",
    "20261019_delegated_copy_own_file_complete_v1", "20261111_delegated_runs_own_runs_v1", ...PRESERVED_ITEMS_FOLLOW_UPS,
    // Org units' own run files and index rows, from Org trees.
    "20261122_agent_org_units_own_runs_v1", ...ORG_UNITS_FOLLOW_UPS,
  ], "copier"),
  ...each(["20260803_custom_provider_readable_identity"], "launch-selectors"),
  ...each(["20261005_projects_per_folder_v1", "20261017_project_task_keys_v1"], "project-links"),
  ...each([
    "20260727_custom_provider_v1_secret_migration", "20260706_remove_global_skill_discovery_mode",
    "20260823_repair_team_agent_memory_layout",
    "20260730_token_usage_custom_provider_model_value_backfill", "20260730_token_usage_provider_name_snapshot_backfill",
    "20260819_token_usage_run_records_v1", "20260731_remove_external_runtime_working_context_snapshots",
    "20260617_raw_trace_rotation_layout", "20260707_raw_trace_active_file_name",
    "20260926_team_context_file_execution_locators_v1", "20260731_migrate_native_working_context_snapshots_v5",
    "20260905_agent_org_history_first_message_summary_v1", "20260701_team_communication_projection_addresses",
    "20260623_remove_self_evolution_run_metadata", "20260924_remove_external_messaging_data",
    "20261025_project_task_titles", "20261006_remove_built_in_project_task_manager",
    "20261018_append_only_message_logs_v1", "20261019_remove_work_trace_exports", "20261020_remove_skill_improvement_data",
    "20261024_node_identity_file_name", "20261024_memory_sync_source_id_names", "20261030_raw_trace_manifest_runtime_names",
    "20261118_remove_retired_built_in_agents", "20261119_delegated_run_own_attachment_links",
    "20261119_delegated_run_own_attachment_links_after_task_agent_own_run",
    "20261130_message_sender_marks", "20261201_peers_to_node_keys",
  ], "none"),
]));
