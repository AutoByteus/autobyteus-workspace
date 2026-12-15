#!/usr/bin/env bash
# IMP-01 (Round 14): who runs the tests (uid), the machine's missing /System, the readers the unreadable-root test goes through,
# the never-list, and who else uses 0o000 / the refusals module.
cd "${W:?}"
echo "## who runs here"; id; echo "uid via node: $(node -p 'process.getuid()')"
echo "## /System on this machine (macOS's folder; expected absent on Linux)"; ls -ld /System 2>&1 || true
echo "## /dev on this machine"; ls -ld /dev
echo "## uname"; uname -srm
echo "## tools for a non-root run and a private mount view"; command -v setpriv su unshare nsenter mount || true
echo "## the stand-in's reads: package-definition src readers (shared fs.promises object)"
git grep -n -E "from \"node:fs(/promises)?\"" -- autobyteus-server-ts/src/agent-package-definitions
echo "## the never-list in the refusals module"
git grep -n -E "NEVER_LISTED|darwin: Object.freeze" -- autobyteus-server-ts/src/computers/computer-folder-refusals.ts
echo "## the refusals module's imports from node:fs/promises (by name: a module mock is needed)"
git grep -n "node:fs/promises" -- autobyteus-server-ts/src/computers/computer-folder-refusals.ts
echo "## importers of the refusals module"
git grep -n "computer-folder-refusals" -- autobyteus-server-ts/src autobyteus-server-ts/tests
echo "## the /System strings in server tests"
git grep -n '"/System' -- autobyteus-server-ts/tests
echo "## 0o000 users in server tests"
git grep -n -E "chmod\([^)]*0o000|chmod\(0o000" -- autobyteus-server-ts/tests
echo "## the root-aware skips next to the unreadable-root test"
git grep -n "RUNS_AS_ROOT" -- autobyteus-server-ts/tests
