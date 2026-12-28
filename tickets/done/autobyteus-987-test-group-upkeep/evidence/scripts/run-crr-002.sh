out=$1; cd $2; f() { git ls-files | grep -E "/($1)$" | grep -v ^tickets; }
step() { local n=$1; shift; h=$(cd "$(mktemp -d)" && pwd -P); env -i PATH="$PATH" HOME="$h" USER=$USER TMPDIR=$TMPDIR PLAYWRIGHT_BROWSERS_PATH="$HOME/Library/Caches/ms-playwright" "$@" > $out/$n.log 2>&1; echo "$n $?"; rm -rf "$h"; }
J="--reporter=default --reporter=json"
step web pnpm -C autobyteus-web test:nuxt $(f '(NodeAutoUpdate|NodeServerUpdate|nodeServerUpdateStore)\.spec\.ts|node\.spec\.ts' | sed 's#^autobyteus-web/##') --run $J --outputFile.json=$out/web.json
step unit pnpm -C autobyteus-server-ts exec vitest run $(f 'immediate-tool-list-apply.test.ts' | sed 's#^autobyteus-server-ts/##') --no-watch $J --outputFile.json=$out/unit.json
for n in agy-skill-update-notice-roots tool-list-reopen-failure live-tool-list-updates live-skill-definition-changes skill-update-notice-live; do step e2e-$n RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$2/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs pnpm -C autobyteus-server-ts exec vitest run $(f "$n.e2e.test.ts" | sed 's#^autobyteus-server-ts/##') --no-watch $J --outputFile.json=$out/$n.json; done
step probe-tlu pnpm -C autobyteus-web exec node tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases $3 --output-dir=$out/tlu
