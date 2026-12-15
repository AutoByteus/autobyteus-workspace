#!/usr/bin/env bash
# IMP-09 (AC-002): an ordinary user (uid 65534) in a private network namespace with no interface up. The permission probe says
# "permissions work", so the stand-in is inactive and the real chmod decides.
#  A: unreadable-package-root as committed (the stand-in code present, inactive): 2/2
#  B: the same file as at the base (no stand-in): 2/2 (the base's failure is root-only)
#  C: the whole tests/unit/agent-package-definitions folder as committed, where the watcher's own root-skipped chmod case runs for real
set -u
source "$D/lib"; source "$D/lib2"; cd "$W"
U=autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts
UT=tests/unit/agent-package-definitions/unreadable-package-root.test.ts
BASE=6e92767800
restore() { git checkout HEAD -- "$U"; }
trap restore EXIT
vt() { ( cd autobyteus-server-ts && isonobody node ./node_modules/vitest/vitest.mjs run "$@" --no-watch --reporter=verbose 2>&1 | grep -E "Private net|✓|×|↓|Test Files|Tests " | cut -c1-230 ); }
echo "## who: $(isonobody sh -c 'id')"
echo
echo "## A: the committed file (stand-in code present), ordinary user"
vt $UT
echo
echo "## B: the file as at the base ($BASE, no stand-in), ordinary user"
git show $BASE:$U > "$U"; git diff --stat -- "$U" | tail -1
vt $UT
restore; git diff --quiet -- . ':!tickets' && echo "## restored: tree clean"
echo
echo "## C: the whole tests/unit/agent-package-definitions folder as committed, ordinary user"
vt tests/unit/agent-package-definitions
