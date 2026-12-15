#!/usr/bin/env bash
# IMP-09b: computer-folder-refusals as an ordinary user on this Linux machine (no /System): 7/7 with the /System stand-in.
set -u
source "$D/lib"; source "$D/lib2"; cd "$W/autobyteus-server-ts"
isonobody node ./node_modules/vitest/vitest.mjs run tests/unit/computers/computer-folder-refusals.test.ts --no-watch --reporter=verbose 2>&1 | grep -E "Private net|✓|×|↓|Test Files|Tests " | cut -c1-230
