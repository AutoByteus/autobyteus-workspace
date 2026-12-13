#!/bin/bash
# IR-003 checks the edits reach: node --check on each changed case module; server typecheck (CR-007 comment edits);
# the catalog check and tests; files for the groups with new keys. usage: ir003_reach_checks.sh <repo>
repo="$1"; cd "$repo" || exit 2
echo "commit $(git rev-parse --short HEAD) plus the uncommitted IR-003 tree; load $(sysctl -n vm.loadavg)"
echo "== node --check on the changed case modules"
n=0; bad=0
for f in $(git diff --name-only -- 'autobyteus-web/tests/e2e/*-cases.mjs'); do
  n=$((n+1)); node --check "$f" || { bad=$((bad+1)); echo "  FAILED $f"; }
done
echo "  modules $n; failed $bad"
echo "== the run line in each changed module is its only added line"
git diff --numstat -- 'autobyteus-web/tests/e2e/*-cases.mjs' | awk '{a+=$1; d+=$2; n++} END {print "  modules " n "; added " a "; deleted " d}'
git diff -U0 -- 'autobyteus-web/tests/e2e/*-cases.mjs' | grep '^+[^+]' | grep -vc '^+// test-catalog-run: ' | sed 's/^/  added lines other than a run line: /'
echo "== CR-007: changed server test lines are comments only"
git diff -U0 -- autobyteus-server-ts/tests | grep '^[-+][^-+]' | sed 's/^[-+]//' | grep -vcE '^\s*(//|\*|/\*)' | sed 's/^/  changed lines not led by a comment marker: /'
echo "== pnpm -C autobyteus-server-ts typecheck"
start=$(date +%s)
pnpm -C autobyteus-server-ts typecheck > /tmp/ab823-ir003-server-typecheck.log 2>&1; code=$?
echo "  exit $code; $(( $(date +%s) - start ))s; error lines $(grep -c 'error TS' /tmp/ab823-ir003-server-typecheck.log); files with errors $(grep 'error TS' /tmp/ab823-ir003-server-typecheck.log | sed 's/(.*//' | sort -u | wc -l | tr -d ' ')"
echo "  errors in files IR-003 changed: $(grep 'error TS' /tmp/ab823-ir003-server-typecheck.log | sed 's/(.*//' | sort -u | grep -cFf <(git diff --name-only -- autobyteus-server-ts | sed 's#^autobyteus-server-ts/##'))"
rm -f /tmp/ab823-ir003-server-typecheck.log
echo "== time pnpm check:test-catalog"
start=$(date +%s)
pnpm -s check:test-catalog; echo "  exit $?; $(( $(date +%s) - start ))s"
echo "== node --test scripts/test-catalog/*.test.mjs"
node --test scripts/test-catalog/*.test.mjs 2>&1 | grep -E '^# (tests|pass|fail)' | sed 's/^/  /'
echo "== pnpm test-catalog:files for groups with the new keys"
for g in build-release app-sdks settings projects collaboration agent-runs run-settings phone; do
  pnpm -s test-catalog:files "$g" | grep -v '^  ' | sed 's/^/  /'
done
