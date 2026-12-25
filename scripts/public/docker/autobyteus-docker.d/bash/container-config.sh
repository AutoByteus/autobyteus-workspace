# Launcher desired configuration, exact argument construction and the storage text.

# True when one of this computer's network interfaces has the address now (Linux: ip; macOS: ifconfig).
computer_has_address() {
  local listing
  listing="$( { ip -4 addr show || true; ifconfig || true; } 2>/dev/null )"
  grep -Eq "inet (addr:)?${1//./\\.}([/ ]|\$)" <<<"$listing"
}

# This computer's Tailscale IPv4 address: what the first Tailscale CLI found answers, while a network interface has it
# (the CLI names the address while Tailscale is off too); nothing otherwise.
host_tailscale_address() {
  local cli address
  for cli in tailscale /Applications/Tailscale.app/Contents/MacOS/Tailscale; do
    command -v "$cli" >/dev/null 2>&1 || continue
    address="$("$cli" ip -4 2>/dev/null | head -n 1 | tr -d '[:space:]')" || address=""
    if [[ "$address" =~ ^100\.[0-9]+\.[0-9]+\.[0-9]+$ ]] && computer_has_address "$address"; then printf '%s\n' "$address"; fi
    return 0
  done
  return 0
}

# Where the node's port is published (node access model NA-4): this computer, and its Tailscale address while it has it;
# every address with --allow-local-network. A container cannot tell this computer from the local network, so the
# published addresses are the node's network admission.
publish_addresses() {
  if [[ "${ALLOW_LOCAL_NETWORK:-0}" == "1" ]]; then
    printf 'all\n'
    return
  fi
  printf '127.0.0.1\n'
  host_tailscale_address
}

publish_text() { publish_addresses | paste -sd ',' -; }

# The old `<node>-workspace` volume, when this node already has it (FU-004, autobyteus-344). Only such a node mounts it
# and names it in its config hash and storage text, so an existing node keeps its hash and is not recreated; a new
# node gets none. Nothing else reads the volume.
legacy_workspace_volume() {
  local volume
  volume="$(volume_prefix_for "$1")-workspace"
  if docker volume inspect "$volume" >/dev/null 2>&1; then printf '%s\n' "$volume"; fi
  return 0
}

desired_config_hash() {
  local node_name="$1" image_ref="$2" volume_prefix workspace_volume workspace_root node_workspace_host shared_host
  volume_prefix="$(volume_prefix_for "$node_name")"
  workspace_volume="$(legacy_workspace_volume "$node_name")"
  workspace_root="$(shared_workspace_root)"
  node_workspace_host="$(node_workspace_host_path "$node_name")"
  shared_host="$(shared_workspace_host_path)"
  { printf 'version=%s\nstate=%s\nnode=%s\nimage=%s\nbackend=%s\n' \
      "$CONFIG_HASH_VERSION" "$(state_identity)" "$node_name" "$image_ref" "$BACKEND_PORT"
    [[ -z "$workspace_volume" ]] || printf 'workspace_volume=%s\n' "$workspace_volume"
    [[ -z "${VPN_PORT:-}" ]] || printf 'vpn_port=%s\n' "$VPN_PORT"
    printf 'data_volume=%s-data\nroot_volume=%s-root-home\nchromium_profile_volume=%s-chromium-profile\nchromium_profile_target=%s\nserver_packages_volume=%s-server-packages\nserver_packages_target=%s\nshared_workspace_root=%s\nnode_workspace_host=%s\nnode_workspace_target=%s\nshared_workspace_host=%s\nshared_workspace_target=%s\ntemp_workspace_env=AUTOBYTEUS_TEMP_WORKSPACE_DIR=%s\nserver_host=http://localhost:%s\npublish=%s\n' \
      "$volume_prefix" "$volume_prefix" "$volume_prefix" "$CHROMIUM_PROFILE_CONTAINER_PATH" "$volume_prefix" "$SERVER_PACKAGES_CONTAINER_PATH" "$workspace_root" "$node_workspace_host" "$WORKSPACE_CONTAINER_PATH" "$shared_host" "$SHARED_CONTAINER_PATH" "$TEMP_WORKSPACE_ENV_VALUE" "$BACKEND_PORT" "$(publish_text)"
  } | hash_text
}

