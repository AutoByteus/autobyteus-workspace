#!/bin/sh
# Prototype (autobyteus-834): the only thing AutoByteus may do as root on Linux. Installed root-owned by the one-time step.
# Everything lives in a root-owned folder, so no program of the user can swap a path between the check and the mount.
set -eu
PATH=/usr/sbin:/usr/bin:/sbin:/bin; export PATH; umask 022
ROOT=/Volumes/autobyteus-files
no() { echo "refused: $1" >&2; exit 64; }
name() { case "$1" in ''|.*|*[!A-Za-z0-9._-]*) no name;; esac; [ ${#1} -le 63 ] || no name; }
command=${1:-}; [ $# -ge 2 ] || no arguments; name "$2"; at="$ROOT/$2"
# From the kernel's list: asking the folder itself waits for a minute when the storage or AutoByteus is gone.
mounted() { while read -r _ _ _ _ p _; do [ "$p" != "$at" ] || return 0; done < /proc/self/mountinfo; return 1; }
case "$command" in
  mount) [ $# -eq 4 ] || no arguments
    case "$3" in ''|*[!0-9]*) no port;; esac; [ "$3" -ge 1024 ] && [ "$3" -le 65535 ] || no port
    case "$4" in ''|*[!A-Za-z0-9_-]*) no token;; esac; [ ${#4} -le 64 ] || no token
    [ ! -L "$at" ] || rm -f "$at"; mkdir -p "$at"; mounted && no "already mounted"
    chmod 555 "$at"
    exec mount -i -t nfs -o "vers=3,proto=tcp,mountproto=tcp,addr=127.0.0.1,mountaddr=127.0.0.1,port=$3,mountport=$3,nolock,soft,timeo=600,retrans=0,actimeo=3,lookupcache=positive,noresvport,nosuid,nodev" "127.0.0.1:/$4" "$at" ;;
  unmount) [ $# -eq 2 ] || no arguments
    while mounted; do umount -c -f -l "$at"; done; [ ! -d "$at" ] || rmdir "$at" ;;
  link) [ $# -eq 3 ] || no arguments
    case "$3" in /*) ;; *) no folder;; esac; mounted && no "mounted"
    [ ! -d "$at" ] || [ -L "$at" ] || rmdir "$at"; ln -sfn -- "$3" "$at" ;;
  unlink) [ $# -eq 2 ] || no arguments; [ ! -L "$at" ] || rm -f "$at" ;;
  *) no command ;;
esac
