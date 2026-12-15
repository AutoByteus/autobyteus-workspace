#!/usr/bin/env bash
# IMP-09 (AC-003): the fixtures' other user and the policy test are untouched and pass; the lookup's own case is present.
set -u
source "$D/lib"; cd "$W"
F=autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs
for f in node-installs-files.test.ts agent-runtime-node-policy.test.ts agent-runtime-node-installs.test.ts; do
  echo "## $f against the base: $(git diff --numstat e6a31694c9 HEAD -- $F/$f | wc -l) changed file(s) (0 = unchanged)"
done
echo "## the lookup's own case:"; grep -n "finds an image copy on the start PATH" $F/node-installs-files.test.ts | cut -c1-160
for f in node-installs-files.test.ts agent-runtime-node-policy.test.ts; do
  echo "## run: $f"
  iso pnpm -C autobyteus-server-ts exec vitest run tests/unit/runtime-management/agent-runtime-installs/$f --no-watch --reporter=verbose 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "^ +×|Test Files|Tests "
done
