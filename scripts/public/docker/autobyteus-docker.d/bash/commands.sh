image_ref_for_node_or_default() {
  local node_name="$1" fallback_image_ref="$2" file
  file="$(state_path_for "$node_name")"
  if [[ -f "$file" ]]; then
    load_state "$file"
    if [[ -n "${IMAGE_REF:-}" ]]; then
      printf '%s\n' "$IMAGE_REF"
      return
    fi
  fi
  printf '%s\n' "$fallback_image_ref"
}

node_known_for_apply() {
  local node_name="$1"
  [[ -f "$(state_path_for "$node_name")" ]] && return 0
  [[ -n "$(owned_container_for_node "$node_name")" ]] && return 0
  if container_exists "$node_name" && managed_container "$node_name" && container_owned "$node_name"; then
    return 0
  fi
  return 1
}

show_workspace_paths() {
  local filter_name="$1" show_all="$2" node any=0
  if [[ "$show_all" == "1" ]]; then
    while IFS= read -r node; do
      [[ -n "$node" ]] || continue
      [[ "$any" == "0" ]] || printf '\n'
      print_workspace_paths_for_node "$node"
      any=1
    done < <(managed_node_names)
    [[ "$any" == "1" ]] || log "No managed Docker nodes found."
    return
  fi
  print_workspace_paths_for_node "$filter_name"
}

show_storage() {
  local filter_name="$1" show_all="$2" node any=0
  if [[ "$show_all" == "1" ]]; then
    while IFS= read -r node; do
      [[ -n "$node" ]] || continue
      [[ "$any" == "0" ]] || printf '\n'
      print_storage_for_node "$node"
      any=1
    done < <(managed_node_names)
    [[ "$any" == "1" ]] || log "No managed Docker nodes found."
    return
  fi
  print_storage_for_node "$filter_name"
}

apply_workspace_to_node() {
  local node_name="$1" fallback_image_ref="$2" node_image_ref
  node_known_for_apply "$node_name" || fail "No managed Docker node found for ${node_name}. Run new-container first, or use workspace apply --all for existing managed nodes."
  node_image_ref="$(image_ref_for_node_or_default "$node_name" "$fallback_image_ref")"
  log "Applying shared workspace bind mounts to ${node_name}. Named volumes will be kept."
  start_node "$node_name" "$node_image_ref"
}

apply_workspace() {
  local filter_name="$1" show_all="$2" fallback_image_ref="$3" node any=0
  if [[ "$show_all" == "1" ]]; then
    while IFS= read -r node; do
      [[ -n "$node" ]] || continue
      apply_workspace_to_node "$node" "$fallback_image_ref"
      any=1
    done < <(managed_node_names)
    [[ "$any" == "1" ]] || log "No managed Docker nodes found."
    return
  fi
  apply_workspace_to_node "$filter_name" "$fallback_image_ref"
}

resolve_target_name() {
  local explicit_name="$1"
  if [[ -n "$explicit_name" ]]; then normalize_node_name "$explicit_name"; return; fi
  default_node_name
}

strict_destroy_node_name() {
  local raw="$1" normalized
  [[ -n "$raw" ]] || return 1
  normalized="$(printf '%s' "$raw" | tr '[:upper:]' '[:lower:]' | tr -cs 'a-z0-9' '-')"
  normalized="${normalized#-}"
  normalized="${normalized%-}"
  [[ -n "$normalized" ]] || return 1
  printf '%s\n' "$normalized"
}

show_urls_for_node() {
  local node_name="$1" file
  file="$(state_path_for "$node_name")"
  [[ -f "$file" ]] || fail "No launcher state found for ${node_name}. Run new-container first."
  load_state "$file"
  print_urls "${NODE_NAME:-$node_name}" "${CONTAINER_NAME:-$node_name}" "${IMAGE_REF:-unknown}"
}

show_urls() {
  local filter_name="$1" show_all="$2" node any=0
  if [[ "$show_all" == "1" || -z "$filter_name" ]]; then
    while IFS= read -r node; do
      [[ -n "$node" ]] || continue
      [[ "$any" == "0" ]] || printf '\n'
      show_urls_for_node "$node"
      any=1
    done < <(managed_node_names)
    [[ "$any" == "1" ]] || log "No managed Docker nodes found."
    return
  fi
  show_urls_for_node "$filter_name"
}

