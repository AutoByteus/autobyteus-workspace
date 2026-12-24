#!/usr/bin/env bash
# Throwaway probe for autobyteus-834 (removed with its branch). Serves a temp folder with a userspace NFS server on
# loopback and mounts it as the ORDINARY user (no sudo), then checks file work and what a lost server does.
set -uo pipefail
cd "$(dirname "$0")"
go mod init probe834 >/dev/null 2>&1; go get github.com/willscott/go-nfs@latest github.com/go-git/go-billy/v5@latest >/dev/null 2>&1; go mod tidy >/dev/null 2>&1
go build -o ./usernfs . || { echo "BUILD FAILED"; exit 1; }
SRC="$RUNNER_TEMP/share-src"; MNT="$HOME/autobyteus-shared-probe"; mkdir -p "$SRC" "$MNT"; echo "hello from the storage side" > "$SRC/existing.txt"
./usernfs "$SRC" 20490 > "$RUNNER_TEMP/usernfs.log" 2>&1 & SERVER=$!; sleep 2
echo "== user: $(id -un) uid=$(id -u) (not root: $([ "$(id -u)" != 0 ] && echo yes))"
echo "== mountpoint owner: $(stat -f '%Su' "$MNT" 2>/dev/null || stat -c '%U' "$MNT")"
case "$(uname)" in
  Darwin) OPTS="vers=3,tcp,port=20490,mountport=20490,noresvport,nolocks,soft,intr,timeo=10,retrans=2"
          echo "== M1 mount_nfs as the ordinary user (no sudo):"; /sbin/mount_nfs -o "$OPTS" 127.0.0.1:/ "$MNT"; echo "   exit=$?" ;;
  Linux)  OPTS="vers=3,tcp,port=20490,mountport=20490,nolock,soft,timeo=10,retrans=2"
          echo "== M1 mount as the ordinary user (no sudo):"; mount -t nfs -o "$OPTS" 127.0.0.1:/ "$MNT" 2>&1 | head -2; echo "   exit=${PIPESTATUS[0]}"
          if ! mountpoint -q "$MNT"; then echo "== M1b the same mount WITH sudo (a one-time administrator step):"; sudo apt-get install -y -qq nfs-common >/dev/null 2>&1; sudo mount -t nfs -o "$OPTS" 127.0.0.1:/ "$MNT"; echo "   exit=$?"; fi ;;
esac
mount | grep -E "autobyteus-shared-probe" || echo "   (not mounted)"
if mount | grep -q autobyteus-shared-probe; then
  echo "== F1 read existing: $(cat "$MNT/existing.txt" 2>&1)"
  echo "== F2 write: $(echo written-on-client > "$MNT/client.txt" && cat "$SRC/client.txt")"
  echo "== F3 mkdir/rename/delete: $(mkdir -p "$MNT/a/b" && mv "$MNT/client.txt" "$MNT/a/b/moved.txt" && ls "$SRC/a/b" && rm "$MNT/a/b/moved.txt" && echo ok)"
  echo "== F4 git init + commit in the share:"; (cd "$MNT" && git init -q repo && cd repo && git config user.email p@p && git config user.name p && echo x > f && git add f && git commit -qm c && git log --oneline | head -1 && echo y >> f && git commit -qam c2 && git status --short | wc -l | xargs echo "dirty files:" && git fsck 2>&1 | tail -1) 2>&1 | sed 's/^/   /'
  echo "== F4b O_EXCL lock files (git index.lock style): $(perl -MFcntl -e 'sysopen(my $f, $ARGV[0], O_WRONLY|O_CREAT|O_EXCL) or die "first: $!"; sysopen(my $g, $ARGV[0], O_WRONLY|O_CREAT|O_EXCL) and die "second create succeeded (BAD)"; print "first ok, second refused ($!)"' "$MNT/x.lock" 2>&1)"
  echo "== F4c chmod +x and mtime: $(touch "$MNT/s.sh" && chmod 755 "$MNT/s.sh" && touch -t 202001010000 "$MNT/s.sh" && ls -l "$SRC/s.sh" | awk '{print $1, $6, $7, $8}')"
  echo "== F5 1000 small files: $( { time (for i in $(seq 1 1000); do echo $i > "$MNT/f$i"; done) ; } 2>&1 | grep real)"
  echo "== F6 a 50 MB file: $( { time dd if=/dev/zero of="$MNT/big" bs=1m count=50 2>/dev/null || time dd if=/dev/zero of="$MNT/big" bs=1M count=50 2>/dev/null; } 2>&1 | grep real) size_on_storage=$(du -k "$SRC/big" | cut -f1)KB"
  echo "== L1 the server is lost (killed); how long does a read take, and what does it return?"
  kill $SERVER; sleep 1
  start=$(date +%s); perl -e 'alarm 120; exec @ARGV' cat "$MNT/existing.txt" > /dev/null 2>"$RUNNER_TEMP/l1.err"; rc=$?; end=$(date +%s)
  echo "   exit=$rc after $((end-start)) s: $(head -1 "$RUNNER_TEMP/l1.err")"
  echo "== L2 unmount as the ordinary user: $(umount "$MNT" 2>&1 || umount -f "$MNT" 2>&1 || sudo umount -f "$MNT" 2>&1; mount | grep -c autobyteus-shared-probe) mounts left"
fi
echo "== server log:"; sed 's/^/   /' "$RUNNER_TEMP/usernfs.log" | head -10
