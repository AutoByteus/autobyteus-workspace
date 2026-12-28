#!/bin/bash
# autobyteus-834 CR-002: which git objects made on a mounted share does the server put on the disk? Traces the share
# program's flushes during a commit. Run inside a Linux test VM only (it mounts); needs strace.
# usage: git-flush.sh <folder holding autobyteus-file-server and carrier-stand-in.mjs (probes/build-step-2)>
set -u
export PATH=$HOME/n/bin:$PATH
BIN=$(cd "$1" && pwd)
command -v strace > /dev/null || sudo apt-get install -y -qq strace > /dev/null
W=$(mktemp -d "$HOME/flush.XXXXXX"); mkdir -p "$W/disk" "$W/sock" "$W/mnt"; chmod 700 "$W/sock"; cd "$W" || exit 1
TOKEN=$(node -e 'process.stdout.write(require("crypto").randomBytes(16).toString("hex"))')
VOL=$("$BIN/autobyteus-file-server" check "$W/disk" | node -pe 'JSON.parse(require("fs").readFileSync(0)).volume')
mkfifo share.in door.in
# strace starts the program itself, so it needs no right to attach.
strace -f -y -o trace.log -e trace=fsync,fdatasync "$BIN/autobyteus-file-server" share --socket "$W/sock/s.sock" < share.in > share.log 2>&1 &
SHARE=$!; exec 8> share.in
echo "{\"name\":\"p\",\"folder\":\"$W/disk\",\"volume\":\"$VOL\",\"secret\":\"$TOKEN\"}" >&8
"$BIN/autobyteus-file-server" door --socket "$W/sock/d.sock" < door.in > door.log 2>&1 &
DOOR=$!; exec 9> door.in; echo "{\"token\":\"$TOKEN\"}" >&9
sleep 2
PORT=$(node -pe 'JSON.parse(require("fs").readFileSync("door.log","utf8").split("\n")[0]).port')
node "$BIN/carrier-stand-in.mjs" "$W/sock/d.sock" "$W/sock/s.sock" "$(id -u)" "$(id -g)" "$TOKEN" > carrier.log 2>&1 &
CARRIER=$!
sleep 1
sudo mount -i -t nfs -o "vers=3,proto=tcp,mountproto=tcp,addr=127.0.0.1,mountaddr=127.0.0.1,port=$PORT,mountport=$PORT,nolock,soft,timeo=600,retrans=0,actimeo=3,lookupcache=positive,noresvport,nosuid,nodev" "127.0.0.1:/$TOKEN" mnt || exit 1
uname -r
(
  cd mnt && git init -q repo && cd repo || exit 1
  git config user.email probe@probe && git config user.name probe
  for i in $(seq 1 200); do echo "file $i" > "f$i"; done
  git add . && git commit -qm first && git fsck 2>&1 | head -3
)
sleep 2
objects=$(find disk/repo/.git/objects -type f ! -name 'tmp_*' | wc -l)
flushed=$(grep -E 'f(data)?sync\([0-9]+<[^>]*/\.git/objects/' trace.log | wc -l)
echo "loose objects made: $objects"
echo "flushes of files under .git/objects: $flushed"
cd "$HOME" || exit 1
sudo umount -f -l "$W/mnt"; exec 8>&- 9>&-; kill $SHARE $DOOR $CARRIER 2>/dev/null; wait 2>/dev/null
rm -rf "$W"
[ "$flushed" -ge "$objects" ]
