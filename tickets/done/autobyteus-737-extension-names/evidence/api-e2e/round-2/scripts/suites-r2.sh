#!/bin/bash
set -uo pipefail
# autobyteus-737: the whole suites TESTING.md places on a server + web + electron change, one after another, env -i,
# a scratch HOME (resolved), --maxWorkers=2. Server unit+integration and test:nuxt/test:electron were not run by the
# implementation (touched areas only); the server E2E suite and the phone probe are API/E2E's.
C=/tmp/737-api/clone; L=/tmp/737-api/logs
E() { env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$(cd "$TMPDIR" && pwd -P)/" LANG=en_US.UTF-8 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$@"; }
run() { local name=$1; shift; echo "## $name $(date +%T) load: $(uptime | sed 's/.*averages: //')"; ( "$@" ) > "$L/$name.log" 2>&1; local rc=$?; sed -i '' 's/\x1b\[[0-9;]*m//g' "$L/$name.log"; echo "$name exit $rc $(grep -a -E '^ *(Test Files|Tests) ' "$L/$name.log" | tr -s ' ' | tr '\n' ' ')"; }
cd $C/autobyteus-server-ts
run server-unit-integration E node_modules/.bin/vitest run tests/unit tests/integration --maxWorkers=2
cd $C/autobyteus-web
run web-test-nuxt E env NUXT_TEST=true node_modules/.bin/vitest run --maxWorkers=2
run web-test-electron E node_modules/.bin/vitest run --config ./electron/vitest.config.ts --maxWorkers=2
cd $C/autobyteus-server-ts
run server-e2e E node_modules/.bin/vitest --run tests/e2e --maxWorkers=2
cd $C/autobyteus-web
run web-build-mobile E env COREPACK_HOME=/Users/normy/.cache/node/corepack node ./scripts/build-mobile-web.mjs
run phone-probe E node tests/e2e/mobile-shell-probe.mjs --output-dir=/tmp/737-api/phone-probe-r2
echo "## all done $(date +%T)"
