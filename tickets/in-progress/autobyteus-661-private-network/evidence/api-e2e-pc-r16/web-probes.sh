#!/bin/bash
# Round 16 web probes (API-PC-08, API-PC-09). The probes run under env -i, so their servers inherit nothing.
set -u
R=/tmp/661-api/r16; C=$R/clone; W=$C/autobyteus-web; L=$R/logs; mkdir -p $L $R/pc08 $R/pc09
P="$PATH:/usr/sbin:/sbin"
E() { env -i PATH="$P" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 "$@"; }
echo "## pc08 $(date +%T)"; ( cd $C && E node autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs --output-dir=$R/pc08 ) > $L/pc08-remote-nodes.log 2>&1; echo "pc08 exit $?"; grep -E ' (Pass|Fail)' $L/pc08-remote-nodes.log | tail -12
echo "## phone bundle $(date +%T)"; ( cd $W && E pnpm build:mobile-web ) > $L/pc09-build-mobile.log 2>&1; echo "build:mobile-web exit $?"
echo "## pc09 $(date +%T)"; ( cd $C && E node autobyteus-web/tests/e2e/message-sender-probe.mjs --output-dir $R/pc09 ) > $L/pc09-message-sender.log 2>&1; echo "pc09 exit $?"; grep -E ' (Pass|Fail)' $L/pc09-message-sender.log | tail -12
echo "## done $(date +%T)"
