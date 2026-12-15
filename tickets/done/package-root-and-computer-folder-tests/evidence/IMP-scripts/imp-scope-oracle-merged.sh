#!/usr/bin/env bash
# IMP-14b (AC-004 scope, after the merge of origin/personal 21ca4244b7): the product diff against the merged tip is the one test file
# unreadable-package-root.test.ts and only the expected removed lines; every pre-existing `expect(` line and case is unchanged;
# computer-folder-refusals.test.ts is exactly the base's (the tip's) version.
source "$D/lib"; set +e; set -u; cd "$W"
TIP=21ca4244b7
U=autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts
R=autobyteus-server-ts/tests/unit/computers/computer-folder-refusals.test.ts
OLDBASE=6e92767800
fail=0
check() { if eval "$2"; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
git fetch -q origin personal
check "origin/personal is still the merged tip $TIP (re-fetched before this check) and HEAD contains it" '[ "$(git rev-parse --short=10 origin/personal)" = "$TIP" ] && git merge-base --is-ancestor origin/personal HEAD'
files=$(git diff --name-only origin/personal HEAD -- . ':!tickets' | sort)
check "the diff against the tip outside tickets/ is exactly the one test file" '[ "$files" = "$U" ]'
check "no path under autobyteus-server-ts/src changed" '! git diff --name-only origin/personal HEAD | grep -q "^autobyteus-server-ts/src/"'
check "no helper, package.json, lockfile, docs, TEST-CATALOG.md or rule file (DESIGN/TESTING/RELEASE/AGENTS) changed" '! git diff --name-only origin/personal HEAD -- . ":!tickets" | grep -E "package\.json|pnpm-lock|^docs/|/docs/|TEST-CATALOG\.md|DESIGN\.md|TESTING\.md|RELEASE\.md|AGENTS\.md|/helpers/"'
check "computer-folder-refusals.test.ts is identical to the tip's version (the merge took the tip's)" 'git diff --quiet origin/personal HEAD -- $R'
echo "## numstat against the tip (added, removed, file):"; git diff --numstat origin/personal HEAD -- . ':!tickets'
base_expect=$(git show origin/personal:$U | grep -E '^[[:space:]]*(expect|await expect)\(' | sort); head_expect=$(git show HEAD:$U | grep -E '^[[:space:]]*(expect|await expect)\(' | sort)
check "unreadable-package-root.test.ts: the multiset of lines starting with expect( is identical to the base's ($(echo "$base_expect" | grep -c .) lines)" '[ "$base_expect" = "$head_expect" ]'
check "unreadable-package-root.test.ts: the number of cases is unchanged" '[ "$(git show origin/personal:$U | grep -cE "^\s*it\(")" = "$(git show HEAD:$U | grep -cE "^\s*it\(")" ]'
check "unreadable-package-root.test.ts: no added line holds an expect(" '[ "$(git diff -U0 origin/personal HEAD -- $U | grep "^+" | grep -v "^+++" | grep -c "expect(")" = 0 ]'
git diff -U0 origin/personal HEAD -- $U | grep '^-' | grep -v '^---' | sed 's/^-//' > "$D/removed.merged.txt"
check "the removed lines are exactly the vitest import and the old chmod helper" '[ "$(cat $D/removed.merged.txt)" = "$(printf "%s\n%s" "import { afterEach, beforeEach, describe, expect, it } from \"vitest\";" "const chmod = (mode: number) => fs.chmod(path.join(external, \"agents\"), mode);")" ]'
check "the pre-merge product commit 0db333f960 changed exactly the two test files (the old-base result, IMP-14a)" '[ "$(git diff --name-only $OLDBASE 0db333f960 -- . ":!tickets" | sort | tr "\n" " ")" = "$(printf "%s %s " "autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts" "autobyteus-server-ts/tests/unit/computers/computer-folder-refusals.test.ts")" ]'
check "no untracked file outside tickets/ and the ignored build output (dist/)" '[ -z "$(git status --short | grep -v "^?? tickets/" | grep -v "/dist/$")" ]'
echo; [ $fail = 0 ] && echo "RESULT all checks pass" || echo "RESULT FAILED"
