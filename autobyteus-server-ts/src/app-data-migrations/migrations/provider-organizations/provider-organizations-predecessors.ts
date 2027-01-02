/** Only the label migration writes a source record. STARTUP_ONLY: after success it never writes again.
 * Earlier usage rows are inserted without a payer, so neither payer column is affected. */
export const PROVIDER_ORGANIZATIONS_PREDECESSORS = {
  "20261130_message_sender_marks": "none",
  "20261201_peers_to_node_keys": "none",
  "20261204_application_short_folders": "none",
  "20261206_extension_private_network_tailscale_id": "none",
  "20261206_peer_private_network_provider": "none",
  "20261207_sandboxes_to_computers": "none",
  "20261211_remove_docker_desktop_computers": "none",
  "20261216_remove_old_model_routing_logs": "none",
  "20261220_label_saved_keys": "vault-record",
  "20261223_token_usage_earlier_usage_rows": "none",
  "20261227_application_memory_folders": "none",
} as const;

export const PROVIDER_ORGANIZATIONS_PREREQUISITES = Object.entries(PROVIDER_ORGANIZATIONS_PREDECESSORS)
  .filter(([, kind]) => kind === "vault-record").map(([id]) => id);
