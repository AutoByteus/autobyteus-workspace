#!/bin/bash
# CR-661-01 rerun on 8faf971b83: the server suites covering peer requests, node access and architecture.
cd /tmp/661-api/t6d/clone || exit 1
echo "## commit $(git log --oneline -1)"
echo "## server typecheck $(date +%T)"; pnpm -C autobyteus-server-ts --silent typecheck 2>&1 | grep -E "\[typecheck\]" | tail -3
echo "## peer-client.ts effective lines"; grep -cv '^\s*$' autobyteus-server-ts/src/remote-collaboration/channel/peer-client.ts
echo "## server suites $(date +%T)"; (cd autobyteus-server-ts && env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm exec vitest run tests/unit/remote-collaboration tests/unit/private-network tests/unit/node-access tests/e2e/node-access tests/architecture --no-watch > /tmp/661-api/t6f/server-tests.log 2>&1; echo "server tests exit $?"); sed -i '' 's/\x1b\[[0-9;]*m//g' /tmp/661-api/t6f/server-tests.log; grep -E "Test Files  |Tests  " /tmp/661-api/t6f/server-tests.log
echo "## done $(date +%T)"
