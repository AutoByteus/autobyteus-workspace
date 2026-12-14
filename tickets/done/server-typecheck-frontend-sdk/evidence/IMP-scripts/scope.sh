#!/bin/bash
# AC-004: the product diff touches only two files; tsconfig.tests.json keeps one reader; the paths block is exactly three entries.
set -u
B=b8485fcf1bd67ed3160addd48419ec5e629d9bc2
P=${1:?product commit}
fail=0
check(){ if [ "$1" = "$2" ]; then echo "PASS: $3"; else echo "FAIL: $3"; echo "  expected: $2"; echo "  actual:   $1"; fail=1; fi; }
echo "base $B"; echo "product $P"
echo "--- git diff --name-status base..product -- ':!tickets'"
git diff --name-status "$B..$P" -- ':!tickets'
check "$(git diff --name-status "$B..$P" -- ':!tickets' | LC_ALL=C sort | tr '\n' ';')" "M	TESTING.md;M	autobyteus-server-ts/tsconfig.tests.json;" "the product diff outside tickets/ is exactly these two modified files"
echo "--- git diff --name-status base..HEAD -- ':!tickets' (the whole branch)"
check "$(git diff --name-only "$B..HEAD" -- ':!tickets' | LC_ALL=C sort | tr '\n' ';')" "TESTING.md;autobyteus-server-ts/tsconfig.tests.json;" "the whole branch outside tickets/ is the same two files"
echo "--- git diff -U0 base..product -- autobyteus-server-ts/tsconfig.tests.json"
git diff -U0 "$B..$P" -- autobyteus-server-ts/tsconfig.tests.json | sed -n '5,$p'
check "$(git diff -U0 "$B..$P" -- autobyteus-server-ts/tsconfig.tests.json | grep -c '^-[^-]')" "1" "one line removed from tsconfig.tests.json (the declarationMap line, re-added with a comma)"
check "$(git diff -U0 "$B..$P" -- autobyteus-server-ts/tsconfig.tests.json | grep '^+[^+]' | grep -c '"@autobyteus/application-frontend-sdk')" "3" "three SDK path entries added"
check "$(git show "$P:autobyteus-server-ts/tsconfig.tests.json" | grep -c '"@autobyteus/application-frontend-sdk')" "3" "the product file holds exactly three SDK path entries"
echo "--- git grep -n tsconfig.tests -- ':!tickets' (at product commit)"
git grep -n 'tsconfig.tests' "$P" -- ':!tickets' | cut -c1-200
check "$(git grep -l 'tsconfig.tests' "$P" -- ':!tickets' | sed "s/^$P://" | LC_ALL=C sort | tr '\n' ';')" "autobyteus-server-ts/scripts/typecheck.mjs;" "tsconfig.tests.json is named by typecheck.mjs only (its one reader; no doc, workflow or script names it)"
echo "--- untouched files (git diff --quiet base..product)"
for f in autobyteus-server-ts/tsconfig.build.json autobyteus-server-ts/tsconfig.json autobyteus-server-ts/vitest.config.ts autobyteus-server-ts/package.json autobyteus-server-ts/scripts/typecheck.mjs autobyteus-server-ts/typecheck-baseline.json autobyteus-server-ts/scripts/integration-test-prerequisites.mjs autobyteus-application-frontend-sdk autobyteus-web/package.json .github autobyteus-server-ts/docker; do
  if git diff --quiet "$B..$P" -- "$f"; then echo "unchanged: $f"; else echo "CHANGED: $f"; fail=1; fi
done
echo "--- JSON check of the paths block"
git show "$P:autobyteus-server-ts/tsconfig.tests.json" | python3 -c '
import json,re,sys
s=sys.stdin.read(); t=re.sub(r"^\s*//.*$","",s,flags=re.M); c=json.loads(t)
print(json.dumps(c["compilerOptions"]["paths"],indent=1)); print("other keys:", sorted(k for k in c["compilerOptions"] if k!="paths"), "extends:", c["extends"])'
echo "scope result: $([ $fail = 0 ] && echo PASS || echo FAIL)"
exit $fail
