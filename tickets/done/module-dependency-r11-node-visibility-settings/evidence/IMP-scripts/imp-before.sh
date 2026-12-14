#!/bin/bash
D=$(cat /tmp/98r11-D.txt); export D; source "$D/lib"; cd $W
run IMP-01-inventory-before bash -c '
echo "## private-network -> services imports (AC-001 target: none after)"; git grep -n -E "from [\"'"'"'](\.\./)+services/" -- autobyteus-server-ts/src/private-network; echo "git grep exit $?"
echo "## uses of the settings type in node-visibility.ts"; git grep -n "ServerSettingsService\|settings:" -- autobyteus-server-ts/src/private-network/node-visibility.ts
echo "## the two methods on the settings service"; git grep -n "getBooleanSetting(key\|setBooleanSetting(key" -- autobyteus-server-ts/src/services/server-settings-service.ts
echo "## users of NodeVisibility in src"; git grep -n "NodeVisibility\b" -- autobyteus-server-ts/src ":!autobyteus-server-ts/src/private-network/node-visibility.ts"
echo "## the reverse edge (services imports the two keys)"; git grep -n "private-network/node-visibility" -- autobyteus-server-ts/src/services
'
run IMP-02-cycles-before iso pnpm check:module-cycles --ticket
run IMP-03-unit-tests-before iso pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network tests/unit/services/settings/server-settings-service.test.ts tests/unit/api/graphql/types/settings/server-settings.test.ts --no-watch --reporter=verbose
run IMP-03-server-typecheck-before iso pnpm -C autobyteus-server-ts typecheck
run IMP-03-emit-before bash -c "rm -rf $D/emit-before && cd $W && iso pnpm -C autobyteus-server-ts exec tsc -p tsconfig.build.json --outDir $D/emit-before --declarationMap false --incremental false; echo tsc-exit \$?; cd $D/emit-before && find . \( -name '*.js' -o -name '*.d.ts' \) | LC_ALL=C sort | xargs sha256sum > $D/emit-before.sha; echo files: js \$(grep -c '\.js\$' $D/emit-before.sha), d.ts \$(grep -c '\.d\.ts\$' $D/emit-before.sha); grep 'private-network/node-visibility' $D/emit-before.sha"
touch $D/before.done
