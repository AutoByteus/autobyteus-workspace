#!/usr/bin/env bash
# usage: run-evidence.sh <case-id> <evidence-file> <checkout> <command...>   (runs in a clean environment with a temporary HOME)
case_id=$1; out=$2; checkout=$3; shift 3
node_bin=/home/ryan-ai/.nvm/versions/node/v22.23.2/bin
home=$(cd "$(mktemp -d /tmp/a68-home-XXXXXX)" && pwd -P) || exit 97
{
  echo "Case: $case_id"
  echo "Command: $*"
  echo "Commit: $(git -C "$checkout" rev-parse --short HEAD) ($(git -C "$checkout" status --porcelain --untracked-files=no | wc -l) tracked files modified)"
  echo "Environment: Linux x64, Node $($node_bin/node -v), env -i with a temporary HOME; no provider keys"
  echo "Date: $(date '+%F %H:%M')"
  echo
} > "$out"
( cd "$checkout" && env -i PATH="$node_bin:/usr/local/bin:/usr/bin:/bin" HOME="$home" TMPDIR=/tmp LANG=C.UTF-8 "$@" ) >> "$out" 2>&1
status=$?
echo >> "$out"; echo "exit: $status  finished: $(date '+%F %H:%M')" >> "$out"
case "$home" in /tmp/a68-home-??????) rm -rf -- "$home" ;; esac
exit "$status"
