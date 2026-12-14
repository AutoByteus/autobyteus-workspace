#!/bin/bash
# Inventory of the close-within-timeout primitive in the devkit (tracked files, outside tickets/).
# Usage: imp-inventory.sh   (run inside the worktree)
set -u
K=autobyteus-application-devkit
echo "HEAD: $(git rev-parse --short=10 HEAD)"
echo
echo "## engine -> development imports in $K/src/engine (AC-001 first clause)"
git grep -n "from '\.\./development/" -- $K/src/engine || echo "(none)"
echo
echo "## definitions of the two names in $K/src (AC-001: one each)"
git grep -n -E "export (class ProcessShutdownTimeoutError|const closeWithinTimeout)" -- $K/src
echo "definition count: $(git grep -c -E "export (class ProcessShutdownTimeoutError|const closeWithinTimeout)" -- $K/src | awk -F: '{s+=$2} END {print s+0}')"
echo
echo "## every use of the two names outside tickets/"
git grep -n -E "closeWithinTimeout|ProcessShutdownTimeoutError" -- . ':!tickets'
echo
echo "## every mention of the module path outside tickets/"
git grep -n -E "development-process-lifetime|close-within-timeout" -- . ':!tickets'
echo
echo "## new module (if present): lines and import statements"
f=$K/src/engine/close-within-timeout.ts
if [ -f "$f" ]; then
  echo "lines: $(wc -l < $f)"
  echo "import statements: $(grep -c -E "^\s*import\b|\bfrom '" $f)"
else
  echo "(not present)"
fi
echo
echo "## development-process-lifetime.ts imports and size"
echo "lines: $(wc -l < $K/src/development/development-process-lifetime.ts)"
grep -n "^import\|^} from" $K/src/development/development-process-lifetime.ts || echo "(no import statements)"
