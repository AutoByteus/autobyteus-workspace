
LAUNCHER_LABEL_KEY="com.autobyteus.launcher"
LAUNCHER_LABEL_VALUE="server-docker"
NODE_LABEL_KEY="com.autobyteus.nodeName"
CONFIG_LABEL_KEY="com.autobyteus.configHash"
CONFIG_HASH_VERSION="v11"
NODE_NAME_PREFIX="autobyteus-server"
DEFAULT_NODE_NAME="${NODE_NAME_PREFIX}-0"
DEFAULT_IMAGE="autobyteus/autobyteus-server"
DEFAULT_TAG="latest"
MAX_RUN_ATTEMPTS=5
USED_PORTS=""
WORKSPACE_CONTAINER_PATH="/home/autobyteus/workspace"
SHARED_CONTAINER_PATH="/home/autobyteus/shared"
TEMP_WORKSPACE_ENV_VALUE="${WORKSPACE_CONTAINER_PATH}"
CHROMIUM_PROFILE_CONTAINER_PATH="/home/vncuser/.config/chromium"
SERVER_PACKAGES_CONTAINER_PATH="/home/autobyteus/server-packages"

usage() {
  cat <<USAGE
AutoByteus Docker node launcher

Usage:
  autobyteus-docker <command> [options]
  curl -fsSL <script-url> | bash -s -- install

Commands:
  install            Install or replace the local autobyteus-docker CLI
  new-container [--allow-local-network]
                     Create a new Docker node with automatic indexed name and ports, and print its access code
  access-code [--name <node>]
                     Print a one-time access code to add a node in the desktop app (valid 30 minutes)
  vpn [--name <node>] [--port <port>] [--address <address>]
                     Start a VPN on a computer without a window (AutoByteus WireGuard VPN): print the join code, the
                     access code and the UDP port to allow. Uses your only node, or makes one
  upgrade --all      Upgrade all managed Docker nodes using their saved image refs
  destroy --all      Remove all managed Docker nodes, keeping named volumes
  destroy --name <node>
                     Remove one managed Docker node and keep named volumes
  reset              Destroy all managed Docker nodes, then create autobyteus-server-0
  workspace paths    Show host/container paths for all nodes by default
  workspace apply    Recreate node(s) to apply shared workspace bind mounts safely
  storage            Show named volumes and host bind mounts for all nodes by default
  urls | ports       Show Backend and GraphQL URLs for all nodes by default
  status | ps        Show managed Docker nodes and the server version each runs
  update [--name <node> | --all] [--version <X.Y.Z[-beta.N]>]
                     Update the server inside running node(s), keeping the container and image
  logs               Show Docker logs for a managed node
  stop [--all]       Stop one or all managed Docker nodes
  help               Show this help

Advanced temporary use: curl -fsSL <script-url> | bash -s -- <command> [options]

Options:
  --name <name>      Select one node for single-node commands/output (default where applicable: ${DEFAULT_NODE_NAME}); destroy requires it explicitly
  --tag <tag>        Docker image tag (default: ${DEFAULT_TAG}; explicit upgrade --all retargets all nodes, explicit vpn its node)
  --image <image>    Docker image repository or full image ref (default: ${DEFAULT_IMAGE}; explicit upgrade --all retargets all nodes, explicit vpn its node)
  --port <port>      For vpn: the VPN's UDP port, 1024 to 65535 (default: the node's saved port, else 51820)
  --address <address>
                     For vpn: this computer's public address or domain name, when the node cannot find it
  --all              Required for upgrade/destroy; optional for all-node read-only output; applies to stop/workspace apply as documented
  --version <ver>    For update: the server version to update to (default: the newest on the node's track)
  --allow-local-network
                     For new-container: publish the node on every address of this computer (your local network
                     too), not only on this computer and its Tailscale address
  -h, --help         Show this help

In-place update (update):
  Without --version a node follows its saved image tag: latest or latest-zh -> the newest stable
  release, beta -> the newest release, beta or stable. A node pinned to a version tag or using another
  image needs --version. Only newer, signed server packages are accepted; a failed update leaves the
  old version running. A server that needs a newer system than the image has needs upgrade --all.

Access:
  Every request to a node needs a key. The desktop app gets one for an access code: run access-code on
  this computer and paste the code in the app (Manage Nodes > Add node > Access code). A node is published on this computer
  and, when Tailscale runs, on this computer's Tailscale address; --allow-local-network publishes it on
  every address. The VPN that vpn starts has its own UDP port, published on every address; only devices its owner
  added are answered there. The code carries the address another computer reaches the node at: the Tailscale address,
  else the local-network address with --allow-local-network, else this computer only (127.0.0.1).
  access-code first applies the current launcher configuration (a node created by an older launcher is
  recreated once, keeping its named volumes and port). It needs a node server with access codes; an older
  node is asked to update first (update --name <node>).
Release tracks:
  latest             Newest stable release (default). Plain upgrade --all keeps nodes on their saved tag.
  beta               Newest build, beta or stable. Switch once with: upgrade --all --tag beta
                     Later plain upgrade --all runs then follow each newer build.
  Back to stable:    upgrade --all --tag latest
                     Caution: only switch back once a stable release at least as new as your beta
                     is available. Otherwise an older server runs on data a newer version may have migrated.

State:
  Default install path: \$HOME/.local/bin/autobyteus-docker
  Default state directory: \$HOME/.autobyteus/docker-server
  Shared workspace: \$HOME/.autobyteus/docker-server/shared-workspace
  Overrides: AUTOBYTEUS_DOCKER_INSTALL_DIR, AUTOBYTEUS_DOCKER_STATE_DIR, AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR
  A state directory manages only its own nodes. Nodes a state directory other than the default one creates are named
  autobyteus-server-<state id>-<n>, and so are their volumes.
USAGE
}

