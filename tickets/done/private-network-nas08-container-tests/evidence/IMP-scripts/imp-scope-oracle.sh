#!/usr/bin/env bash
# IMP-15 (AC-004 scope): the product diff against the base is the one test file and exactly the expected lines.
set -u
source "$D/lib"; cd "$W"
BASE=81bc988980
REL=autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts
fail=0
check() { if eval "$2"; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
files=$(git diff --name-only $BASE HEAD -- . ':!tickets')
check "the diff outside tickets/ is exactly the resolver test file" '[ "$files" = "$REL" ]'
check "no path under autobyteus-server-ts/src changed" '! git diff --name-only $BASE HEAD | grep -q "^autobyteus-server-ts/src/"'
check "no package.json, lockfile, docs, TEST-CATALOG.md or rule file (DESIGN/TESTING/RELEASE/AGENTS) changed" '! git diff --name-only $BASE HEAD -- . ":!tickets" | grep -E "package\.json|pnpm-lock|^docs/|/docs/|TEST-CATALOG\.md|DESIGN\.md|TESTING\.md|RELEASE\.md|AGENTS\.md"'
check "numstat is 5 added, 0 removed" '[ "$(git diff --numstat $BASE HEAD -- $REL | cut -f1,2)" = "$(printf "5\t0")" ]'
added=$(git diff -U0 $BASE HEAD -- $REL | grep '^+' | grep -v '^+++' | sed 's/^+//')
expected=$(printf '%s\n' \
 '// This server asks whether it runs in a container (/.dockerenv): for the VPN overview, the admission facts and the' \
 '// peer directory. These tests are about the resolver, not the machine, so the whole file runs as on an ordinary' \
 '// machine; the container state has its own test (private-network-role.test.ts).' \
 'vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }));' \
 '')
check "the added lines are exactly the three comment lines, the one vi.mock line and one blank line" '[ "$added" = "$expected" ]'
check "the vi.mock of runs-in-container.js appears once, and it is the only vi.mock in the file" '[ "$(grep -c "vi\.mock(" $REL)" = 1 ] && [ "$(grep -c "runs-in-container.js" $REL)" = 1 ]'
check "the stand-in answers false and exports only runsInContainer (the module has one export)" 'grep -q "({ runsInContainer: () => false })" $REL && [ "$(git grep -c -E "^export " -- autobyteus-server-ts/src/server-addressing/runs-in-container.ts | cut -d: -f2)" = 1 ]'
check "the mock follows the last import and precedes every test" '[ "$(grep -n "^vi\.mock" $REL | cut -d: -f1)" -gt "$(grep -n "^import " $REL | tail -1 | cut -d: -f1)" ] && [ "$(grep -n "^vi\.mock" $REL | cut -d: -f1)" -lt "$(grep -n "^describe" $REL | head -1 | cut -d: -f1)" ]'
check "the role test (the container state) is unchanged" '[ -z "$(git diff --name-only $BASE HEAD -- autobyteus-server-ts/tests/unit/private-network/private-network-role.test.ts)" ]'
check "no other test file changed" '[ -z "$(git diff --name-only $BASE HEAD -- autobyteus-server-ts/tests | grep -v "^$REL$")" ]'
check "origin/personal is still the base (re-fetched before this check)" '[ "$(git rev-parse --short=10 origin/personal)" = "$BASE" ] && [ "$(git merge-base HEAD origin/personal | cut -c1-10)" = "$BASE" ]'
check "no untracked file outside tickets/ and the ignored build output (dist/) is tracked or staged" '[ -z "$(git status --short | grep -v "^?? tickets/" | grep -v "/dist/$")" ]'
echo; [ $fail = 0 ] && echo "RESULT all checks pass" || echo "RESULT FAILED"
