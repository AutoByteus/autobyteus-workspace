#!/bin/bash
# API/E2E 661 T-6: two nodes on the RELEASED image (local autobyteus/autobyteus-server:beta, never pulled), paired
# the old way (invite), on test-owned named volumes. Their addresses are host.docker.internal:<port> so each reaches the
# other from inside its container.
set -e
cd /tmp/661-api/t6/rel
P=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network/tickets/in-progress/autobyteus-661-private-network/probes/api-e2e/released-upgrade
cp $P/creds.mjs $P/gql.mjs .
free() { python3 -c "import socket;s=socket.socket();s.bind(('127.0.0.1',0));print(s.getsockname()[1])"; }
PA=$(free); PB=$(free); echo "$PA $PB" > ports
for n in a b; do
  case $n in a) PP=$PA;; b) PP=$PB;; esac
  docker volume create abx661-t6-rel-$n-data >/dev/null
  docker run -d --name abx661-t6-rel-$n -e AUTOBYTEUS_SERVER_HOST=http://host.docker.internal:$PP -p 127.0.0.1:$PP:8000 \
    -v abx661-t6-rel-$n-data:/home/autobyteus/data autobyteus/autobyteus-server:beta >/dev/null
done
for PP in $PA $PB; do for i in $(seq 1 150); do curl -sf -o /dev/null http://127.0.0.1:$PP/rest/health && break; sleep 2; done; done
echo "released version: $(docker exec abx661-t6-rel-a sh -c 'cat /opt/autobyteus/server-package/server-package.json' | head -3 | tail -1)"
node creds.mjs secrets.json "a,abx661-t6-rel-a,http://127.0.0.1:$PA" "b,abx661-t6-rel-b,http://127.0.0.1:$PB"
for n in a b; do node gql.mjs secrets.json $n 'mutation { setRemoteCollaborationEnabled(enabled: true) { __typename } }' >/dev/null; done
node gql.mjs secrets.json a 'mutation { createPeerInvite { inviteText } }' > invite.json
INV=$(python3 -c "import json;print(json.load(open('invite.json'))['data']['createPeerInvite']['inviteText'])"); rm -f invite.json
node gql.mjs secrets.json b 'mutation($t:String!){ acceptPeerInvite(inviteText:$t, name:"rel-a", nameOnInviter:"rel-b"){ name baseUrl paired } }' "{\"t\":\"$INV\"}"
for n in a b; do echo "$n released peers: $(node gql.mjs secrets.json $n '{ peerNodes { name baseUrl paired } }')"; done
