#!/usr/bin/env bash
# IMP-04b: the one extra red case of the base run (application-framework-boundaries, "Test timed out in 5000ms") run alone, three times.
set -u
source "$D/lib"; cd "$W"
for i in 1 2 3; do
  echo "## run $i"
  iso pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/application-framework-boundaries.test.ts --no-watch --reporter=verbose 2>&1 \
    | sed 's/\x1b\[[0-9;]*m//g' | grep -E "keeps the complete current TS/JS/Vue tree|Tests +[0-9]|×" | sed -E 's/^ +(✓|×) tests\/architecture\/others\/application-framework-boundaries\.test\.ts > application framework architecture boundaries > /\1 /' | cut -c1-200
done
