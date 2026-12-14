#!/usr/bin/env bash
# Scope oracle for Round 6 (autobyteus-99): the product diff is exactly the six designed files, nothing else moved.
# usage: from the worktree root: bash imp-scope-oracle.sh [base]   (default base: origin/personal merge-base)
set -u
BASE=${1:-$(git merge-base HEAD origin/personal)}
fail=0
ok() { echo "PASS $1"; }
bad() { echo "FAIL $1"; fail=1; }

expected=$(printf '%s\n' \
  autobyteus-server-ts/src/agent-memory/domain/tool-result-interruption.ts \
  autobyteus-server-ts/tests/unit/agent-memory/native-interrupted-tool-result-agreement.test.ts \
  autobyteus-ts/src/agent/loop/agent-turn-runner.ts \
  autobyteus-ts/src/memory/memory-manager.ts \
  autobyteus-ts/src/memory/operation-boundary-trace.ts \
  autobyteus-ts/src/memory/turn-interruption-trace.ts | LC_ALL=C sort)
actual=$(git diff --name-only "$BASE"..HEAD -- . ':!tickets' | LC_ALL=C sort)
echo "base $BASE, HEAD $(git rev-parse --short=10 HEAD)"
echo "non-ticket files changed:"; echo "$actual" | sed 's/^/  /'
[ "$expected" = "$actual" ] && ok "the non-ticket diff is exactly the six designed files" || bad "the non-ticket diff differs from the six designed files"

echo "name-status (A = added, M = modified):"; git diff --name-status "$BASE"..HEAD -- . ':!tickets' | sed 's/^/  /'
added=$(git diff --name-status --diff-filter=A "$BASE"..HEAD -- . ':!tickets' | wc -l)
[ "$added" = 2 ] && ok "two files added (the owner module and the new test); nothing deleted or renamed" || bad "added count $added"
[ -z "$(git diff --name-status --diff-filter=DR "$BASE"..HEAD -- . ':!tickets')" ] || bad "a file was deleted or renamed"

echo "existing tests and snapshots changed: (none expected)"
changed_tests=$(git diff --name-only --diff-filter=MDR "$BASE"..HEAD -- '*/tests/*' '*.snap' '*.test.ts')
[ -z "$changed_tests" ] && ok "no existing test or snapshot file modified" || { echo "$changed_tests"; bad "an existing test file changed"; }

leaf=autobyteus-ts/src/memory/turn-interruption-trace.ts
[ "$(grep -c '^import' $leaf)" = 0 ] && ok "the owner module has no imports (leaf)" || bad "the owner module imports something"
[ "$(git grep -nE "['\"]AgentTurnInterruptedEvent['\"]" -- autobyteus-ts/src autobyteus-server-ts/src | wc -l)" = 1 ] \
  && ok "exactly one quoted spelling of the value in C and S src: $(git grep -nE "['\"]AgentTurnInterruptedEvent['\"]" -- autobyteus-ts/src autobyteus-server-ts/src)" \
  || bad "quoted spelling count in C and S src is not one"
[ -z "$(git grep -lE "AgentTurnInterruptedEvent" -- autobyteus-web ':!autobyteus-web/docs' ':!*/node_modules/*')" ] && ok "no spelling in web source" || bad "web source spells it"
t=autobyteus-server-ts/tests/unit/agent-memory/native-interrupted-tool-result-agreement.test.ts
[ -z "$(grep -nE "AgentTurnInterruptedEvent|AGENT_TURN_INTERRUPTED_SOURCE_EVENT|turn-interruption-trace" $t)" ] \
  && ok "the new test spells no source-event value and does not import the constant" || bad "the new test names the value or the constant"
grep -n "agreement-test-stop" $t | head -3
echo "line counts (changed source files; limit 500) and diff sizes:"
for f in $(echo "$actual" | grep '/src/'); do printf '  %5d non-empty lines  %s\n' "$(grep -c . "$f")" "$f"; done
git diff --shortstat "$BASE"..HEAD -- . ':!tickets'
exit $fail
