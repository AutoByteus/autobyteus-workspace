#!/bin/bash
for c in autobyteus-server-0 autobyteus-server-1 autobyteus-server-2; do
  echo "== $c: $(docker inspect --format '{{.Config.Image}} {{.State.Status}} started {{.State.StartedAt}}' $c)"
  echo "   ports: $(docker port $c | tr '\n' ' ')"
  ws=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/home/autobyteus/workspace"}}{{.Source}}{{end}}{{end}}' $c)
  echo "   workspace: $ws"
  p=$(docker port $c 8000/tcp | grep 127.0.0.1 | cut -d: -f2)
  for i in $(seq 1 45); do curl -sf "http://127.0.0.1:$p/rest/health" >/dev/null && break; sleep 2; done
  echo "   health on $p: $(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$p/rest/health")"
done
docker images --format '{{.ID}} {{.Repository}}:{{.Tag}}' | grep -i autobyteus-server
docker ps -a --format '{{.Names}} {{.Image}}' | grep -i api623 || echo "no api623 containers"
