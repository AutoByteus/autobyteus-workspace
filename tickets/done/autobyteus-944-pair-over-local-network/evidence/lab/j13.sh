#!/bin/bash
# J-13 (root): the built server in a real container, then the launcher's in-container client; and the same build outside
# a container (computer c, on the private network) for contrast. Only address fields of codes are printed.
cd /home/labuser/lab
W=/home/labuser/w/repo
NODE=$(readlink -f $(which node))
COMMANDS=$W/scripts/public/docker/autobyteus-docker.d/bash/commands.sh
CLIENT=$(sed -n "s/^ACCESS_CODE_CLIENT_JS='\(.*\)'$/\1/p" $COMMANDS)
SOCK=$(sed -n 's/^ACCESS_CODE_SOCKET="\(.*\)"$/\1/p' $COMMANDS)
shown() { node -e 'const t=require("fs").readFileSync(0,"utf8"); const m=t.match(/abps_[A-Za-z0-9_-]+/); if(!m){console.log("  no code; output: "+t.trim().slice(0,220));process.exit(0)} const b=JSON.parse(Buffer.from(m[0].slice(5),"base64url")); console.log("  code: address="+b.address+" otherAddresses="+JSON.stringify(b.otherAddresses??null)+" fields="+Object.keys(b).sort().join(","))'; }
D=$(mktemp -d /tmp/j13-data.XXXXXX); printf 'AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\n' > $D/.env
docker image inspect ubuntu:24.04 >/dev/null 2>&1 || docker pull -q ubuntu:24.04
docker rm -f av944-j13 >/dev/null 2>&1
docker run -d --name av944-j13 -e HOME=/tmp -e APP_ENV=test -v $W:/repo:ro -v $NODE:/usr/local/bin/node:ro -v $D:/home/autobyteus/data -w /repo/autobyteus-server-ts \
  ubuntu:24.04 node dist/app.js --host 0.0.0.0 --port 8000 --data-dir /home/autobyteus/data >/dev/null
for i in $(seq 1 90); do docker exec av944-j13 node -e 'fetch("http://127.0.0.1:8000/rest/health").then(r=>process.exit(r.ok?0:1),()=>process.exit(1))' 2>/dev/null && break; sleep 2; done
echo "container: /.dockerenv $(docker exec av944-j13 ls /.dockerenv 2>&1); node health after ${i} tries; interfaces: $(docker exec av944-j13 node -e 'console.log(Object.entries(require("os").networkInterfaces()).map(([k,v])=>k+" "+v.filter(a=>a.family==="IPv4").map(a=>a.address).join(",")).join(" | "))')"
docker logs av944-j13 2>&1 | grep -iE "error" | head -5
echo "1. the launcher's in-container client, with the address the launcher published:"; docker exec av944-j13 node -e "$CLIENT" $SOCK 10.77.0.1:8001 | shown
echo "2. the server's own command, no --address:"; docker exec av944-j13 node dist/node-access-cli.js access-code --data-dir /home/autobyteus/data 2>&1 | shown
echo "3. the server's own command with --address:"; docker exec av944-j13 node dist/node-access-cli.js access-code --data-dir /home/autobyteus/data --address 10.77.0.1:8001 2>&1 | shown
echo "4. the same build outside a container, computer c (private network and local network accepted):"
ip netns exec c setpriv --reuid=lab --regid=lab --init-groups env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/home/lab/c bash -c "cd $W/autobyteus-server-ts && node dist/node-access-cli.js access-code --data-dir /home/lab/c/data" 2>&1 | shown
docker rm -f av944-j13 >/dev/null; rm -rf $D; echo "container removed"
