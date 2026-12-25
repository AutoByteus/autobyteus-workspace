# The VPN a node runs (AutoByteus VPN, autobyteus-945): the UDP port the node's container publishes for it, and
# the `vpn` command for a computer without a window. Only Docker's side sees this computer's ports, so the launcher checks
# the port itself, before it touches the node's container.
#
# The node's local control socket answers "vpn-start <json>" with one line: installing, starting, running with a join
# code, or why not. The launcher asks again every second until the VPN runs. The join code is printed only, never written
# to a file or a log. A node older than the VPN answers UNKNOWN_REQUEST: exit 3.
VPN_DEFAULT_PORT=51820
VPN_WAIT_SECONDS=180
VPN_CLIENT_JS='const [socketPath,portArg,addressArg]=process.argv.slice(1);const port=portArg.slice(5),address=addressArg.slice(8);const s=require("net").createConnection(socketPath,()=>s.write("vpn-start "+JSON.stringify({port:port?Number(port):null,address:address||null})+"\n"));s.setTimeout(5000,()=>{console.error("the node did not answer within 5 seconds");process.exit(1)});let d="";s.setEncoding("utf8");s.on("data",(c)=>{d+=c});s.on("end",()=>{let r={};try{r=JSON.parse(d)}catch{}if(r.error==="UNKNOWN_REQUEST")process.exit(3);if(r.state==="running")console.log("running "+r.port+" "+r.expiresAt+" "+r.joinCode);else if(r.state)console.log("wait "+r.state);else if(r.error)console.log("error "+r.error+" "+String(r.message||"").replace(/\s+/g," "));else{console.error("no answer");process.exit(1)}});s.on("error",(e)=>{console.error(e.message);process.exit(1)})'

vpn_port_taken_message() {
  printf 'UDP port %s is already used on this computer. Quit the program that uses it and run this again, or choose another port with vpn --port <port>.' "$1"
}

# A running container holds its published ports itself, so Docker is asked only about a port it does not publish yet.
publishes_udp_port() {
  container_running "$1" && docker port "$1" "$2/udp" >/dev/null 2>&1
}

# Refuses, before anything is changed, when this computer cannot publish the node's VPN port: a throwaway container of
# the node's image takes the port and ends at once. Docker itself answers, the same on every system.
assert_vpn_port_free() {
  local container_name="$1" image_ref="$2" output
  [[ -n "${VPN_PORT:-}" ]] || return 0
  ! publishes_udp_port "$container_name" "$VPN_PORT" || return 0
  output="$(docker run --rm -p "${VPN_PORT}:${VPN_PORT}/udp" --entrypoint true "$image_ref" 2>&1)" && return 0
  ! is_bind_failure "$output" || fail "$(vpn_port_taken_message "$VPN_PORT")"
  fail "Docker could not check UDP port ${VPN_PORT}; nothing was changed. Docker said: ${output}"
}

# The port was taken between the check and the start: the same answer. No other node port would help.
fail_if_vpn_port_refused() {
  local output="$1"
  [[ -n "${VPN_PORT:-}" ]] && is_bind_failure "$output" || return 0
  ! grep -Eq "(0\.0\.0\.0|\[::\]):${VPN_PORT}([^0-9]|\$)" <<<"$output" || fail "$(vpn_port_taken_message "$VPN_PORT")"
}

# The name under which members and phones see the VPN's server: this computer's own, so that its owner knows it again;
# the node's when that can't be read. Without it they would see the container's ID, which changes with every new one. It
# is not part of the configuration hash: a renamed computer does not make the container anew.
vpn_server_name() {
  local name
  name="$(hostname -s 2>/dev/null)" || name=""
  [[ -n "$name" && "$name" != "localhost" ]] || name="$1"
  printf '%s\n' "$name"
}

# The node `vpn` starts the VPN of: the named one, else the only one, else a new one.
vpn_node_name() {
  local name_arg="$1" node names=()
  if [[ -n "$name_arg" ]]; then
    node="$(normalize_node_name "$name_arg")"
    node_known_for_apply "$node" || fail "No managed Docker node found for ${node}. Without --name, vpn uses your only node or makes one."
    printf '%s\n' "$node"
    return
  fi
  while IFS= read -r node; do
    [[ -z "$node" ]] || names+=("$node")
  done < <(managed_node_names)
  case "${#names[@]}" in
    0) next_node_name ;;
    1) printf '%s\n' "${names[0]}" ;;
    *) fail "More than one node is here. Choose one with vpn --name <node>:$(printf '\n  %s' "${names[@]}")" ;;
  esac
}

