#!/bin/bash
# API-09 (setup half): inside a PRIVATE mount namespace (the caller ran `unshare --mount`), /usr/bin is replaced by a view that has every entry of the machine's /usr/bin
# except codex, claude, agy, grok, dsh. /bin is a symlink to usr/bin on this machine, so it shows the same view. The originals are bind-mounted under TMPDIR; the view's entries are symlinks to them.
# The machine's own folders are not changed: the mounts exist only in this namespace and vanish with it. Then the capabilities are dropped and the given command runs as the unprivileged user.
set -eu
O=$TMPDIR/orig-usr-bin; V=$TMPDIR/view-usr-bin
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
export VIEW_ORIG="$O"
exec setpriv --ambient-caps=-all --inh-caps=-all --bounding-set=-all -- "$@"
