#!/bin/bash
# Scope oracle: the product diff since the base is exactly the four planned paths, and each has only its
# planned kind of change. Usage: imp-scope-oracle.sh <base-commit>   (run inside the worktree)
set -u
BASE=$1
K=autobyteus-application-devkit
fail=0
check() { if [ "$2" = ok ]; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
echo "base: $BASE   HEAD: $(git rev-parse --short=10 HEAD)"
echo
echo "--- changed paths outside tickets/ (name-status)"
git diff --name-status "$BASE" HEAD -- . ':!tickets' | tee /tmp/imp-scope-$$.txt
expected=$(printf 'A\t%s\nM\t%s\nM\t%s\nM\t%s\n' \
  "$K/src/engine/close-within-timeout.ts" \
  "$K/src/development/development-process-lifetime.ts" \
  "$K/src/engine/autobyteus-engine-controller.ts" \
  "$K/tests/autobyteus-engine.test.mjs" | LC_ALL=C sort)
actual=$(LC_ALL=C sort /tmp/imp-scope-$$.txt)
[ "$expected" = "$actual" ] && r=ok || r=no
check "exactly the four planned paths, kinds A, M, M, M" $r
rm -f /tmp/imp-scope-$$.txt
echo
echo "--- numstat"
git diff --numstat "$BASE" HEAD -- . ':!tickets'
echo
# the test file: only added lines (the four cases, a helper, one import block) and the import block
removed=$(git diff "$BASE" HEAD -- $K/tests/autobyteus-engine.test.mjs | grep -c -E '^-[^-]')
[ "$removed" = 0 ] && r=ok || r=no
check "test file: no line removed ($removed)" $r
cases=$(git diff "$BASE" HEAD -- $K/tests/autobyteus-engine.test.mjs | grep -c -E "^\+test\('closeWithinTimeout: ")
[ "$cases" = 4 ] && r=ok || r=no
check "test file: exactly four closeWithinTimeout cases added ($cases)" $r
imp=$(git diff "$BASE" HEAD -- $K/tests/autobyteus-engine.test.mjs | grep -E "^\+.*from '\.\./dist/" )
[ "$imp" = "+} from '../dist/engine/close-within-timeout.js';" ] && r=ok || r=no
check "test file: its only new module import is ../dist/engine/close-within-timeout.js" $r
echo
# no other file in the repository changed: package.json, scripts, tsconfig, docs, other packages
other=$(git diff --name-only "$BASE" HEAD -- . ':!tickets' | grep -v -E "^$K/(src/engine/close-within-timeout\.ts|src/development/development-process-lifetime\.ts|src/engine/autobyteus-engine-controller\.ts|tests/autobyteus-engine\.test\.mjs)$" | wc -l)
[ "$other" = 0 ] && r=ok || r=no
check "no manifest, script, tsconfig, doc, rule file or other package changed ($other other paths)" $r
echo
echo "--- file size guardrail (effective non-empty lines, source files the change touched)"
for f in $K/src/engine/close-within-timeout.ts $K/src/development/development-process-lifetime.ts $K/src/engine/autobyteus-engine-controller.ts; do
  n=$(grep -c -v '^\s*$' $f); b=$(git show "$BASE:$f" 2>/dev/null | grep -c -v '^\s*$')
  echo "$f: $n non-empty lines (base: $b)"
  [ "$n" -le 500 ] || [ "$n" -le "$b" ] && r=ok || r=no
  check "  not taken above 500 and not grown while already above it" $r
done
echo
[ $fail = 0 ] && echo "scope oracle: PASS" || echo "scope oracle: FAIL"
exit $fail
