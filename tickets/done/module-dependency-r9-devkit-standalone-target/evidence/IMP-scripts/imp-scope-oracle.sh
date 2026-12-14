#!/bin/bash
# Scope oracle: the product diff since the base is exactly the two planned paths, with only the planned kinds of
# change, and the standalone folder no longer mentions development/. Usage: imp-scope-oracle.sh <base-commit>
set -u
BASE=$1
K=autobyteus-application-devkit
F=$K/src/standalone/standalone-application-target.ts
TESTF=$K/tests/application-devkit.test.mjs
fail=0
check() { if [ "$2" = ok ]; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
echo "base: $BASE   HEAD: $(git rev-parse --short=10 HEAD)"
echo
echo "--- changed paths outside tickets/ (name-status)"
git diff --name-status "$BASE" HEAD -- . ':!tickets' | tee /tmp/imp-scope-$$.txt
expected=$(printf 'M\t%s\nM\t%s\n' "$F" "$TESTF" | LC_ALL=C sort)
[ "$expected" = "$(LC_ALL=C sort /tmp/imp-scope-$$.txt)" ] && r=ok || r=no
check "exactly the two planned paths, both modified" $r
rm -f /tmp/imp-scope-$$.txt
echo
echo "--- the diff under $K/src (AC-001: only the resolver file)"
git diff --name-only "$BASE" HEAD -- $K/src
[ "$(git diff --name-only "$BASE" HEAD -- $K/src)" = "$F" ] && r=ok || r=no
check "src diff touches only the resolver file" $r
for f in $K/src/commands/start.ts $K/src/commands/config.ts $K/src/development/standalone-development-session.ts $K/src/development/application-development-project-state.ts; do
  git diff --quiet "$BASE" HEAD -- $f && r=ok || r=no
  check "unchanged: $f" $r
done
echo
echo "--- the resolver diff"
git diff -U0 "$BASE" HEAD -- $F | grep -E '^[-+]' | grep -v -E '^(---|\+\+\+)'
removed=$(git diff -U0 "$BASE" HEAD -- $F | grep -E '^-[^-]' | LC_ALL=C sort)
want_removed=$(printf "%s\n%s\n" "-import type { ApplicationDevelopmentProjectState } from '../development/application-development-project-state.js';" "-  state: ApplicationDevelopmentProjectState;" | LC_ALL=C sort)
[ "$removed" = "$want_removed" ] && r=ok || r=no
check "removed lines are exactly the type import and the old state type" $r
added=$(git diff -U0 "$BASE" HEAD -- $F | grep -E '^\+[^+]' | grep -v -E '^\+(/\*\* What the target needs|type StandaloneTargetProjectState|  manifest: Readonly<\{ id: string \}>;|  outputPackageRoot: string;|\}>;|  state: StandaloneTargetProjectState;)' | wc -l)
[ "$added" = 0 ] && r=ok || r=no
check "added lines are only the narrow type (comment, 4 lines) and the new state type ($added others)" $r
if git grep -n "development/" -- $K/src/standalone; then r=no; else r=ok; fi
check "no development/ mention in $K/src/standalone" $r
n=$(grep -c -E "^export " $F); e=$(git grep -c "StandaloneTargetProjectState" -- $K | awk -F: '{s+=$2} END {print s+0}')
echo "exports of the resolver file: $n; mentions of StandaloneTargetProjectState in $K: $e"
grep -q "^export type StandaloneTargetProjectState" $F && r=no || r=ok
check "the new type is not exported (no unused export)" $r
echo
echo "--- the test file"
removed=$(git diff "$BASE" HEAD -- $TESTF | grep -c -E '^-[^-]')
[ "$removed" = 0 ] && r=ok || r=no
check "test file: no line removed ($removed)" $r
cases=$(git diff "$BASE" HEAD -- $TESTF | grep -c -E "^\+test\('standalone target: ")
[ "$cases" = 5 ] && r=ok || r=no
check "test file: exactly five 'standalone target:' cases added ($cases)" $r
imports=$(git diff "$BASE" HEAD -- $TESTF | grep -E "^\+import " | LC_ALL=C sort)
want=$(printf "%s\n%s\n" "+import os from 'node:os';" "+import { resolveStandaloneApplicationTarget } from '../dist/standalone/standalone-application-target.js';" | LC_ALL=C sort)
[ "$imports" = "$want" ] && r=ok || r=no
check "test file: the only new imports are node:os and the built resolver" $r
echo
other=$(git diff --name-only "$BASE" HEAD -- . ':!tickets' | grep -v -E "^($F|$TESTF)$" | wc -l)
[ "$other" = 0 ] && r=ok || r=no
check "no manifest, script, tsconfig, doc, rule file or other package changed ($other other paths)" $r
git diff --quiet "$BASE" HEAD -- $K/package.json && r=ok || r=no
check "no devkit version change (package.json unchanged)" $r
n=$(grep -c -v '^\s*$' $F); b=$(git show "$BASE:$F" | grep -c -v '^\s*$')
echo "$F: $n non-empty lines (base: $b)"
[ "$n" -le 500 ] && r=ok || r=no
check "resolver file stays within 500 non-empty lines" $r
echo
[ $fail = 0 ] && echo "scope oracle: PASS" || echo "scope oracle: FAIL"
exit $fail
