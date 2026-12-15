#!/bin/sh
# Runs "$@" in the current (private) mount namespace after replacing /usr/bin with a view that has every entry except the
# agent runtimes (codex, claude, agy, grok, dsh). /bin is a symlink to usr/bin on this machine, so it shows the same view.
# The originals are bind-mounted at /mnt/orig-usr-bin; the view's entries are symlinks to them (or, for symlinks, to their
# final target). The machine's own folders are not changed: the mounts exist only in this namespace.
set -e
ip link set lo up 2>/dev/null || true
O=/mnt/orig-usr-bin; V=/mnt/view-usr-bin
mkdir -p "$O" "$V"
mount --rbind /usr/bin "$O"
mount -t tmpfs tmpfs "$V"
for f in /usr/bin/*; do
  n=${f##*/}
  case "$n" in codex|claude|agy|grok|dsh) continue;; esac
  if [ -L "$f" ]; then
    t=$(readlink -f "$f" 2>/dev/null || true)
    [ -n "$t" ] || continue
    case "$t" in /usr/bin/*) t="$O/${t#/usr/bin/}";; esac
    ln -s "$t" "$V/$n"
  else
    ln -s "$O/$n" "$V/$n"
  fi
done
mount --bind "$V" /usr/bin
exec "$@"
