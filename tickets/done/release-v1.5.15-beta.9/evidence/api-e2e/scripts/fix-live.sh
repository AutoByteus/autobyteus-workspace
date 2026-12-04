#!/bin/bash
set -uo pipefail
# Reproduce the live step's team-member case on Claude and Codex (no Grok: Grok's quota is exhausted; the PM's word).
# The live step's environment: PATH, TMPDIR, the real HOME/USER/LOGNAME (signed-in CLIs, TESTING.md), RUN_CLAUDE_E2E only.
C=/tmp/730-api/clone/autobyteus-server-ts; L=/tmp/730-api/logs/fix-live-claude-codex.log
cd "$C"
echo "start $(date +%T) commit $(git -C .. rev-parse --short HEAD)" > "$L"
env -i PATH="$PATH" TMPDIR="$(cd "$TMPDIR" && pwd -P)/" HOME="$HOME" USER="$USER" LOGNAME="$USER" RUN_CLAUDE_E2E=1 RUN_CODEX_E2E=1 \
  node_modules/.bin/vitest run --no-watch --maxWorkers=1 tests/e2e/runtime/workspace-skill-links-live.e2e.test.ts -t "team member" >> "$L" 2>&1
echo "exit $? end $(date +%T)" >> "$L"
sed -i '' 's/\x1b\[[0-9;]*m//g' "$L"
grep -a -E '^ *(✓|×|↓)|Tests  |^exit|Turn did not end' "$L" | cut -c1-260 | head -20
