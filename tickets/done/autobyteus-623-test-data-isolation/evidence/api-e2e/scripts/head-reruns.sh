#!/bin/bash
set -u
R=/tmp/623-api; C=$R/clone; L=$R/logs; E=$R/ev; W=autobyteus-web/tests/e2e
P="$PATH:/usr/sbin:/sbin"
run() { name=$1; shift; echo "## $name $(date +%T) load: $(uptime | sed 's/.*averages: //')"; ( cd $C && env -i PATH="$P" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright PLAYWRIGHT_CHROME_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "$@" ) > $L/probe-$name.log 2>&1; x=$?; sed -i '' 's/\x1b\[[0-9;]*m//g' $L/probe-$name.log; echo "$name exit $x"; grep -iE '^(Pass|Fail) [A-Z]+-[0-9]+|^[A-Z]{2,4}-[0-9]+ (Pass|Fail)|probe: (Pass|Fail)|Result: (Pass|Fail)|result (Pass|Fail)' $L/probe-$name.log | cut -c1-220 | tail -12; }
run extensions-page node $W/extensions-page-probe.mjs --extensions-repo=$R/extensions --skip-server-build --output-dir=$E/extensions-page
run lrl-001-alone node $W/delegated-launch-defaults-probe.mjs --cases LRL-001 --output-dir $E/lrl-001-alone
echo "## done $(date +%T)"
