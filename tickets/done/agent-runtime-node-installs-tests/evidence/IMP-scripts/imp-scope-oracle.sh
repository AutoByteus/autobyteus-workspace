#!/usr/bin/env bash
# IMP-15 (AC-004 scope): the product diff against the base is the one fixtures file and exactly the expected lines.
set -u
source "$D/lib"; cd "$W"
BASE=e6a31694c9
REL=autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts
fail=0
check() { if eval "$2"; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
files=$(git diff --name-only $BASE HEAD -- . ':!tickets')
check "the diff outside tickets/ is exactly the fixtures file" '[ "$files" = "$REL" ]'
check "no path under autobyteus-server-ts/src changed" '! git diff --name-only $BASE HEAD | grep -q "^autobyteus-server-ts/src/"'
check "no package.json, lockfile, docs, TEST-CATALOG.md or rule file (DESIGN/TESTING/RELEASE/AGENTS) changed" '! git diff --name-only $BASE HEAD -- . ":!tickets" | grep -E "package\.json|pnpm-lock|^docs/|/docs/|TEST-CATALOG\.md|DESIGN\.md|TESTING\.md|RELEASE\.md|AGENTS\.md"'
check "numstat is 4 added, 1 removed" '[ "$(git diff --numstat $BASE HEAD -- $REL | cut -f1,2)" = "$(printf "4\t1")" ]'
added=$(git diff -U0 $BASE HEAD -- $REL | grep '^+' | grep -v '^+++' | sed 's/^+//')
expected=$(printf '%s\n' \
 '  /** Stands in for the machine'"'"'s system folders (`/usr/bin`, `/bin`): empty, so no agent runtime of the machine is found. */' \
 '  const systemBin = path.join(root, "system-bin");' \
 '  fs.mkdirSync(systemBin);' \
 '    startPath: [imageBin, systemBin].join(path.delimiter),')
check "the added lines are exactly the comment, the two systemBin lines and the new startPath line" '[ "$added" = "$expected" ]'
removed=$(git diff -U0 $BASE HEAD -- $REL | grep '^-' | grep -v '^---' | sed 's/^-//')
check "the one removed line is the old startPath line" '[ "$removed" = "    startPath: [imageBin, \"/usr/bin\", \"/bin\"].join(path.delimiter)," ]'
check "the fixtures file no longer mentions /usr/bin or /bin outside the comment" '[ "$(grep -n -E "\"/usr/bin\"|\"/bin\"" $REL | wc -l)" = 0 ]'
check "no test case file changed (the three test files are untouched)" '[ -z "$(git diff --name-only $BASE HEAD -- autobyteus-server-ts/tests | grep -v "^$REL$")" ]'
check "origin/personal is still the base (re-fetched before this check)" '[ "$(git rev-parse --short=10 origin/personal)" = "$BASE" ] && [ "$(git merge-base HEAD origin/personal | cut -c1-10)" = "$BASE" ]'
check "no untracked file outside tickets/ and the ignored build output (dist/)" '[ -z "$(git status --short | grep -v "^?? tickets/" | grep -v "/dist/$")" ]'
echo; [ $fail = 0 ] && echo "RESULT all checks pass" || echo "RESULT FAILED"
