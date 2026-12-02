#!/bin/bash
# autobyteus-623 API-623-03: web probes after IR-004, one at a time, each under env -i with a fresh HOME.
set -u
R=/tmp/623-api; C=$R/clone; L=$R/logs; E=$R/ev; mkdir -p $E
P="$PATH:/usr/sbin:/sbin"
run() { name=$1; shift; echo "## $name $(date +%T) load: $(uptime | sed 's/.*averages: //')"; ( cd $C && env -i PATH="$P" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright PLAYWRIGHT_CHROME_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "$@" ) > $L/probe-$name.log 2>&1; x=$?; sed -i '' 's/\x1b\[[0-9;]*m//g' $L/probe-$name.log; echo "$name exit $x"; grep -iE '(^|\] |\[probe\] )[A-Z]{2,5}-?[0-9P]+[a-z]? (Pass|Fail)|probe: (Pass|Fail)|"result": "(Pass|Fail)"|Result: (Pass|Fail)|^(PASS|FAIL)' $L/probe-$name.log | tail -8; }
W=autobyteus-web/tests/e2e
run token-statistics-ui node $W/token-statistics-ui-probe.mjs --skip-server-build --output-dir=$E/token-statistics-ui
KEPT=$R/kept-blocked; rm -rf $KEPT; mkdir -p $KEPT
run blocked-prereq-server-test bash -c "cd autobyteus-server-ts && TEAM_RUN_V1_KEEP_BLOCKED=$KEPT node_modules/.bin/vitest run --no-watch --maxWorkers=2 tests/e2e/app-data-migrations/team-run-v1-production-upgrade.e2e.test.ts -t \"keeps the server healthy\""
run blocked-team-root-reason node $W/blocked-team-root-reason-probe.mjs --kept $KEPT --output-dir=$E/blocked-team-root-reason
run delegated-launch-defaults node $W/delegated-launch-defaults-probe.mjs --output-dir $E/delegated-launch-defaults
run agent-runtimes-settings node $W/agent-runtimes-settings-probe.mjs --skip-server-build --output-dir=$E/agent-runtimes-settings
run extensions-page node $W/extensions-page-probe.mjs --skip-server-build --output-dir=$E/extensions-page
run memory-search node $W/memory-search-probe.mjs --output-dir $E/memory-search
run model-routing-settings node $W/model-routing-settings-probe.mjs --skip-server-build --output-dir=$E/model-routing-settings
echo "## done $(date +%T)"; ls -d $C/autobyteus-server-ts/db 2>&1 | tail -1
