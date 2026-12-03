#!/bin/bash
# Mutation checks of the durable lifecycle tests on the built dist: each mutation is restored from a backup, always.
export PATH=/tmp/sm-bin:$PATH
WT=/home/autobyteus/workspace/.codex/worktrees/applications-catalog
D=$WT/autobyteus-server-ts/dist
BK=/tmp/api46-ext/dist-backup; mkdir -p $BK
F1=api/graphql/owner-access.js; F2=api/security/node-route-permissions.js; F3=application-packages/services/application-package-command-service.js
for f in $F1 $F2 $F3; do mkdir -p $BK/$(dirname $f); cp -p $D/$f $BK/$f; done
restore() { for f in $F1 $F2 $F3; do cp -p $BK/$f $D/$f; done; }
trap restore EXIT
run() { # name, test filter
  ( cd $WT; env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-listing-lifecycle.e2e.test.ts -t "$2" --no-watch 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "✓|×|✗|FAIL|AssertionError|expected|Tests |Test Files" | head -14; )
}
echo "## M1 requireOwner never refuses (owner-access.js)"
python3 - <<PY
p="$D/$F1"; s=open(p).read(); a='if (context.clientIdentity?.kind !== "owner")'; assert a in s; open(p,"w").write(s.replace(a,"if (false)",1))
PY
run M1 "API-46-10"; restore
echo "## M2 the upload route is not an owner action (node-route-permissions.js)"
python3 - <<PY
p="$D/$F2"; s=open(p).read(); a='    || path === "/rest/application-package-files"'; assert a in s; open(p,"w").write(s.replace(a,"",1))
PY
run M2 "API-46-10"; restore
echo "## M3 the busy lock never refuses (application-package-command-service.js)"
python3 - <<PY
p="$D/$F3"; s=open(p).read(); a='if (this.busy.has(packageId)) {'; assert a in s; open(p,"w").write(s.replace(a,"if (false) {",1))
PY
run M3 "API-46-13"; restore
for f in $F1 $F2 $F3; do cmp -s $BK/$f $D/$f && echo "restored: $f" || echo "NOT RESTORED: $f"; done
echo "done"
