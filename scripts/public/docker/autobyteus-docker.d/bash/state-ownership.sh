# Which Docker containers and volumes this launcher state directory owns (autobyteus-623 REQ-014). Container and volume
# names are global on a Docker daemon, and launcher containers of every state directory carry the same launcher label,
# so the label alone does not tell whose a container is. Every daemon lookup of the launcher goes through
# container_owned; start, destroy and the all-node commands act only on what it owns.

STATE_LABEL_KEY="com.autobyteus.launcher.state"
LAUNCHER_VOLUME_SUFFIXES=(workspace data root-home chromium-profile server-packages)
STATE_IDENTITY=""

# The account's home from the OS account record, not HOME (REQ-008), so that a scratch HOME is not the default state.
# The user name is quoted and never evaluated; HOME only when the record gives nothing (no record, or no tool).
account_home() {
  local user home=""
  user="$(id -un 2>/dev/null)" || user=""
  if [[ -n "$user" ]]; then
    if [[ "$(uname -s 2>/dev/null)" == "Darwin" ]]; then
      home="$(dscl . -read "/Users/${user}" NFSHomeDirectory 2>/dev/null | sed -n 's/^NFSHomeDirectory: //p' | head -n 1)" || home=""
    else
      home="$(getent passwd "$user" 2>/dev/null | cut -d: -f6 | head -n 1)" || home=""
    fi
  fi
  printf '%s\n' "${home:-$HOME}"
}

# A directory's physical path; for a path that does not exist yet, its deepest existing parent's, plus the rest.
canonical_dir() {
  local dir="$1" rest=""
  while [[ "$dir" == */ && "$dir" != "/" ]]; do dir="${dir%/}"; done
  while [[ ! -d "$dir" ]]; do
    rest="/${dir##*/}${rest}"
    dir="$(dirname -- "$dir")"
  done
  printf '%s%s\n' "$(cd -- "$dir" && pwd -P)" "$rest"
}

sha256_text() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum | awk '{print $1}'; return; fi
  if command -v shasum >/dev/null 2>&1; then shasum -a 256 | awk '{print $1}'; return; fi
  if command -v openssl >/dev/null 2>&1; then openssl dgst -sha256 | awk '{print $NF}'; return; fi
  return 1
}

# `default` when the state root is the account's default root (the same directory, however it is spelled); otherwise
# `s` and the first 10 hex characters of the SHA-256 of the canonical state root.
compute_state_identity() {
  local hash
  if [[ "$(state_root)" -ef "$(account_home)/.autobyteus/docker-server" ]]; then printf 'default\n'; return; fi
  hash="$(printf '%s' "$(canonical_dir "$(state_root)")" | sha256_text)" || return 1
  [[ "$hash" =~ ^[0-9a-f]{64}$ ]] || return 1
  printf 's%s\n' "${hash:0:10}"
}

init_state_identity() {
  STATE_IDENTITY="$(compute_state_identity)" || fail "Could not identify the launcher state directory $(state_root): sha256sum, shasum or openssl is required."
}

state_identity() {
  [[ -n "$STATE_IDENTITY" ]] || init_state_identity
  printf '%s\n' "$STATE_IDENTITY"
}

# New nodes of the default state are named as before (autobyteus-server-<n>); another state's carry its identity
# (autobyteus-server-<identity>-<n>), so their containers and volumes never meet another state's names.
node_name_prefix() {
  if [[ "$(state_identity)" == "default" ]]; then printf '%s\n' "$NODE_NAME_PREFIX"; else printf '%s-%s\n' "$NODE_NAME_PREFIX" "$(state_identity)"; fi
}

# The node single-node commands and reset use by default: autobyteus-server-0, or another state's first node, unless that
# state already has an autobyteus-server-0 from before the identity names.
default_node_name() {
  if [[ "$(state_identity)" == "default" || -f "$(state_path_for "$DEFAULT_NODE_NAME")" ]]; then
    printf '%s\n' "$DEFAULT_NODE_NAME"
  else
    printf '%s-0\n' "$(node_name_prefix)"
  fi
}

