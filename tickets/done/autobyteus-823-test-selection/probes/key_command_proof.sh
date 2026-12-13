#!/bin/bash
# AC-004 per-key proof under env -i with a temporary HOME. usage: key_command_proof.sh <repo> <evidence-file>
repo="$1"; out="$2"
home=$(mktemp -d /tmp/ab823-proof-home.XXXXXX)
probe="$(cd "$(dirname "$0")" && pwd)/key_command_proof.mjs"
{
  echo "# AC-004 per-key proof (IR-003): does each key's command run every file listed under it?"
  echo "commit: $(git -C "$repo" rev-parse --short HEAD) plus the uncommitted IR-003 tree (git status: $(git -C "$repo" status --short | wc -l | tr -d ' ') paths)"
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ); load: $(sysctl -n vm.loadavg)"
  echo "command: env -i HOME=<temp> PATH=<node,pnpm,go,python3> node key_command_proof.mjs <repo>"
  echo
  start=$(date +%s)
  env -i HOME="$home" PATH="$PATH" TMPDIR="${TMPDIR:-/tmp}" node "$probe" "$repo"
  code=$?
  echo
  echo "exit $code; $(( $(date +%s) - start ))s"
} > "$out" 2>&1
code=$(tail -1 "$out" | sed 's/^exit \([0-9]*\);.*/\1/')
rm -rf "$home"
exit "$code"
