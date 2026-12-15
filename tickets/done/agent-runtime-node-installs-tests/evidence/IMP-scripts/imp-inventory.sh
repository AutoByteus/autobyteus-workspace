#!/usr/bin/env bash
# IMP-01: the machine's agent runtimes on the system folders, and who sets startPath.
cd "${W:?}"
echo "## /bin and /usr/bin on this machine"; ls -ld /bin /usr/bin
echo "## the catalog's commands"; git grep -n -E "^    command: " -- autobyteus-server-ts/src/runtime-management/agent-runtime-installs/agent-runtime-install-catalog.ts
echo "## agent runtimes in the system folders the harness put on its start PATH"
for c in codex claude agy grok dsh; do for d in /usr/bin /bin; do [ -e "$d/$c" ] || [ -L "$d/$c" ] && ls -l "$d/$c"; done; done
echo "## the harness's start PATH (before the change)"
git grep -n "startPath" -- autobyteus-server-ts/tests
echo "## startPath in src"
git grep -n "startPath" -- autobyteus-server-ts/src
echo "## importers of the fixtures"
git grep -n "node-installs-fixtures" -- autobyteus-server-ts/tests
echo "## the real lookup's own test"
git grep -n "finds an image copy on the start PATH" -- autobyteus-server-ts/tests
