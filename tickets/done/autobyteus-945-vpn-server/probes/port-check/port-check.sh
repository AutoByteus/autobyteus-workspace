#!/usr/bin/env bash
# What Docker answers when a throwaway container asks for a UDP port (launcher, design "The VPN's UDP port on the
# server"): the port free, held by a program on the computer, held by a container. Also what `docker port` and a
# node-port refusal answer. Run against a throwaway engine only:
#   port-check.sh <docker command>      (DOCKER_HOST and DOCKER_CONFIG set to the engine's)
# It creates containers named vpn945-* from python:3.12-alpine and removes them.
set -uo pipefail
docker=("$1")
image=python:3.12-alpine
port=51820
hold_udp="import socket,time; s=socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.bind(('0.0.0.0', $port)); print('held', flush=True); time.sleep(300)"

show() { # <label> <command...>: the command's exit status and what it printed
  local label="$1" out status
  shift
  out="$("$@" 2>&1)"
  status=$?
  printf '\n== %s\nexit=%s\n%s\n' "$label" "$status" "$out"
}

check() { "${docker[@]}" run --rm -p "$port:$port/udp" --entrypoint true "$image"; }
leftovers() { "${docker[@]}" ps -a --format '{{.Names}} {{.Status}}'; }
cleanup() { "${docker[@]}" rm -f -v vpn945-holder >/dev/null 2>&1 || true; }

trap cleanup EXIT
cleanup
"${docker[@]}" version --format 'engine {{.Server.Version}} {{.Server.Os}}/{{.Server.Arch}}'

show "port free: the throwaway check" check
show "containers left after it" leftovers

"${docker[@]}" run -d --name vpn945-holder --network host "$image" python3 -c "$hold_udp" >/dev/null
sleep 2
show "a program on the computer holds the port (host network)" "${docker[@]}" logs vpn945-holder
show "port held by a program: the throwaway check" check
show "containers left after it" leftovers
cleanup

"${docker[@]}" run -d --name vpn945-holder -p "$port:$port/udp" "$image" sleep 300 >/dev/null
show "port held by a container: the throwaway check" check
show "containers left after it" leftovers
show "docker port of the running container that publishes it" "${docker[@]}" port vpn945-holder "$port/udp"
show "docker port of a port it does not publish" "${docker[@]}" port vpn945-holder 51999/udp
"${docker[@]}" stop -t 1 vpn945-holder >/dev/null
show "docker port of the stopped container" "${docker[@]}" port vpn945-holder "$port/udp"
show "port held only by a stopped container: the throwaway check" check
cleanup

"${docker[@]}" run -d --name vpn945-holder -p 127.0.0.1:8001:8000 -p "$port:$port/udp" "$image" sleep 300 >/dev/null
show "a node port (TCP) refused, for comparison" "${docker[@]}" run --rm -p 127.0.0.1:8001:8000 --entrypoint true "$image"
show "a node port (TCP) and a free VPN port, refused for the node port" "${docker[@]}" run --rm -p 127.0.0.1:8001:8000 -p 51821:51821/udp --entrypoint true "$image"
show "containers left" leftovers
cleanup
