#!/bin/bash
# Classify the head's probe failures: the same probes on the base fb5ee68322 (a fresh clone), one at a time.
set -u
R=/tmp/623-api; WT=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation; B=$R/base; L=$R/logs; E=$R/ev-base; W=autobyteus-web/tests/e2e
P="$PATH:/usr/sbin:/sbin"
EB() { env -i PATH="$P" HOME="$HOME" USER="$USER" TMPDIR="$TMPDIR" LANG=en_US.UTF-8 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$@"; }
run() { dir=$1; name=$2; shift 2; echo "## $name $(date +%T) load: $(uptime | sed 's/.*averages: //')"; ( cd $dir && env -i PATH="$P" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright PLAYWRIGHT_CHROME_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "$@" ) > $L/$name.log 2>&1; x=$?; sed -i '' 's/\x1b\[[0-9;]*m//g' $L/$name.log; echo "$name exit $x"; grep -iE '^(Pass|Fail) [A-Z]+-[0-9]+|^[A-Z]{2,4}-[0-9]+ (Pass|Fail)|probe: (Pass|Fail)|Result: (Pass|Fail)|result (Pass|Fail)|Test Files  ' $L/$name.log | cut -c1-200 | tail -12; }
run $R/clone head-extensions-page node $W/extensions-page-probe.mjs --extensions-repo=$R/extensions --skip-server-build --output-dir=$R/ev/extensions-page-2
echo "## base setup $(date +%T)"; rm -rf $B && git clone -q --no-local $WT $B && git -C $B checkout -q fb5ee68322 && git -C $B log --oneline -1
( cd $B && EB pnpm install --frozen-lockfile && cd autobyteus-server-ts && EB pnpm prepare:source && EB pnpm build && EB pnpm test:integration:prepare && cd ../autobyteus-web && EB pnpm exec nuxi prepare ) > $L/base-setup.log 2>&1; echo "base setup exit $?"
mkdir -p $E; KEPT=$R/kept-blocked-base; rm -rf $KEPT; mkdir -p $KEPT
run $B base-blocked-prereq bash -c "cd autobyteus-server-ts && TEAM_RUN_V1_KEEP_BLOCKED=$KEPT node_modules/.bin/vitest run --no-watch --maxWorkers=2 tests/e2e/app-data-migrations/team-run-v1-production-upgrade.e2e.test.ts -t \"keeps the server healthy\""
run $B base-blocked-team-root-reason node $W/blocked-team-root-reason-probe.mjs --kept $KEPT --output-dir=$E/blocked-team-root-reason
run $B base-agent-runtimes-settings node $W/agent-runtimes-settings-probe.mjs --skip-server-build --output-dir=$E/agent-runtimes-settings
run $B base-model-routing-settings node $W/model-routing-settings-probe.mjs --skip-server-build --output-dir=$E/model-routing-settings
echo "## done $(date +%T)"
