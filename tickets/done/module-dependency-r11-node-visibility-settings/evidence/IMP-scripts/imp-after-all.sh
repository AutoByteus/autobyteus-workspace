#!/bin/bash
D=$(cat /tmp/98r11-D.txt); export D; source "$D/lib"; cd $W
run IMP-05-unit-tests-after iso pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network tests/unit/services/settings/server-settings-service.test.ts tests/unit/api/graphql/types/settings/server-settings.test.ts --no-watch --reporter=verbose
run IMP-08-cycles-after iso pnpm check:module-cycles --ticket
run IMP-08-inventory-after bash -c '
echo "## private-network -> services imports (AC-001: none)"; git grep -n -E "from [\"'"'"'](\.\./)+services/" -- autobyteus-server-ts/src/private-network; echo "git grep exit $? (1 = no match)"
echo "## the settings type now"; git grep -n "VisibilitySettings\|settings:" -- autobyteus-server-ts/src/private-network/node-visibility.ts
echo "## the reverse edge (unchanged)"; git grep -n "private-network/node-visibility" -- autobyteus-server-ts/src/services
echo "## product diff against the base"; git diff --stat 5b7bc71aea HEAD -- . ":!tickets"
echo "## src diff against the base"; git diff --stat 5b7bc71aea HEAD -- autobyteus-server-ts/src
'
run IMP-09-server-typecheck iso pnpm -C autobyteus-server-ts typecheck
run IMP-05-emit-after bash $D/emit.sh after
run IMP-05-emit-compare bash -c "cd $D; echo 'files hashed before: '\$(wc -l < emit-before.sha)', after: '\$(wc -l < emit-after.sha); echo 'JavaScript files that differ: '\$(diff <(grep '\.js\$' emit-before.sha) <(grep '\.js\$' emit-after.sha) | grep -c '^<'); echo 'declaration files that differ:'; diff <(grep '\.d\.ts\$' emit-before.sha) <(grep '\.d\.ts\$' emit-after.sha) | grep '^[<>]' | sed -E 's/^([<>]) [0-9a-f]+ /\1 /'"
python3 $D/imp-mutations.py > $D/imp-mutations.stdout 2>&1; echo "mutations exit $?" >> $D/imp-mutations.stdout
python3 $D/imp-drift.py > $D/imp-drift.stdout 2>&1; echo "drift exit $?" >> $D/imp-drift.stdout
run IMP-09-web-typecheck iso pnpm -C autobyteus-web typecheck
run IMP-10-test-catalog iso pnpm check:test-catalog
run IMP-10-licensing iso python3 scripts/check_licensing.py
run IMP-10-artifact-hygiene iso python3 scripts/check_repository_artifact_hygiene.py
run IMP-11-scope-oracle bash $D/scope-oracle.sh
touch $D/after.done
