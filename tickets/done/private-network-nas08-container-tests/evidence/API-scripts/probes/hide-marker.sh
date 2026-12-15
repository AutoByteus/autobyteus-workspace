#!/bin/sh
# Run "$@" in a private mount namespace whose root has no /.dockerenv: a tmpfs root with every top-level directory bind-mounted
# (recursively; /tmp only non-recursively, because the new root lives under it) and every top-level symlink recreated;
# a top-level regular file such as /.dockerenv is deliberately not recreated. The machine's own root and file are not changed.
# Same idea as the implementer's evidence/IMP-scripts/hide-marker.sh, written again for this sandbox (the new root is under TMPDIR, owned by the unprivileged user).
set -e
R="$TMPDIR/newroot"
mkdir -p "$R"
mount -t tmpfs tmpfs "$R"
for p in /* /.[!.]* ; do
  [ -e "$p" ] || [ -L "$p" ] || continue
  name=${p#/}
  if [ -L "$p" ]; then ln -s "$(readlink "$p")" "$R/$name"; continue; fi
  if [ -d "$p" ]; then
    mkdir -p "$R/$name"
    if [ "$name" = "tmp" ]; then mount --bind "$p" "$R/$name"; else mount --rbind "$p" "$R/$name"; fi
    continue
  fi
  echo "hide-marker: leaving out $p" >&2
done
HERE=$PWD
exec chroot "$R" /bin/sh -c 'cd "$1" && shift && exec "$@"' sh "$HERE" "$@"
