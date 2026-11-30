#!/bin/bash
# Two test-owned Docker nodes for the desktop check: this branch's server (abx661-t7:local) and the released one
# (abx661-old:local, older than access codes). Loopback only, anonymous volumes; removed with `desk-nodes.sh down`.
set -u
if [[ "${1:-}" == down ]]; then docker rm -f -v abx661-t7-new abx661-t7-old; exit; fi
start() { local name=$1 image=$2 port=$3
  docker run -d --name $name --cap-add SYS_ADMIN --security-opt seccomp=unconfined -p 127.0.0.1:$port:8000 \
    -e AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:$port -v /home/autobyteus/data -v /root -v /app/autobyteus-server-ts/workspace \
    -v /home/vncuser/.config/chromium $image >/dev/null && echo "$name on 127.0.0.1:$port"; }
start abx661-t7-new abx661-t7:local 18761
start abx661-t7-old abx661-old:local 18762
for p in 18761 18762; do for i in $(seq 1 120); do curl -s -o /dev/null -w '' http://127.0.0.1:$p/rest/health && break; sleep 1; done; echo "$p health $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:$p/rest/health)"; done
