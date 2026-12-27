/**
 * Every migration registered before `20261227_application_memory_folders`, by whether it reads or writes run folders
 * (guideline §4, "Registry order and late predecessors"). Checked against each migration's code (autobyteus-978):
 * - `run-folders`: a prerequisite. It has succeeded before any folder moves, so it never misses one that was moved.
 *   Each is `STARTUP_ONLY`, so none is run again after that.
 * - `none`: touches no run folder of the memory folder.
 */
export type ApplicationMemoryPredecessorClass = "run-folders" | "none";

const each = (ids: readonly string[], kind: ApplicationMemoryPredecessorClass): [string, ApplicationMemoryPredecessorClass][] =>
  ids.map((id) => [id, kind]);

export const APPLICATION_MEMORY_FOLDERS_PREDECESSORS: Readonly<Record<string, ApplicationMemoryPredecessorClass>> = Object.freeze(Object.fromEntries([
  ...each(["20261130_message_sender_marks", "20261204_application_short_folders"], "run-folders"),
  ...each([
    "20261201_peers_to_node_keys", "20261206_extension_private_network_tailscale_id",
    "20261206_peer_private_network_provider", "20261207_sandboxes_to_computers", "20261211_remove_docker_desktop_computers",
    "20261216_remove_old_model_routing_logs", "20261220_label_saved_keys", "20261223_token_usage_earlier_usage_rows",
  ], "none"),
]));

export const APPLICATION_MEMORY_FOLDERS_PREREQUISITES: readonly string[] = Object.freeze(
  Object.entries(APPLICATION_MEMORY_FOLDERS_PREDECESSORS).filter(([, kind]) => kind === "run-folders").map(([id]) => id),
);
