#!/bin/bash
# docker-check.sh: health, processes and a restart of the node the public launcher created (run with sudo).
N=$(docker ps --format '{{.Names}}' | head -1); P=$(docker port "$N" 8000 | head -1 | sed 's/.*://')
say() { echo "$(date -u +%H:%M:%SZ) $*"; }
health() { curl -s -m 8 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$P/rest/health"; }
wait_health() { for i in $(seq 1 90); do [ "$(health)" = 200 ] && { say "health 200 after ~$((i*2))s on port $P"; return; }; sleep 2; done; say "NOT healthy"; }
say "container $N image $(docker inspect -f '{{.Config.Image}}' "$N") entrypoint $(docker inspect -f '{{.Config.Entrypoint}} {{.Config.Cmd}}' "$N")"
wait_health
procs() { docker exec "$N" ps -eo pid,ppid,user,args | grep -E 'entrypoint|supervisord|starter|dist/app.js' | grep -v grep | cut -c1-170; }
procs
say "starter files in image: $(docker exec "$N" sh -c 'ls /opt/autobyteus/starter/*.mjs | xargs -n1 basename | tr "\n" " "')"
docker logs "$N" 2>&1 | grep -i -E 'starter|server .*(ready|listening|started)|port' | grep -v -i 'access code' | head -12 | cut -c1-200
say "docker restart"; docker restart "$N" >/dev/null; wait_health; procs
say "server-supervisor errors in container log: $(docker logs "$N" 2>&1 | grep -c -E 'server-port-busy|EADDRINUSE|exited unexpectedly')"
say "restarts counted by docker: $(docker inspect -f '{{.RestartCount}} running={{.State.Running}}' "$N")"