vpn_start_failure_message() {
  local code="$1" message="$2"
  case "$code" in
    NO_ADDRESS) printf '%s Run it again with --address <public address>.' "${message:-The public address could not be found.}" ;;
    ADDRESS_INVALID) printf '%s Check --address.' "${message:-The address cannot be used.}" ;;
    *) printf '%s' "${message:-The VPN could not start (${code}).}" ;;
  esac
}

# Asks the node until its VPN runs, and leaves the answer in VPN_ANSWER_PORT, VPN_EXPIRES_AT and VPN_JOIN_CODE. One
# attempt is bound by the client's own 5 s socket timeout, the wait by wall-clock time.
wait_for_vpn() {
  local node_name="$1" container="$2" port="$3" address="$4"
  local status answer line kind first rest elapsed start=$SECONDS last_message_at=-1
  while true; do
    status=0
    answer="$(docker exec "$container" node -e "$VPN_CLIENT_JS" "$NODE_CONTROL_SOCKET" "port=$port" "address=$address" 2>&1)" || status=$?
    [[ "$status" != "3" ]] || fail "${node_name} runs a server older than the VPN: update it (autobyteus-docker update --name ${node_name}), then try again."
    line="${answer##*$'\n'}"
    if [[ "$status" == "0" ]]; then
      read -r kind first rest <<<"$line"
      case "$kind" in
        running)
          VPN_ANSWER_PORT="$first"
          read -r VPN_EXPIRES_AT VPN_JOIN_CODE <<<"$rest"
          return 0
          ;;
        error) fail "$(vpn_start_failure_message "$first" "$rest")" ;;
      esac
    fi
    elapsed=$((SECONDS - start))
    if (( last_message_at < 0 )); then
      log "Waiting for the VPN of ${node_name} to start (up to ${VPN_WAIT_SECONDS} seconds)..." >&2
      last_message_at=$elapsed
    elif (( elapsed - last_message_at >= 10 )); then
      log "Still waiting for the VPN of ${node_name} (${elapsed} s)..." >&2
      last_message_at=$elapsed
    fi
    (( elapsed < VPN_WAIT_SECONDS )) || fail "The VPN of ${node_name} did not start within ${VPN_WAIT_SECONDS} seconds (last answer: ${line}). Check: autobyteus-docker logs --name ${node_name}"
    sleep 1
  done
}

# vpn: publishes the VPN's port on the node's container, waits until the node runs the VPN, and prints what the owner
# needs: the join code for his computer, the access code that controls this node, and the port to allow. When the node
# answers another port than the published one (the owner changed it on the page), that one is published and asked again.
start_vpn() {
  local node_name="$1" image_ref="$2" port="$3" address="$4" published
  load_state "$(state_path_for "$node_name")"
  published="${port:-${VPN_PORT:-$VPN_DEFAULT_PORT}}"
  while true; do
    REQUESTED_VPN_PORT="$published"
    start_node "$node_name" "$image_ref" 0 >&2
    load_state "$(state_path_for "$node_name")"
    wait_for_vpn "$node_name" "${CONTAINER_NAME:-$node_name}" "$port" "$address"
    [[ "$VPN_ANSWER_PORT" != "$published" ]] || break
    log "The VPN of ${node_name} uses UDP port ${VPN_ANSWER_PORT}; publishing that one." >&2
    published="$VPN_ANSWER_PORT"
  done
  printf '\nIn AutoByteus on your computer, paste this join code under "Join a VPN you already started".\n'
  printf 'Join code for %s: %s\n' "$node_name" "$VPN_JOIN_CODE"
  printf 'Valid once, until %s.\n' "$VPN_EXPIRES_AT"
  print_access_code_of_running_node "$node_name"
  printf '\nAllow UDP port %s in your provider'\''s firewall.\n' "$published"
}
