#!/bin/bash
set -u
R=/tmp/623-api; C=$R/clone; L=$R/logs; E=$R/ev
P="$PATH:/usr/sbin:/sbin"
run() { name=$1; shift; echo "## $name $(date +%T) load: $(uptime | sed 's/.*averages: //')"; ( cd $C/autobyteus-web && env -i PATH="$P" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright "$@" ) > $L/$name.log 2>&1; x=$?; sed -i '' 's/\x1b\[[0-9;]*m//g' $L/$name.log; echo "$name exit $x"; grep -iE '(E2E|PKG|ISO|IAL)-?[A-Z0-9-]* .*(pass|fail)|result|PASS|FAIL' $L/$name.log | cut -c1-220 | tail -14; }
run electron-isolation node tests/e2e/electron-launch-profile-probe.mjs --skip-build --output-dir=$E/electron-isolation
echo "## done $(date +%T)"; pgrep -fl 'electron-dist/mac-arm64/AutoByteus.app' | wc -l
