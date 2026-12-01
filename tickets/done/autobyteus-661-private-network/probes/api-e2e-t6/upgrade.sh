#!/bin/bash
# The same volumes and ports, now running this branch's server package (46c1160a6d), mounted read-only.
set -e
cd /tmp/661-api/t6/rel
read PA PB < ports
docker rm -f abx661-t6-rel-a abx661-t6-rel-b >/dev/null
for n in a b; do
  case $n in a) PP=$PA;; b) PP=$PB;; esac
  docker run -d --name abx661-t6-new-$n -e AUTOBYTEUS_SERVER_HOST=http://host.docker.internal:$PP -p 127.0.0.1:$PP:8000 \
    -v abx661-t6-rel-$n-data:/home/autobyteus/data -v /tmp/661-api/t6/pkg:/opt/autobyteus/server-package:ro autobyteus/autobyteus-server:beta >/dev/null
done
for PP in $PA $PB; do for i in $(seq 1 150); do curl -sf -o /dev/null http://127.0.0.1:$PP/rest/health && break; sleep 2; done; echo "$PP health $(curl -s -o /dev/null -w %{http_code} http://127.0.0.1:$PP/rest/health)"; done
for n in a b; do echo "$n migration: $(docker logs abx661-t6-new-$n 2>&1 | grep -iE 'peers_to_node_keys|peers-to-node-keys' | head -2 | tr '\n' ' ')"; echo "$n peers now: $(node gql.mjs secrets.json $n '{ peerNodes { name address relation paired } }')"; done
