#!/bin/sh
# Run "$@" in a private mount namespace whose root has no /.dockerenv: a tmpfs root with every top-level directory
# bind-mounted (recursively) and every top-level symlink recreated; the machine's own root is not changed.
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
  # a regular top-level file (such as /.dockerenv) is deliberately not recreated
  echo "hide-marker: leaving out $p" >&2
done
HERE=$PWD
exec chroot "$R" /bin/sh -c 'cd "$1" && shift && exec "$@"' sh "$HERE" "$@"
