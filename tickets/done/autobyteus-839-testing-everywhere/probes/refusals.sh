#!/bin/bash
# AC-002: in a scratch copy (git archive of HEAD, so no .git, with the repository's node_modules linked), the normal test
# command fails naming a stray test file, fails naming a broken catalog line, and passes once restored. Never committed.
# usage: refusals.sh <repo> <out-file> <stray test path> <stray content> <catalog line> <broken line> -- <test command...>
# The test command runs in the copy with the caller's environment (each repository's caller sets what its runs need).
repo="$1"; out="$2"; stray="$3"; content="$4"; line="$5"; broken="$6"; shift 7
copy=$(mktemp -d /tmp/ab839-refusal.XXXXXX)
git -C "$repo" archive HEAD | tar -x -C "$copy"
ln -s "$repo/node_modules" "$copy/node_modules"
cd "$copy" || exit 2
step() { # <label>
  echo "== $1"
  s=$(date +%s); "${cmd[@]}" > "$copy/.out" 2>&1; code=$?
  echo "exit $code; $(( $(date +%s) - s ))s"
  grep -E "TEST-CATALOG.md|in no folder line|not an existing folder|lies inside|Tests? +[0-9]|^# (pass|fail|tests)|^ℹ (pass|fail|tests)" "$copy/.out" | sed 's/^/  /' | head -20
}
cmd=("$@")
{
  echo "# Refusals (AC-002) on a git archive copy of $(git -C "$repo" rev-parse --short HEAD); command: ${cmd[*]}"
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ); load: $(sysctl -n vm.loadavg)"
  step "1. the copy as committed: passes"
  mkdir -p "$(dirname "$stray")"; printf '%s\n' "$content" > "$stray"
  step "2. a stray test file $stray: fails, naming it"
  rm "$stray"
  cp TEST-CATALOG.md "$copy/.catalog"
  n=$(grep -c -F -x -- "$line" TEST-CATALOG.md)
  echo "   catalog line to break: \"$line\" (matches $n), at line $(grep -n -F -x -- "$line" TEST-CATALOG.md | cut -d: -f1), becomes \"$broken\""
  python3 -I -c 'import sys; p,a,b=sys.argv[1:]; s=open(p).read().split("\n"); s=[b if x==a else x for x in s]; open(p,"w").write("\n".join(s))' TEST-CATALOG.md "$line" "$broken"
  step "3. a broken catalog line: fails, naming the line"
  cp "$copy/.catalog" TEST-CATALOG.md
  step "4. restored: passes"
} > "$out" 2>&1
cd / && rm -rf "$copy"
cat "$out"
