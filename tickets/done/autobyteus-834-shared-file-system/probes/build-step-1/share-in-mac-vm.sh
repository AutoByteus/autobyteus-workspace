#!/bin/bash
# Build step 1 proof harness (autobyteus-834, throwaway), inside the Mac test VM only: the Mac twin of share-in-vm.sh. The
# mount point is one level below the shared location, owned by the user, mode 555, and mounted by the user (no sudo).
set -u
P=$HOME/proof; R=/Volumes/autobyteus-files; M=$R/projects; export PATH=$HOME/n/bin:/usr/bin:/bin:/usr/sbin:/sbin
mkdir -p $P/disk
serve() { rm -f $P/s.sock; nohup $P/own-mac $P/disk $P/s.sock >> $P/share.log 2>&1 < /dev/null & echo $! > $P/share.pid; sleep 0.5; }
stop_server() { [ -f $P/share.pid ] && kill "$(cat $P/share.pid)" 2>/dev/null && rm -f $P/share.pid; }
case "$1" in
  up)
    sudo mkdir -p $M && sudo chown "$(id -un)" $R $M && chmod 555 $M
    serve
    cat > $P/door-run.mjs <<'EOF'
import net from 'node:net'
import { writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { openDoor } from './door.mjs'
const token = randomBytes(16).toString('hex'), sock = process.env.HOME + '/proof/s.sock'
const link = () => new Promise((ok, no) => { const s = net.connect(sock, () => { s.write(JSON.stringify({ uid: process.getuid(), gid: process.getgid(), token }) + '\n'); s.off('error', no); s.on('error', () => {}); ok(s) }); s.once('error', no) })
const door = await openDoor({ token, link, log: (m) => console.log(new Date().toISOString(), m) })
writeFileSync(process.env.HOME + '/proof/door.json', JSON.stringify({ port: door.port, token }), { mode: 0o600 })
EOF
    nohup node $P/door-run.mjs >> $P/door.log 2>&1 < /dev/null &
    sleep 1
    PORT=$(node -p "require('$P/door.json').port"); TOKEN=$(node -p "require('$P/door.json').token")
    /sbin/mount_nfs -o "vers=3,tcp,port=$PORT,mountport=$PORT,noresvport,locallocks,soft,intr,timeo=100,retrans=2,actimeo=3,dumbtimer" "127.0.0.1:/$TOKEN" $M
    /sbin/mount | grep -c autobyteus-files ;;
  lose) stop_server && echo "storage lost at $(date +%H:%M:%S)" ;;
  back) serve; echo "storage back at $(date +%H:%M:%S)" ;;
  down) /sbin/umount -f $M 2>/dev/null; pkill -f '[d]oor-run'; stop_server; /sbin/mount | grep -c autobyteus-files ;;
esac
