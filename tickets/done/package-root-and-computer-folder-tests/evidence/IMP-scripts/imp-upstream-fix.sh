#!/usr/bin/env bash
# IMP-15e: why this ticket's /System stand-in is no longer needed: origin/personal (ticket autobyteus-27, commit 71f7cdc9c0, merged by
# a7a92da758) already guards the real /System assertion with process.platform === "darwin" and tests the platform policy on simulated
# folders; the /System case no longer fails on Linux. Old base = 6e92767800, tip = 21ca4244b7.
source "$D/lib"; set +e; cd "$W"
F=autobyteus-server-ts/tests/unit/computers/computer-folder-refusals.test.ts
echo "## the commits on origin/personal since the old base that changed the file or its source module"
git log --format='%h %an: %s' 6e92767800..origin/personal -- $F autobyteus-server-ts/src/computers/computer-folder-refusals.ts | cut -c1-200
echo; echo "## the /System assertion at the old base (the case that failed on Linux) and at the tip"
echo "old base:"; git show 6e92767800:$F | grep -n -E '/System|operating system.s folders' | cut -c1-200
echo "tip:";      git show origin/personal:$F | grep -n -E '/System|platform === "darwin"|refuses /dev|platform policy on simulated|keeps the macOS exclusions' | cut -c1-200
echo; echo "## the source module is unchanged by that ticket: $(git diff --name-only 6e92767800 origin/personal -- autobyteus-server-ts/src/computers/computer-folder-refusals.ts | wc -l) changed file(s) (0 = unchanged)"
echo "## the tip's file is what this branch has: $(git diff --name-only origin/personal HEAD -- $F | wc -l) difference(s) (0 = identical)"