# The volume prefix a node's file records; nodes from before the record derive it from their name, as before.
volume_prefix_for() {
  local recorded
  recorded="$(recorded_volume_prefix "$1")"
  printf '%s\n' "${recorded:-$(normalize_node_name "$1")}"
}

recorded_volume_prefix() (
  file="$(state_path_for "$1")"
  [[ -f "$file" ]] || exit 0
  load_state "$file"
  printf '%s' "${VOLUME_PREFIX:-}"
)

# The containers this state's node files name: CONTAINER_NAME, else NODE_NAME, else the file's name.
state_container_names() (
  shopt -s nullglob
  for file in "$(state_dir)"/*.env; do
    load_state "$file"
    printf '%s\n' "${CONTAINER_NAME:-${NODE_NAME:-$(basename "$file" .env)}}"
  done
)

container_label() {
  local value
  value="$(docker inspect --format "{{ index .Config.Labels \"$2\" }}" "$1" 2>/dev/null)" || return 1
  [[ "$value" == "<no value>" ]] && value=""
  printf '%s\n' "$value"
}

# A container is this state's when one of its node files names it, when its state label is this state's identity, or,
# for the default state only, when it is a launcher container without a state label (every node from before the
# label). A second state's unlabelled node is then claimed by both until its first recreate gives it its own label.
container_owned() {
  local container="$1" state_label launcher_label
  [[ -n "$container" ]] || return 1
  state_container_names | grep -Fx -- "$container" >/dev/null && return 0
  state_label="$(container_label "$container" "$STATE_LABEL_KEY")" || return 1
  if [[ -n "$state_label" ]]; then [[ "$state_label" == "$(state_identity)" ]]; return; fi
  [[ "$(state_identity)" == "default" ]] || return 1
  launcher_label="$(container_label "$container" "$LAUNCHER_LABEL_KEY")" || return 1
  [[ "$launcher_label" == "$LAUNCHER_LABEL_VALUE" ]]
}

# This state's launcher containers on the daemon, by the ownership rule.
owned_launcher_containers() {
  local container
  docker ps -a --filter "label=${LAUNCHER_LABEL_KEY}=${LAUNCHER_LABEL_VALUE}" --format '{{.Names}}' 2>/dev/null | while IFS= read -r container; do
    if [[ -n "$container" ]] && container_owned "$container"; then printf '%s\n' "$container"; fi
  done
}

owned_container_for_node() {
  local container
  while IFS= read -r container; do
    if [[ -n "$container" ]] && container_owned "$container"; then printf '%s\n' "$container"; return 0; fi
  done < <(docker ps -a --filter "label=${LAUNCHER_LABEL_KEY}=${LAUNCHER_LABEL_VALUE}" --filter "label=${NODE_LABEL_KEY}=$1" --format '{{.Names}}' 2>/dev/null)
  return 0
}

assert_container_owned() {
  local container="$1"
  container_exists "$container" || return 0
  container_owned "$container" && return 0
  fail "Container ${container} belongs to another launcher state directory than $(state_root); no changes were made."
}

# A node mounts existing volumes only when they are its own: its node file names their prefix, this state owns the node's
# container that uses them (the one being recreated), or the prefix is one of this state's node names
# (autobyteus-server-<n> for the default state, autobyteus-server-<identity>-<n> for another).
assert_volumes_owned() {
  local node_name="$1" container_name="$2" prefix name_prefix index suffix
  [[ -f "$(state_path_for "$node_name")" ]] && return 0
  container_exists "$container_name" && container_owned "$container_name" && return 0
  prefix="$(volume_prefix_for "$node_name")"
  name_prefix="$(node_name_prefix)"
  index="${prefix#"${name_prefix}-"}"
  [[ "$index" != "$prefix" && "$index" =~ ^[0-9]+$ ]] && return 0
  for suffix in "${LAUNCHER_VOLUME_SUFFIXES[@]}"; do
    if docker volume inspect "${prefix}-${suffix}" >/dev/null 2>&1; then
      fail "Volume ${prefix}-${suffix} exists and is not this launcher state's ($(state_root)); no changes were made."
    fi
  done
}