run_container() {
  local node_name="$1" container_name="$2" image_ref="$3" config_hash="$4" output volume_prefix node_workspace_host shared_host
  local address workspace_volume publish_args=() workspace_args=() name_args=()
  volume_prefix="$(volume_prefix_for "$node_name")"
  workspace_volume="$(legacy_workspace_volume "$node_name")"
  [[ -z "$workspace_volume" ]] || workspace_args=(-v "${workspace_volume}:/app/autobyteus-server-ts/workspace")
  ensure_shared_workspace_dirs "$node_name"
  while IFS= read -r address; do
    [[ -n "$address" ]] || continue
    if [[ "$address" == "all" ]]; then publish_args+=(-p "${BACKEND_PORT}:8000"); else publish_args+=(-p "${address}:${BACKEND_PORT}:8000"); fi
  done < <(publish_addresses)
  # The VPN this node runs is reached from outside: its devices are admitted by their keys, not by the published address.
  [[ -z "${VPN_PORT:-}" ]] || publish_args+=(-p "${VPN_PORT}:${VPN_PORT}/udp")
  [[ -z "${VPN_PORT:-}" ]] || name_args=(--hostname "$(vpn_server_name "$node_name")")
  node_workspace_host="$(node_workspace_host_path "$node_name")"
  shared_host="$(shared_workspace_host_path)"
  local run_args=(
    --name "$container_name" \
    ${name_args[@]+"${name_args[@]}"} \
    --restart unless-stopped \
    --label "${LAUNCHER_LABEL_KEY}=${LAUNCHER_LABEL_VALUE}" \
    --label "${NODE_LABEL_KEY}=${node_name}" \
    --label "${STATE_LABEL_KEY}=$(state_identity)" \
    --label "${CONFIG_LABEL_KEY}=${config_hash}" \
    -e AUTOBYTEUS_DATA_DIR=/home/autobyteus/data \
    -e AUTOBYTEUS_BIND_HOST=0.0.0.0 \
    -e AUTOBYTEUS_SERVER_PORT=8000 \
    -e "AUTOBYTEUS_SERVER_HOST=http://localhost:${BACKEND_PORT}" \
    -e APP_ENV=production \
    -e LOG_LEVEL=INFO \
    -e "AUTOBYTEUS_TEMP_WORKSPACE_DIR=${TEMP_WORKSPACE_ENV_VALUE}" \
    ${workspace_args[@]+"${workspace_args[@]}"} \
    -v "${volume_prefix}-data:/home/autobyteus/data" \
    -v "${volume_prefix}-root-home:/root" \
    -v "${volume_prefix}-chromium-profile:${CHROMIUM_PROFILE_CONTAINER_PATH}" \
    -v "${volume_prefix}-server-packages:${SERVER_PACKAGES_CONTAINER_PATH}" \
    --cap-add SYS_ADMIN \
    --security-opt seccomp=unconfined \
    "${publish_args[@]}" \
    --mount "type=bind,source=${node_workspace_host},target=${WORKSPACE_CONTAINER_PATH}" \
    --mount "type=bind,source=${shared_host},target=${SHARED_CONTAINER_PATH}"
  )

  output="$(docker run -d "${run_args[@]}" "$image_ref" 2>&1)"
  printf '%s\n' "$output"
}

print_storage_for_node() {
  local node_name="$1" volume_prefix workspace_volume workspace_line=""
  volume_prefix="$(volume_prefix_for "$node_name")"
  workspace_volume="$(legacy_workspace_volume "$node_name")"
  [[ -z "$workspace_volume" ]] || workspace_line=$'\n'"  ${workspace_volume} -> /app/autobyteus-server-ts/workspace (existing build/runtime workspace volume)"
  cat <<STORAGE
AutoByteus Docker storage: ${node_name}
Private Docker named volumes (kept during recreate/destroy/reset):
  ${volume_prefix}-data -> /home/autobyteus/data (private server app state: DB, logs, memory, media, agents, skills)
  ${volume_prefix}-root-home -> /root (Codex/Claude auth and root home settings)
  ${volume_prefix}-chromium-profile -> ${CHROMIUM_PROFILE_CONTAINER_PATH} (private Chromium browser profile state: cookies, local storage, preferences)
  ${volume_prefix}-server-packages -> ${SERVER_PACKAGES_CONTAINER_PATH} (server packages the node installed in place, and the starter's update state)${workspace_line}
Host bind mounts (host-visible user files):
  $(node_workspace_host_path "$node_name") -> ${WORKSPACE_CONTAINER_PATH} (this node's user workspace and default temp workspace)
  $(shared_workspace_host_path) -> ${SHARED_CONTAINER_PATH} (shared across launcher-managed Docker nodes)
Launcher state directory: $(state_root)
Note: adding these bind mounts to an existing container requires recreation; workspace apply keeps the named volumes above.
Note: existing /home/autobyteus/data/temp_workspace files remain in the data volume, but the default temp workspace becomes ${WORKSPACE_CONTAINER_PATH} after apply.
STORAGE
}
