#!/usr/bin/env bash
# Throwaway probe for autobyteus-834 (P4, P5b): NFS through a relay that stands in for the node-to-node connection.
# A: no delay; B: 50 ms each way (~100 ms round trip); C: the relay drops for 10 s and comes back (the connection is lost);
# D: the file server itself restarts (does the mount survive, or are file handles stale?).
set -uo pipefail
cd "$(dirname "$0")"
go mod init probe834 >/dev/null 2>&1; go get github.com/willscott/go-nfs@latest github.com/go-git/go-billy/v5@latest >/dev/null 2>&1; go mod tidy >/dev/null 2>&1
go build -o ./usernfs . || { echo "BUILD FAILED"; exit 1; }
SRC="$RUNNER_TEMP/share-src"; MNT="$HOME/autobyteus-shared-probe"; mkdir -p "$SRC" "$MNT"; echo hello > "$SRC/existing.txt"
start_server() { ./usernfs "$SRC" 20490 "$RUNNER_TEMP/handles.jsonl" >> "$RUNNER_TEMP/usernfs.log" 2>&1 & SERVER=$!; sleep 1; }
start_relay() { node relay.mjs 20491 20490 "$1" >> "$RUNNER_TEMP/relay.log" 2>&1 & RELAY=$!; sleep 1; }
t() { local s; s=$(perl -MTime::HiRes=time -e 'print time'); "$@" >/dev/null 2>&1; local rc=$?; perl -MTime::HiRes=time -e "printf '%.2fs rc=%d', time-$s, $rc"; }
do_mount() {
  case "$(uname)" in
    Darwin) /sbin/mount_nfs -o vers=3,tcp,port=20491,mountport=20491,noresvport,nolocks,soft,intr,timeo=10,retrans=2${MOUNT_EXTRA:-} 127.0.0.1:/ "$MNT" ;;
    Linux)  sudo mount -t nfs -o vers=3,tcp,port=20491,mountport=20491,nolock,soft,timeo=10,retrans=2${MOUNT_EXTRA:-} 127.0.0.1:/ "$MNT" ;;
  esac
}
do_umount() { umount "$MNT" 2>/dev/null || sudo umount -f "$MNT" 2>/dev/null || umount -f "$MNT" 2>/dev/null; }
work() {  # small-file work an agent does: 100 files, a git init + commit + status
  echo "   100 small files: $(t bash -c "for i in \$(seq 1 100); do echo \$i > '$MNT/$1-f\$i'; done")"
  echo "   git init+commit: $(t bash -c "cd '$MNT' && git init -q $1-repo && cd $1-repo && git config user.email p@p && git config user.name p && echo x > f && git add f && git commit -qm c")"
  echo "   git errors: $(cd "$MNT/$1-repo" 2>&1 && git log --oneline 2>&1 | head -2 | tr '\n' ' ')"
  echo "   git status:      $(t bash -c "cd '$MNT/$1-repo' && git status --short")"
  echo "   read 5 MB:       $(t bash -c "dd if=/dev/zero of='$SRC/$1-big' bs=1048576 count=5 2>/dev/null; cat '$MNT/$1-big' > /dev/null")"
}
[ "$(uname)" = Linux ] && sudo apt-get install -y -qq nfs-common >/dev/null 2>&1
start_server
echo "== A through the relay, no delay"; start_relay 0; do_mount && echo "   mounted"; work A; do_umount; kill $RELAY
echo "== B through the relay, 50 ms each way (~100 ms round trip)"; start_relay 50; do_mount && echo "   mounted"; work B
echo "== C the connection drops for 10 s (relay killed), then comes back"
kill $RELAY; sleep 1
echo "   read while down: $(t cat "$MNT/existing.txt")"
sleep 8; start_relay 50
echo "   read after it is back (same mount, no remount): $(t cat "$MNT/existing.txt")"
echo "   write after it is back: $(t bash -c "echo after > '$MNT/after-reconnect.txt'") content_on_storage=$(cat "$SRC/after-reconnect.txt" 2>&1)"
echo "   read 30 s later, same mount: $(sleep 30; t cat "$MNT/existing.txt")"
echo "   the extension's reattach (force unmount + mount again, as the user): $(t bash -c "umount -f '$MNT' 2>/dev/null || sudo umount -f '$MNT'; $(declare -f do_mount | sed -n '2,$p' | head -0) true") ; $(do_mount >/dev/null 2>&1; echo mounted=$?) read: $(t cat "$MNT/existing.txt")"
echo "== D the file server restarts (the storage node restarts), the mount stays"
kill $SERVER; sleep 2; start_server
echo "   read after server restart: $(t cat "$MNT/existing.txt") err=$(cat "$MNT/existing.txt" 2>&1 >/dev/null | head -1)"
echo "   ls after server restart: $(ls "$MNT" 2>&1 | head -2 | tr '\n' ' ')"
echo "   git status in the old repo: $(cd "$MNT/B-repo" 2>&1 && git status --short 2>&1 | head -2 | tr '\n' ' ')"
do_umount; kill $RELAY $SERVER 2>/dev/null
echo "== server log (errors):"; grep -i -E 'error|stale' "$RUNNER_TEMP/usernfs.log" | sort | uniq -c | head -8
