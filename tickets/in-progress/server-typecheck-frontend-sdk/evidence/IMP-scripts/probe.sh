#!/bin/sh
# AC-003: a temporary misuse of ApplicationClient in the Brief Studio client. Applied, run, reverted; never committed.
f=applications/brief-studio/frontend-src/generated/graphql-client.ts
sed -i '143s/applicationClient\.backend\.graphql(/applicationClient.backend.definitelyNotAMethod(/' "$f"
echo "--- probe applied (temporary, never committed):"
git diff -U0 -- "$f"
rc=0
sh "$D/gate.sh" || rc=$?
git checkout -- "$f"
echo "--- probe reverted:"
git diff --stat -- "$f"
if git diff --quiet; then echo "tracked files changed after revert: none"; else echo "tracked files changed after revert: SOME"; git status --porcelain --untracked-files=no; fi
echo "probe gate exit: $rc"
exit $rc
