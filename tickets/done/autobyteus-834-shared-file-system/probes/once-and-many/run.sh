#!/usr/bin/env bash
# Throwaway probe for autobyteus-834. O: one administrator step, then every mount is the user's own (Linux, macOS), and one
# mount shows several shares. M: three clients (own mount, own door) work in one shared folder at the same time.
set -uo pipefail
cd "$(dirname "$0")"
go mod init probe834 >/dev/null 2>&1; go get github.com/willscott/go-nfs@latest github.com/go-git/go-billy/v5@latest >/dev/null 2>&1; go mod tidy >/dev/null 2>&1
go build -o ./usernfs . || { echo "BUILD FAILED"; exit 1; }
SRC="$RUNNER_TEMP/share-src"; mkdir -p "$SRC/projects" "$SRC/photos"; echo hello > "$SRC/projects/existing.txt"; echo pic > "$SRC/photos/p.txt"
ROOT=/Volumes/autobyteus-files
./usernfs "$SRC" 20490 > "$RUNNER_TEMP/nfs.log" 2>&1 & sleep 1
for p in 20491 20492 20493; do node relay.mjs $p 20490 0 > /dev/null 2>&1 & done; sleep 1
OS=$(uname)
echo "== O one administrator step ($OS)"
if [ $OS = Linux ]; then
  sudo apt-get install -y -qq nfs-common >/dev/null 2>&1; ls -l /sbin/mount.nfs /bin/mount
  O=noauto,user,exec,vers=3,tcp,nolock,soft,timeo=10,retrans=2
  sudo sh -c "mkdir -p $ROOT && chown $(id -u):$(id -g) $ROOT && echo '127.0.0.1:/ $ROOT nfs $O,port=20491,mountport=20491 0 0' >> /etc/fstab"
  um() { mount "$1"; }
else
  sudo sh -c "mkdir -p $ROOT && chown $(id -u):$(id -g) $ROOT"
  um() { /sbin/mount_nfs -o vers=3,tcp,port=${2:-20491},mountport=${2:-20491},noresvport,nolocks,soft,intr,timeo=10,retrans=2 127.0.0.1:/ "$1"; }
fi
sudo -k 2>/dev/null
for i in 1 2 3; do
  um $ROOT; echo "   round $i, as $(id -un), no sudo: mount rc=$? shares: $(ls $ROOT | tr '\n' ' ') read: $(cat $ROOT/projects/existing.txt 2>&1)"
  [ $i -lt 3 ] && { umount $ROOT; echo "   unmount as the user rc=$? left: '$(ls $ROOT)'"; }
done
mount | grep autobyteus-files
echo "   run a script from it: $(printf '#!/bin/sh\necho ran\n' > $ROOT/projects/x.sh; chmod +x $ROOT/projects/x.sh; $ROOT/projects/x.sh 2>&1)"
sleep 300 < $ROOT/projects/existing.txt & HOLD=$!
umount $ROOT; echo "   unmount while a file is open rc=$?"; umount -f $ROOT; echo "   forced, as the user rc=$?"; kill $HOLD
mount | grep -q autobyteus-files || { um $ROOT; echo "   mounted again rc=$?"; }
[ $OS = Darwin ] && { echo "   a link in the same place (the storage computer's own share): $(ln -s "$SRC/photos" "$HOME/linkprobe" && ls "$HOME/linkprobe" | tr '\n' ' ')"; }

echo "== M three clients at once"
C2=$HOME/c2; C3=$HOME/c3; mkdir -p $C2 $C3
if [ $OS = Linux ]; then
  for n in 2 3; do sudo mount -t nfs -o vers=3,tcp,nolock,soft,timeo=10,retrans=2,nosharecache,port=2049$((n+0)),mountport=2049$((n+0)) 127.0.0.1:/ $HOME/c$n; done
else um $C2 20492; um $C3 20493; fi
mount | grep -c '127.0.0.1:/' | sed 's/^/   mounts: /'
now() { perl -MTime::HiRes=time -e 'print time'; }
client() { local m=$1 n=$2; mkdir -p $m/projects/agent$n; cd $m/projects/agent$n || exit 1
  for i in $(seq 1 300); do echo "agent$n file $i" > f$i || echo "write-failed $i"; done
  git init -q repo && cd repo && git config user.email p@p && git config user.name p && for k in 1 2 3; do cp ../f* . ; echo $k > v; git add -A && git commit -qm c$k; done; echo "agent$n commits=$(git log --oneline | wc -l | tr -d ' ') dirty=$(git status --porcelain | wc -l | tr -d ' ') fsck=$(git fsck 2>&1 | grep -c -i error)"
  dd if=/dev/urandom of=../big bs=1048576 count=60 2>/dev/null; cksum < ../big; }
s=$(now); ( client $ROOT 1 ) > o1 2>&1 & a=$!; ( client $C2 2 ) > o2 2>&1 & b=$!; ( client $C3 3 ) > o3 2>&1 & c=$!; wait $a $b $c
echo "   all three done in $(perl -e "printf '%.1f', $(now)-$s") s"
for n in 1 2 3; do echo "   $(head -c 300 o$n | tr '\n' ' ') | on the storage: files=$(ls $SRC/projects/agent$n | grep -c '^f') cksum=$(cksum < $SRC/projects/agent$n/big)"; done
echo "   wrong contents on the storage: $(for n in 1 2 3; do for i in $(seq 1 300); do [ "$(cat $SRC/projects/agent$n/f$i)" = "agent$n file $i" ] || echo x; done; done | wc -l | tr -d ' ')"
seen() { local t0=$(now); until eval "$1"; do sleep 0.1; [ $(perl -e "print int($(now)-$t0)") -ge 70 ] && { echo '>70'; return; }; done; perl -e "printf '%.1f', $(now)-$t0"; }
ls $C2/projects >/dev/null; echo new > $ROOT/projects/new.txt; echo "   a new file of client 1 is seen by client 2 after $(seen "ls $C2/projects | grep -q new.txt") s"
cat $C2/projects/new.txt >/dev/null; echo changed-text > $ROOT/projects/new.txt; echo "   a change by client 1 is read by client 2 after $(seen "grep -q changed-text $C2/projects/new.txt") s"
echo storage > $SRC/projects/new.txt; echo "   a change on the storage computer itself is read by client 3 after $(seen "grep -q storage $C3/projects/new.txt") s"
echo A-long-first-version > $ROOT/projects/same.txt; echo B > $C2/projects/same.txt; echo "   both write the same file: '$(cat $SRC/projects/same.txt)'"
ln $C2/projects/existing.txt $C2/projects/hard 2>&1 | head -1; ln -s existing.txt $C2/projects/soft && echo "   symlink: $(cat $C2/projects/soft)"
echo "== server errors:"; grep -i -E 'error|stale|panic' "$RUNNER_TEMP/nfs.log" | cut -c1-160 | sed 's/^[0-9/: ]*//' | sort | uniq -c | sort -rn | head -8
umount $ROOT 2>/dev/null; sudo umount $C2 $C3 2>/dev/null; true