log() { printf '[AutoByteus Docker] %s\n' "$*"; }
fail() { printf 'error: %s\n' "$*" >&2; exit 1; }

# One line when a newer launcher is published (autobyteus-344 FU-009): upgrade, update and status read
# launcher-revision.json from the launcher's source (3 s at most, no API quota). A failed read prints nothing.
launcher_revision_notice() {
  local base text revision own="${AUTOBYTEUS_DOCKER_LAUNCHER_REVISION:-0}"
  command -v curl >/dev/null 2>&1 || return 0
  base="${AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE:-${AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE_DEFAULT:-}}"
  [[ -n "$base" ]] || return 0
  base="${base%/}"
  text="$(curl -fsS --max-time 3 "${base}/launcher-revision.json" 2>/dev/null)" || return 0
  revision="$(printf '%s\n' "$text" | sed -n 's/.*"revision"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p' | head -n 1)"
  [[ -n "$revision" && "$revision" -gt "$own" ]] || return 0
  log "A newer AutoByteus Docker launcher is available (revision ${revision}; this one is ${own}). Reinstall it: curl -fsSL ${base}/autobyteus-docker.sh | bash -s -- install"
}
now_utc() { date -u '+%Y-%m-%dT%H:%M:%SZ'; }

state_root() { printf '%s\n' "${AUTOBYTEUS_DOCKER_STATE_DIR:-${HOME}/.autobyteus/docker-server}"; }
state_dir() { printf '%s/nodes\n' "$(state_root)"; }
ensure_state_dir() { mkdir -p "$(state_dir)"; }

shared_workspace_root() {
  printf '%s\n' "${AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR:-$(state_root)/shared-workspace}"
}

node_workspace_host_path() {
  printf '%s/nodes/%s\n' "$(shared_workspace_root)" "$(normalize_node_name "$1")"
}

shared_workspace_host_path() {
  printf '%s/shared\n' "$(shared_workspace_root)"
}

ensure_shared_workspace_dirs() {
  local node_name="$1"
  mkdir -p "$(node_workspace_host_path "$node_name")" "$(shared_workspace_host_path)"
}

normalize_node_name() {
  local raw="${1:-${DEFAULT_NODE_NAME}}" normalized
  normalized="$(printf '%s' "$raw" | tr '[:upper:]' '[:lower:]' | tr -cs 'a-z0-9' '-')"
  normalized="${normalized#-}"
  normalized="${normalized%-}"
  [[ -n "$normalized" ]] || normalized="${DEFAULT_NODE_NAME}"
  printf '%s\n' "$normalized"
}

state_path_for() { printf '%s/%s.env\n' "$(state_dir)" "$(normalize_node_name "$1")"; }

load_state() {
  local file="$1"
  NODE_NAME="" CONTAINER_NAME="" BACKEND_PORT="" IMAGE_REF="" CREATED_AT="" CONFIG_HASH="" ALLOW_LOCAL_NETWORK="" VOLUME_PREFIX="" VPN_PORT=""
  unset PROFILE
  if [[ -f "$file" ]]; then
    # shellcheck disable=SC1090
    source "$file"
  fi
  unset PROFILE
}

write_state() {
  local file="$1" node_name="$2" container_name="$3" backend="$4" image_ref="$5" created_at="$6" config_hash="$7" volume_prefix
  volume_prefix="$(volume_prefix_for "$node_name")"
  {
    printf 'NODE_NAME=%s\nCONTAINER_NAME=%s\nBACKEND_PORT=%s\nIMAGE_REF=%s\nCREATED_AT=%s\nCONFIG_HASH=%s\nALLOW_LOCAL_NETWORK=%s\nVOLUME_PREFIX=%s\nUPDATED_AT=%s\n' \
      "$node_name" "$container_name" "$backend" "$image_ref" "$created_at" "$config_hash" "${ALLOW_LOCAL_NETWORK:-0}" "$volume_prefix" "$(now_utc)"
    [[ -z "${VPN_PORT:-}" ]] || printf 'VPN_PORT=%s\n' "$VPN_PORT"
  } > "$file"
  chmod 600 "$file" 2>/dev/null || true
}

assert_docker() {
  command -v docker >/dev/null 2>&1 || fail "Docker CLI was not found. Install Docker Desktop/Engine, then rerun this command."
  docker info >/dev/null 2>&1 || fail "Docker is not reachable. Start Docker Desktop/Engine, then rerun this command."
}

image_ref_for() {
  local image="$1" tag="$2" leaf
  leaf="${image##*/}"
  if [[ "$image" == *@* || "$leaf" == *:* ]]; then
    printf '%s\n' "$image"
  else
    printf '%s:%s\n' "$image" "$tag"
  fi
}

hash_text() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum | awk '{print $1}'; return; fi
  if command -v shasum >/dev/null 2>&1; then shasum -a 256 | awk '{print $1}'; return; fi
  if command -v openssl >/dev/null 2>&1; then openssl dgst -sha256 | awk '{print $NF}'; return; fi
  cksum | awk '{print "cksum-" $1 "-" $2}'
}
