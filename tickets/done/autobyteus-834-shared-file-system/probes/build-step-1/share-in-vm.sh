#!/bin/bash
# Build step 1 proof harness (autobyteus-834, throwaway), inside the Linux test VM only: one folder served by the prototype
# file server, reached through the prototype door and mounted with the design's Linux options at the shared location.
# The storage "goes away" when the file server is stopped (`lose`) and "comes back" when it runs again (`back`).
set -eu
P=$HOME/proof; R=/Volumes/autobyteus-files; M=$R/projects; export PATH=$HOME/n/bin:$PATH
mkdir -p $P/disk
# The file server is stopped by its pid: a pattern for `own-linux` also matches `...unknown-linux-musl/bin/codex`.
serve() { rm -f $P/s.sock; nohup ~/p/own-linux $P/disk $P/s.sock >> $P/share.log 2>&1 < /dev/null & echo $! > $P/share.pid; sleep 0.5; }
stop_server() { [ -f $P/share.pid ] && kill "$(cat $P/share.pid)" 2>/dev/null && rm -f $P/share.pid; }
case "$1" in
  up)
    sudo mkdir -p $M && sudo chown $(id -un) $R
    serve
    cat > $P/door-run.mjs <<'EOF'
import net from 'node:net'
import { writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { openDoor } from '/home/admin/p/door.mjs'
const token = randomBytes(16).toString('hex'), sock = '/home/admin/proof/s.sock'
const link = () => new Promise((ok, no) => { const s = net.connect(sock, () => { s.write(JSON.stringify({ uid: process.getuid(), gid: process.getgid(), token }) + '\n'); s.off('error', no); s.on('error', () => {}); ok(s) }); s.once('error', no) })
const door = await openDoor({ token, link, log: (m) => console.log(new Date().toISOString(), m) })
writeFileSync('/home/admin/proof/door.json', JSON.stringify({ port: door.port, token }), { mode: 0o600 })
EOF
    nohup node $P/door-run.mjs >> $P/door.log 2>&1 < /dev/null &
    sleep 1
    PORT=$(node -p "require('$P/door.json').port"); TOKEN=$(node -p "require('$P/door.json').token")
    sudo chmod 555 $M
    sudo mount -i -t nfs -o "vers=3,proto=tcp,mountproto=tcp,addr=127.0.0.1,mountaddr=127.0.0.1,port=$PORT,mountport=$PORT,nolock,soft,timeo=600,retrans=0,actimeo=3,lookupcache=positive,noresvport,nosuid,nodev" "127.0.0.1:/$TOKEN" $M
    mount | grep -c autobyteus-files ;;
  lose) stop_server && echo "storage lost at $(date +%H:%M:%S)" ;;
  back) serve; echo "storage back at $(date +%H:%M:%S)" ;;
  down) sudo umount -f $M 2>/dev/null || sudo umount -l $M || true; pkill -f '[d]oor-run' || true; stop_server || true; mount | grep -c autobyteus-files || true ;;
esac
