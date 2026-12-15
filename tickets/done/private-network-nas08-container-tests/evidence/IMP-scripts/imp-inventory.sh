#!/usr/bin/env bash
# IMP-01 / IMP-15 inventory: who asks the machine whether it runs in a container, and the marker.
cd "${W:?}"
echo "## the marker on this machine"; ls -la /.dockerenv
echo "## importers of runs-in-container.js in S src and tests"
git grep -n "runs-in-container" -- autobyteus-server-ts/src autobyteus-server-ts/tests
echo "## the module's exports"
git grep -n -E "^export " -- autobyteus-server-ts/src/server-addressing/runs-in-container.ts
echo "## where the three consumers ask"
git grep -n -E "runsInContainer\?\.\(\)|facts\.runsInContainer\(\)|processRunsInContainer" -- autobyteus-server-ts/src
echo "## the container state's own test"
git grep -n -E "container: true|state: \"container\"" -- autobyteus-server-ts/tests/unit/private-network/private-network-role.test.ts
echo "## the file under change: vi.mock lines and runs-in-container mentions (before the change)"
git grep -n -E "vi\.mock|runs-in-container" -- autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts || echo "(none)"
