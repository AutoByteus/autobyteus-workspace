#!/bin/bash
# Round 17: MN-P with the tightened squeeze rule (wrapped text only): red on the pre-fix card, green on 35f360dedb.
set -u
R=/tmp/661-api/r16; C=$R/clone; L=$R/logs17; WT=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network
F=autobyteus-web/components/settings/nodes/PrivateNetworkCard.vue
cp $WT/autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs $C/autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs
E() { env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 "$@"; }
( cd $C && git show 426d1b06e8:$F > $F )
echo "## mutation (pre-fix card) $(date +%T)"; ( cd $C && E node autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs --output-dir=$R/r17/mn-mut ) > $L/mn-mutation.log 2>&1; echo "exit $?"; grep -E '\[probe\] MN-P (Pass|Fail)' $L/mn-mutation.log | cut -c1-900
( cd $C && git checkout -q -- $F && git diff --quiet -- $F && echo "card restored" )
echo "## tightened rule on 35f360dedb $(date +%T)"; ( cd $C && E node autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs --output-dir=$R/r17/mn2 ) > $L/mn2.log 2>&1; echo "exit $?"; grep -E '\[probe\] MN-[0-9P]+ (Pass|Fail)|probe:' $L/mn2.log | tr '\n' ' '
( cd $C && git checkout -q -- autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs ); echo; echo "## done $(date +%T)"
