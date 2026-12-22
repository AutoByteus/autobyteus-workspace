#!/bin/bash
# autobyteus-916 API/E2E: the Linux node inside the throwaway test VM.
# Runs the server package built from the commit under test, directly on the machine (not in a container).
# Usage (in the VM): vm-node.sh start|stop|restart   Extra settings: $HOME/ab916/node.env (KEY=value lines).
# The owner credential is made in the VM, kept in a 0600 file there, and never printed.
set -eu
base="$HOME/ab916"
command="${1:?start|stop|restart}"

stop_node() {
  [ -f "$base/server.pid" ] || return 0
  pid="$(cat "$base/server.pid")"
  kill -TERM "$pid" 2>/dev/null || true
  for _ in $(seq 1 60); do kill -0 "$pid" 2>/dev/null || break; sleep 0.5; done
  kill -0 "$pid" 2>/dev/null && kill -KILL "$pid" 2>/dev/null || true
  rm -f "$base/server.pid"
  echo "node stopped"
}

start_node() {
  mkdir -p "$base/data" "$base/logs"
  if [ ! -f "$base/owner" ]; then
    (umask 077; "$base/node/bin/node" -e 'process.stdout.write("own_" + require("node:crypto").randomBytes(32).toString("base64url"))' > "$base/owner")
  fi
  [ -f "$base/data/.env" ] || printf 'AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n' > "$base/data/.env"
  (
    cd "$base/server-package"
    export PATH="$base/node/bin:$PATH"
    [ -f "$base/node.env" ] && set -a && . "$base/node.env" && set +a
    export AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL="$(cat "$base/owner")"
    exec setsid nohup "$base/node/bin/node" dist/app.js --host 0.0.0.0 --port 8000 --data-dir "$base/data" >> "$base/logs/server.log" 2>&1 < /dev/null
  ) &
  echo $! > "$base/server.pid"
  for _ in $(seq 1 240); do
    curl -fsS -o /dev/null http://127.0.0.1:8000/rest/health 2>/dev/null && { echo "node ready (pid $(cat "$base/server.pid"))"; return 0; }
    sleep 0.5
  done
  echo "node did not become ready" >&2
  tail -40 "$base/logs/server.log" >&2
  return 1
}

case "$command" in
  start) start_node ;;
  stop) stop_node ;;
  restart) stop_node; start_node ;;
  *) echo "unknown command" >&2; exit 2 ;;
esac
