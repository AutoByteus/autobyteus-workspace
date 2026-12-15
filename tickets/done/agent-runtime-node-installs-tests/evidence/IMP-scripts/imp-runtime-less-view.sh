#!/usr/bin/env bash
# IMP-08 (AC-002, method b): the target file where /usr/bin and /bin hold no agent runtime for the process (a private mount
# namespace, view-usr-bin.sh; the machine's folders are untouched). A: the changed file. B: the base's PATH put back (mutation M1).
set -u
source "$D/lib"; cd "$W"
FIX=autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts
TARGET=tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-installs.test.ts
restore() { git checkout -- "$FIX"; }
trap restore EXIT
echo "## the machine's own runtimes before:"; ls -l /usr/bin/codex /usr/bin/claude /usr/bin/grok 2>&1 | cut -c1-120
echo "## inside the private mount namespace:"
isoview sh -c 'for c in codex claude agy grok dsh; do for d in /usr/bin /bin; do if [ -e "$d/$c" ] || [ -L "$d/$c" ]; then echo "STILL THERE: $d/$c"; else echo "absent: $d/$c"; fi; done; done; echo "sh: $(command -v sh) ; node: $(node -v) ; /usr/bin entries: $(ls /usr/bin | wc -l)"'
echo
echo "## A: the changed file, runtime-less /usr/bin"
isoview pnpm -C autobyteus-server-ts exec vitest run $TARGET --no-watch --reporter=default 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "×|Test Files|Tests " | cut -c1-200
echo
echo "## B: the base's PATH put back, runtime-less /usr/bin"
python3 -I - <<PY
import os
p = os.environ["W"] + "/$FIX"; s = open(p).read()
old = 'startPath: [imageBin, systemBin].join(path.delimiter),'
assert s.count(old) == 1
open(p, "w").write(s.replace(old, 'startPath: [imageBin, "/usr/bin", "/bin"].join(path.delimiter),'))
PY
git diff --stat -- "$FIX" | tail -1
isoview pnpm -C autobyteus-server-ts exec vitest run $TARGET --no-watch --reporter=default 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "×|Test Files|Tests " | cut -c1-200
restore
git diff --quiet -- . ':!tickets' && echo "## restored: tree clean"
echo
echo "## the machine's own runtimes after (unchanged):"; ls -l /usr/bin/codex /usr/bin/claude /usr/bin/grok 2>&1 | cut -c1-120
