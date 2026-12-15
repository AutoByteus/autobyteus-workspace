#!/usr/bin/env bash
# IMP-14 (AC-004 scope): the product diff against the base is the two test files and only the expected removed lines;
# every pre-existing `expect(` line and every case (`it(`) of both files is unchanged.
set -u
source "$D/lib"; set +e; set -u; cd "$W"
BASE=6e92767800
U=autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts
R=autobyteus-server-ts/tests/unit/computers/computer-folder-refusals.test.ts
fail=0
check() { if eval "$2"; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
git fetch -q origin personal
files=$(git diff --name-only $BASE HEAD -- . ':!tickets' | sort)
check "the diff outside tickets/ is exactly the two test files" '[ "$files" = "$(printf "%s\n%s" "$U" "$R")" ]'
check "no path under autobyteus-server-ts/src changed" '! git diff --name-only $BASE HEAD | grep -q "^autobyteus-server-ts/src/"'
check "no helper, package.json, lockfile, docs, TEST-CATALOG.md or rule file (DESIGN/TESTING/RELEASE/AGENTS) changed" '! git diff --name-only $BASE HEAD -- . ":!tickets" | grep -E "package\.json|pnpm-lock|^docs/|/docs/|TEST-CATALOG\.md|DESIGN\.md|TESTING\.md|RELEASE\.md|AGENTS\.md|/helpers/"'
echo "## numstat (added, removed, file):"; git diff --numstat $BASE HEAD -- . ':!tickets'
for f in "$U" "$R"; do
  base_expect=$(git show $BASE:$f | grep -E '^[[:space:]]*(expect|await expect)\(' | sort)
  head_expect=$(git show HEAD:$f | grep -E '^[[:space:]]*(expect|await expect)\(' | sort)
  check "$(basename $f): the multiset of lines starting with expect( is identical to the base ($(echo "$base_expect" | grep -c .) lines)" '[ "$base_expect" = "$head_expect" ]'
  base_cases=$(git show $BASE:$f | grep -E '^\s*it(\.skipIf\([^)]*\))?\(' | wc -l); head_cases=$(git show HEAD:$f | grep -E '^\s*it(\.skipIf\([^)]*\))?\(' | wc -l)
  check "$(basename $f): the number of cases is unchanged ($base_cases)" '[ "$base_cases" = "$head_cases" ]'
  added_expect=$(git diff -U0 $BASE HEAD -- $f | grep '^+' | grep -v '^+++' | grep -c 'expect(')
  check "$(basename $f): no added line holds an expect(" '[ "$added_expect" = 0 ]'
  git diff -U0 $BASE HEAD -- $f | grep '^-' | grep -v '^---' | sed 's/^-//' > "$D/removed.$(basename $f).txt"
done
check "U: the removed lines are exactly the vitest import and the old chmod helper" '[ "$(cat $D/removed.unreadable-package-root.test.ts.txt)" = "$(printf "%s\n%s" "import { afterEach, beforeEach, describe, expect, it } from \"vitest\";" "const chmod = (mode: number) => fs.chmod(path.join(external, \"agents\"), mode);")" ]'
check "R: the removed lines are exactly the vitest import and the one-line afterEach" '[ "$(cat $D/removed.computer-folder-refusals.test.ts.txt)" = "$(printf "%s\n%s" "import { afterEach, beforeEach, describe, expect, it } from \"vitest\";" "afterEach(() => { fs.rmSync(root, { recursive: true, force: true }); });")" ]'
check "origin/personal is still the base (re-fetched before this check)" '[ "$(git rev-parse --short=10 origin/personal)" = "$BASE" ] && [ "$(git merge-base HEAD origin/personal | cut -c1-10)" = "$BASE" ]'
check "no untracked file outside tickets/ and the ignored build output (dist/)" '[ -z "$(git status --short | grep -v "^?? tickets/" | grep -v "/dist/$")" ]'
echo; [ $fail = 0 ] && echo "RESULT all checks pass" || echo "RESULT FAILED"
