#!/bin/bash
# autobyteus-27 API/E2E (API-05, API-06): run a command on this host as it would look without KVM, QEMU or ssh, with
# no root and no change outside the command. An unprivileged user+mount namespace bind-mounts over the probed files
# only inside it; a nested user namespace maps the command back to the caller's uid, so it runs as the node's user
# and the kernel answers open() and access() for real.
#
#   host-state-ns.sh <facts> -- <command> [args…]
#   facts, comma-separated (or "none"):
#     kvm-denied      /dev/kvm cannot be opened read-write (a root-only file is bound over it)
#     kvm-absent      /dev has no kvm (a tmpfs /dev holding every other entry of the real /dev)
#     no-qemu         qemu-system-x86_64 and qemu-img are not executable
#     no-ssh          ssh is not executable
#     old-qemu=X.Y.Z  qemu-system-x86_64 --version prints "QEMU emulator version X.Y.Z"
#     os=<file>       /etc/os-release reads <file>
# Prints one "ns-facts:" line (what the command will see) to stderr, then runs the command.
set -euo pipefail
if [ "${1:-}" != "--inner" ]; then
  facts="$1"; shift
  [ "${1:-}" = "--" ] && shift
  exec unshare --user --map-root-user --mount --propagation private "$0" --inner "$(id -u)" "$(id -g)" "$facts" "$@"
fi
shift
uid="$1"; gid="$2"; facts="$3"; shift 3
work="$(mktemp -d /tmp/ab27-ns-XXXXXX)"
noexec="$work/not-executable"; printf 'not executable\n' > "$noexec"; chmod 644 "$noexec"
rootonly="/boot/System.map-$(uname -r)"   # root:root 0600, owner not mapped here: open() is refused
IFS=',' read -r -a list <<< "$facts"
for fact in "${list[@]}"; do
  case "$fact" in
    none) ;;
    kvm-denied) mount --bind "$rootonly" /dev/kvm ;;
    kvm-absent)
      mkdir "$work/dev"; mount --rbind /dev "$work/dev"
      mount -t tmpfs -o mode=755 devtmp /dev
      for entry in $(ls -A "$work/dev"); do
        [ "$entry" = kvm ] && continue
        source="$work/dev/$entry"
        if [ -L "$source" ]; then ln -s "$(readlink "$source")" "/dev/$entry"
        elif [ -d "$source" ]; then mkdir "/dev/$entry"; mount --rbind "$source" "/dev/$entry"
        else touch "/dev/$entry"; mount --bind "$source" "/dev/$entry"; fi
      done ;;
    no-qemu) mount --bind "$noexec" /usr/bin/qemu-system-x86_64; mount --bind "$noexec" /usr/bin/qemu-img ;;
    no-ssh) mount --bind "$noexec" /usr/bin/ssh ;;
    old-qemu=*)
      printf '#!/bin/sh\necho "QEMU emulator version %s (Debian 1:%s+dfsg-2ubuntu6)"\necho "Copyright (c) 2003-2019 Fabrice Bellard and the QEMU Project developers"\n' \
        "${fact#old-qemu=}" "${fact#old-qemu=}" > "$work/qemu-old"; chmod 755 "$work/qemu-old"
      mount --bind "$work/qemu-old" /usr/bin/qemu-system-x86_64 ;;
    os=*) mount --bind "${fact#os=}" "$(readlink -f /etc/os-release)" ;;
    *) echo "unknown fact: $fact" >&2; exit 2 ;;
  esac
done
# The bound files stay mounted after their source paths go: leave nothing in /tmp.
if mountpoint -q "$work/dev" 2>/dev/null; then umount -l "$work/dev"; fi
rm -rf "$work" 2>/dev/null || true   # a stacked bind (no-qemu with old-qemu) keeps one file busy
exec unshare --user --map-user="$uid" --map-group="$gid" /bin/bash -c '
  kvm=$(python3 -c "import os
try:
  os.close(os.open(\"/dev/kvm\", os.O_RDWR)); print(\"ok\")
except FileNotFoundError: print(\"absent\")
except OSError: print(\"denied\")")
  x() { [ -x "$1" ] && echo yes || echo no; }
  echo "ns-facts: uid=$(id -u) kvm=$kvm qemu-system-x86_64=$(x /usr/bin/qemu-system-x86_64) qemu-img=$(x /usr/bin/qemu-img) ssh=$(x /usr/bin/ssh) qemu-version=\"$(/usr/bin/qemu-system-x86_64 --version 2>/dev/null | head -1)\" os=$(. /etc/os-release; echo "$ID/${ID_LIKE:-}")" >&2
  exec "$@"' ns "$@"