show_status() {
  local filter_name="$1" file any=0 status name container image
  printf '%-24s %-24s %-14s %-32s\n' "NODE" "CONTAINER" "STATUS" "BACKEND"
  shopt -s nullglob
  for file in "$(state_dir)"/*.env; do
    load_state "$file"
    name="${NODE_NAME:-$(basename "$file" .env)}"
    [[ -z "$filter_name" || "$name" == "$filter_name" ]] || continue
    container="${CONTAINER_NAME:-$name}"
    image="${IMAGE_REF:-unknown}"
    status="missing"
    if container_exists "$container"; then
      status="$(docker inspect --format '{{.State.Status}}' "$container" 2>/dev/null || printf 'unknown')"
    fi
    printf '%-24s %-24s %-14s http://localhost:%s (%s)\n' "$name" "$container" "$status" "${BACKEND_PORT:-?}" "$image"
    print_starter_line "$container" "$status"
    any=1
  done
  shopt -u nullglob
  [[ "$any" == "1" ]] || log "No managed Docker nodes found."
}

stop_nodes() {
  local filter_name="$1" stop_all="$2" file name container any=0
  shopt -s nullglob
  for file in "$(state_dir)"/*.env; do
    load_state "$file"
    name="${NODE_NAME:-$(basename "$file" .env)}"
    [[ "$stop_all" == "1" || "$name" == "$filter_name" ]] || continue
    container="${CONTAINER_NAME:-$name}"
    if container_exists "$container"; then
      docker stop "$container" >/dev/null
      log "Stop requested for ${name}. Named volumes and restart policy were kept."
      log "Stop on an already-failed/non-running node is a no-op, not a restart-policy change. To disable automatic restarts durably: docker update --restart=no ${container}. Docker always-policy keeps its own semantics."
      any=1
    fi
  done
  shopt -u nullglob
  [[ "$any" == "1" ]] || fail "No matching managed Docker node was found."
}

# The node's local control socket answers "access-code" with the parts of a fresh access code (node access model
# NA-5, autobyteus-661): the node's ID, its own private-network address when it has one, and a one-time setup code. The
# client runs inside the container (docker exec) and builds the code (`abps_` + base64url JSON, pairing-contract §6)
# with the node's own address, else the address the launcher published it on (its second argument). It prints
# "<code> <expiresAt> <address>"; the code is printed here only, never written to a file or a log. A node older than
# access codes answers UNKNOWN_REQUEST: exit 3, and the launcher asks to update it instead of waiting.
NODE_CONTROL_SOCKET="/home/autobyteus/data/node-access/local-control.sock"
ACCESS_CODE_CLIENT_JS='const s=require("net").createConnection(process.argv[1],()=>s.write("access-code\n"));s.setTimeout(5000,()=>{console.error("the node did not answer within 5 seconds");process.exit(1)});let d="";s.setEncoding("utf8");s.on("data",(c)=>{d+=c});s.on("end",()=>{let r={};try{r=JSON.parse(d)}catch{}if(r.error==="UNKNOWN_REQUEST"){console.error("the node does not know access codes");process.exit(3)}if(!r.setupCode||!r.nodeId){console.error(r.error||"no access code");process.exit(1)}const a=String(r.address||process.argv[2]).replace(/^https?:\/\//,"").replace(/\/+$/,"");console.log("abps_"+Buffer.from(JSON.stringify({nodeId:r.nodeId,address:a,setupCode:r.setupCode,expiresAt:r.expiresAt})).toString("base64url")+" "+r.expiresAt+" "+a)});s.on("error",(e)=>{console.error(e.message);process.exit(1)})'
ACCESS_CODE_WAIT_SECONDS=90

# This computer's local-network IPv4 address (the one its default route leaves from), when it can tell; nothing
# otherwise.
host_local_network_address() {
  local address="" interface
  if command -v ip >/dev/null 2>&1; then
    address="$(ip -4 route get 1.1.1.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' | head -n 1)" || address=""
  fi
  if [[ -z "$address" ]] && command -v route >/dev/null 2>&1 && command -v ipconfig >/dev/null 2>&1; then
    interface="$(route -n get default 2>/dev/null | awk '/interface:/ { print $2 }')" || interface=""
    [[ -z "$interface" ]] || address="$(ipconfig getifaddr "$interface" 2>/dev/null)" || address=""
  fi
  [[ "$address" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]] && printf '%s\n' "$address"
  return 0
}

# Where another computer reaches the node through the port the launcher published (publish_addresses): this computer's
# Tailscale address (published with or without --allow-local-network); else, with --allow-local-network, its
# local-network address; else 127.0.0.1, this computer only.
access_code_published_address() {
  local address
  address="$(host_tailscale_address)"
  [[ -n "$address" || "${ALLOW_LOCAL_NETWORK:-0}" != "1" ]] || address="$(host_local_network_address)"
  printf '%s:%s\n' "${address:-127.0.0.1}" "${BACKEND_PORT:-8000}"
}

# One attempt is bound by the client's own 5 s socket timeout; the wait itself is bound by wall-clock time, not
# attempt count (one attempt in progress may finish past the deadline). A waiting message prints as soon as the
# first attempt fails, then at least every 10 s with the elapsed time; nothing prints when the first attempt answers.
print_access_code_of_running_node() {
  local node_name="$1" file container published answer status code expires_at address start deadline elapsed last_message_at
  file="$(state_path_for "$node_name")"
  load_state "$file"
  container="${CONTAINER_NAME:-$node_name}"
  published="$(access_code_published_address)"
  start=$SECONDS
  deadline=$((start + ACCESS_CODE_WAIT_SECONDS))
  last_message_at=-1
  while true; do
    status=0
    answer="$(docker exec "$container" node -e "$ACCESS_CODE_CLIENT_JS" "$NODE_CONTROL_SOCKET" "$published" 2>&1)" || status=$?
    if [[ "$status" == "0" && -n "$answer" ]]; then
      read -r code expires_at address <<<"$answer"
      printf '\nPaste this access code in Manage Nodes > Add node > Access code:\n'
      printf 'Access code for %s: %s\n' "$node_name" "$code"
      printf 'Valid once, until %s. It connects to %s.\n' "$expires_at" "$address"
      if [[ "$address" == 127.0.0.1:* ]]; then
        printf 'Only AutoByteus on this computer can use it: the node is published on this computer only. For another computer, run Tailscale here, or create the node with --allow-local-network.\n'
      fi
      return 0
    fi
    if [[ "$status" == "3" ]]; then
      fail "${node_name} runs a server older than access codes: update it (autobyteus-docker update --name ${node_name}), then try again."
    fi
    elapsed=$((SECONDS - start))
    if [[ "$last_message_at" == "-1" ]]; then
      log "Waiting for ${node_name} to start (up to ${ACCESS_CODE_WAIT_SECONDS} seconds)..." >&2
      last_message_at=$elapsed
    elif (( elapsed - last_message_at >= 10 )); then
      log "Still waiting for ${node_name} to start (${elapsed} s)..." >&2
      last_message_at=$elapsed
    fi
    if (( SECONDS >= deadline )); then
      fail "${node_name} did not answer with an access code within ${ACCESS_CODE_WAIT_SECONDS} seconds (last attempt: ${answer}). Check: autobyteus-docker logs --name ${node_name}"
    fi
    sleep 1
  done
}

# access-code: applies the current launcher configuration first (a node created by an older launcher is recreated
# once with its named volumes and port, design M-8a), then asks the running node for a code. start_node's own
# progress (image check/pull, recreate/start) goes to standard error here, and its URL block is skipped (the access
# code message below already names the node's address); access-code's own standard output holds only the code.
print_access_code() {
  local node_name="$1" file
  file="$(state_path_for "$node_name")"
  [[ -f "$file" ]] || fail "No launcher state found for ${node_name}. Run new-container first."
  load_state "$file"
  start_node "$node_name" "${IMAGE_REF:-$(image_ref_for "$DEFAULT_IMAGE" "$DEFAULT_TAG")}" 0 >&2
  print_access_code_of_running_node "$node_name"
}

show_logs() {
  local node_name="$1"; shift
  local file container
  file="$(state_path_for "$node_name")"
  [[ -f "$file" ]] || fail "No launcher state found for ${node_name}."
  load_state "$file"
  container="${CONTAINER_NAME:-$node_name}"
  container_exists "$container" || fail "Container ${container} was not found."
  if [[ "$#" -eq 0 ]]; then
    docker logs --tail 100 "$container"
  else
    docker logs "$@" "$container"
  fi
}

main() {
  local cmd="${1:-help}" allow_local_network=0 stop_all=0 name_arg="" name_seen=0 name_option_count=0 tag="$DEFAULT_TAG" image="$DEFAULT_IMAGE" image_ref_override_explicit=0 extra=() destroy_node_name="" version="" vpn_port="" vpn_address=""
  [[ "$cmd" == "help" || "$cmd" == "--help" || "$cmd" == "-h" ]] && { usage; return; }
  shift || true
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --all) stop_all=1; shift ;;
      --name) [[ $# -gt 1 && "$2" != -* ]] || fail "--name requires a value"; name_arg="$2"; name_seen=1; name_option_count=$((name_option_count + 1)); shift 2 ;;
      --tag) [[ $# -gt 1 ]] || fail "--tag requires a value"; tag="$2"; image_ref_override_explicit=1; shift 2 ;;
      --image) [[ $# -gt 1 ]] || fail "--image requires a value"; image="$2"; image_ref_override_explicit=1; shift 2 ;;
      --version) [[ $# -gt 1 && "$2" != -* ]] || fail "--version requires a value"; version="$2"; shift 2 ;;
      --allow-local-network) allow_local_network=1; shift ;;
      --port) [[ $# -gt 1 && "$2" != -* ]] || fail "--port requires a value"; vpn_port="$2"; shift 2 ;;
      --address) [[ $# -gt 1 && "$2" != -* ]] || fail "--address requires a value"; vpn_address="$2"; shift 2 ;;
      -h|--help) usage; return ;;
      --) shift; extra+=("$@"); break ;;
      *) if [[ -z "$name_arg" && "$cmd" =~ ^(urls|ports|status|ps|stop|logs|access-code)$ ]]; then name_arg="$1"; else extra+=("$1"); fi; shift ;;
    esac
  done

  local node_name image_ref workspace_action

  case "$cmd" in
    new-container|upgrade|destroy|reset|workspace|storage|urls|ports|status|ps|stop|logs|update|access-code|vpn) ;;
    setup-code) fail "setup-code is now access-code: autobyteus-docker access-code --name <node>" ;;
    *) usage; exit 1 ;;
  esac
  [[ -z "$version" || "$cmd" == "update" ]] || fail "--version applies only to update."
  [[ "$allow_local_network" != "1" || "$cmd" == "new-container" ]] || fail "--allow-local-network applies only to new-container."
  [[ "$cmd" == "vpn" || ( -z "$vpn_port" && -z "$vpn_address" ) ]] || fail "--port and --address apply only to vpn."
  if [[ -n "$vpn_port" ]]; then
    [[ "$vpn_port" =~ ^[1-9][0-9]{3,4}$ ]] && (( vpn_port >= 1024 && vpn_port <= 65535 )) || fail "--port must be a number from 1024 to 65535."
  fi

  case "$cmd" in
    new-container|upgrade|destroy|reset|storage)
      [[ "${#extra[@]}" -eq 0 ]] || fail "Unknown ${cmd} option(s): ${extra[*]}"
      ;;
  esac

  if [[ "$cmd" == "destroy" ]]; then
    [[ "${#extra[@]}" -eq 0 ]] || fail "Unknown destroy option(s): ${extra[*]}"
    [[ "$name_option_count" -le 1 ]] || fail "destroy accepts only one --name selector."
    if [[ "$stop_all" == "1" && "$name_seen" == "1" ]]; then
      fail "destroy requires exactly one of --all or --name <node>; do not combine them."
    fi
    [[ "$stop_all" == "1" || "$name_seen" == "1" ]] || fail "destroy requires exactly one of --all or --name <node>."
    if [[ "$name_seen" == "1" ]]; then
      destroy_node_name="$(strict_destroy_node_name "$name_arg")" || fail "destroy --name requires a non-empty managed node name."
    fi
  fi

  ensure_state_dir
  init_state_identity
  assert_docker
  if [[ "$cmd" == "destroy" && "$stop_all" != "1" ]]; then
    node_name="$destroy_node_name"
  else
    node_name="$(resolve_target_name "$name_arg")"
  fi
  image_ref="$(image_ref_for "$image" "$tag")"

  case "$cmd" in
    new-container)
      [[ "${#extra[@]}" -eq 0 ]] || fail "Unknown new-container option(s): ${extra[*]}"
      [[ "$stop_all" != "1" ]] || fail "new-container creates one node and does not accept --all."
      [[ -z "$name_arg" ]] || fail "new-container always chooses the next indexed name; do not pass --name."
      REQUESTED_ALLOW_LOCAL_NETWORK="$allow_local_network"
      create_new_container "$image_ref"
      ;;
    upgrade)
      [[ "${#extra[@]}" -eq 0 ]] || fail "Unknown upgrade option(s): ${extra[*]}"
      [[ "$stop_all" == "1" ]] || fail "upgrade affects every managed node; rerun with --all."
      [[ -z "$name_arg" ]] || fail "upgrade --all does not accept --name."
      upgrade_all_nodes "$image_ref" "$image_ref_override_explicit"
      launcher_revision_notice
      ;;
    destroy)
      if [[ "$stop_all" == "1" ]]; then
        destroy_all_nodes
      else
        destroy_node "$node_name"
      fi
      ;;
    reset)
      [[ "${#extra[@]}" -eq 0 ]] || fail "Unknown reset option(s): ${extra[*]}"
      [[ "$stop_all" != "1" ]] || fail "reset already applies to all managed nodes and does not accept --all."
      [[ -z "$name_arg" ]] || fail "reset always recreates $(default_node_name); do not pass --name."
      reset_nodes "$image_ref"
      ;;
    workspace)
      workspace_action="${extra[0]:-paths}"
      if [[ "$workspace_action" != "paths" && "$workspace_action" != "apply" ]]; then
        fail "Unknown workspace subcommand: ${workspace_action}. Use 'workspace paths' or 'workspace apply'."
      fi
      [[ "${#extra[@]}" -le 1 ]] || fail "Unknown workspace option(s): ${extra[*]:1}"
      if [[ "$workspace_action" == "paths" ]]; then
        [[ "$stop_all" != "1" || -z "$name_arg" ]] || fail "workspace paths does not accept --all with --name."
        if [[ "$stop_all" == "1" || -z "$name_arg" ]]; then
          show_workspace_paths "" "1"
        else
          show_workspace_paths "$node_name" "0"
        fi
      else
        apply_workspace "$node_name" "$stop_all" "$image_ref"
      fi
      ;;
    storage)
      [[ "${#extra[@]}" -eq 0 ]] || fail "Unknown storage option(s): ${extra[*]}"
      [[ "$stop_all" != "1" || -z "$name_arg" ]] || fail "storage does not accept --all with --name."
      if [[ "$stop_all" == "1" || -z "$name_arg" ]]; then
        show_storage "" "1"
      else
        show_storage "$node_name" "0"
      fi
      ;;
    urls|ports)
      [[ "${#extra[@]}" -eq 0 ]] || fail "Unknown ${cmd} option(s): ${extra[*]}"
      [[ "$stop_all" != "1" || -z "$name_arg" ]] || fail "${cmd} does not accept --all with a node name."
      if [[ "$stop_all" == "1" || -z "$name_arg" ]]; then
        show_urls "" "1"
      else
        show_urls "$node_name" "0"
      fi
      ;;
    status|ps)
      if [[ -n "$name_arg" ]]; then show_status "$node_name"; else show_status ""; fi
      launcher_revision_notice
      ;;
    stop) stop_nodes "$node_name" "$stop_all" ;;
    update)
      [[ "${#extra[@]}" -eq 0 ]] || fail "Unknown update option(s): ${extra[*]}"
      [[ "$stop_all" != "1" || -z "$name_arg" ]] || fail "update accepts --all or --name <node>, not both."
      [[ "$image_ref_override_explicit" != "1" ]] || fail "update keeps each node's image; use --version to choose the server version."
      update_nodes "$node_name" "$stop_all" "$version"
      launcher_revision_notice
      ;;
    logs) show_logs "$node_name" "${extra[@]}" ;;
    access-code)
      [[ "${#extra[@]}" -eq 0 ]] || fail "Unknown access-code option(s): ${extra[*]}"
      [[ "$stop_all" != "1" ]] || fail "access-code is for one node; use --name <node>."
      print_access_code "$node_name"
      ;;
    vpn)
      [[ "${#extra[@]}" -eq 0 ]] || fail "Unknown vpn option(s): ${extra[*]}"
      [[ "$stop_all" != "1" ]] || fail "vpn is for one node; use --name <node>."
      node_name="$(vpn_node_name "$name_arg")"
      image_ref="$(upgrade_image_ref_for_node "$node_name" "$image_ref" "$image_ref_override_explicit")"
      start_vpn "$node_name" "$image_ref" "$vpn_port" "$vpn_address"
      ;;
    *) usage; exit 1 ;;
  esac
}
