#!/usr/bin/env bash
# IMP-09 (AC-003): the container state's own test is untouched and passes, and still asserts state "container".
set -u
source "$D/lib"; cd "$W"
ROLE=autobyteus-server-ts/tests/unit/private-network/private-network-role.test.ts
echo "## the role test file against the base: $(git diff --numstat 81bc988980 HEAD -- $ROLE | wc -l) changed file(s) (0 = unchanged)"
echo "## the assertion in the role test:"; grep -n 'state: "container"' $ROLE | cut -c1-200
echo "## the role test, run"
iso pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network/private-network-role.test.ts --no-watch --reporter=verbose 2>&1 | grep -E "✓|×|Test Files|Tests " | cut -c1-200
