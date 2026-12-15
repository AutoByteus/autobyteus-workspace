#!/bin/sh
# Run "$@" in a private mount namespace whose root has a test-owned /System: a tmpfs root with every top-level directory
# bind-mounted (recursively), every top-level symlink recreated, and an extra empty /System (with Library inside) that lives
# on the tmpfs only. The machine's own root is not changed (this machine has no /System of its own).
set -e
ip link set lo up 2>/dev/null || true
R=/mnt/newroot
mkdir -p $R
mount -t tmpfs tmpfs $R
for p in /* /.[!.]* ; do
  [ -e "$p" ] || [ -L "$p" ] || continue
  name=${p#/}
  [ "$p" = "$R" ] && continue
  [ "$name" = "mnt" ] && { mkdir -p $R/mnt; continue; }
  if [ -L "$p" ]; then ln -s "$(readlink "$p")" "$R/$name"; continue; fi
  if [ -d "$p" ]; then mkdir -p "$R/$name"; mount --rbind "$p" "$R/$name"; continue; fi
  echo "with-system: leaving out $p" >&2
done
mkdir -p $R/System/Library
HERE=$PWD
exec chroot "$R" /bin/sh -c 'cd "$1" && shift && exec "$@"' sh "$HERE" "$@"
