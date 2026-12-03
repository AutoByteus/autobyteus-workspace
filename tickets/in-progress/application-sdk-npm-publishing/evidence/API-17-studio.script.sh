#!/usr/bin/env bash
# API-17 (AC-006): `dev --host studio` against a running, test-owned AutoByteus node (the extracted released beta.7 server).
set -uo pipefail
source /root/.autobyteus-e2e/ab45-api/scripts/lib.sh
export HOME=$W/final/home
NODE_DIR=$W/final/studio-node; URL=http://127.0.0.1:18990
CRED_FILE=$NODE_DIR/credential.secret; CRED=$(cat $CRED_FILE)
gql() { curl -s -m 15 -X POST -H 'content-type: application/json' -H "authorization: Bearer $CRED" -d "$1" $URL/graphql; }
P=$W/final/p17; rm -rf $P; cd $W/final
npx --yes --package @autobyteus/application-devkit autobyteus-app create p17 --id p17 --name "P17 Studio" 2>&1 | grep -v "^npm notice"
cd $P && npm install --no-audit --no-fund 2>&1 | tail -1
DEVKIT=$P/node_modules/@autobyteus/application-devkit/dist/cli.js
echo "node under test: pid $(cat $NODE_DIR/node.pid), $URL, extracted beta.7 server in Electron Node, launch credential in a 0600 file (never printed); the production AutoByteus on port 8000 is not used"
echo "studio files identical to the base: $(cd /home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing && git diff --stat origin/personal...HEAD -- autobyteus-application-devkit/src/development/studio-application-client.ts autobyteus-application-devkit/src/development/studio-development-session.ts | wc -l) changed files (0 = byte-identical)"
echo "applications enabled on the node: $(gql '{"query":"{ listApplications { id } }"}' | cut -c1-120)"

echo; echo "=== (a) as a developer's terminal would run it: no credential ($(now))"
out=$(timeout 60 node $DEVKIT dev --host studio --studio-url $URL 2>&1); echo "$out" | head -5 | cut -c1-250; echo "exit ${PIPESTATUS[0]:-?}"

echo; echo "=== (b) with the node's credential attached below the devkit (preload; the way tests reach their own nodes) ($(now))"
LOG=$W/final/api17-dev-studio.log; rm -f $LOG
setsid env AB45_CREDENTIAL_FILE=$CRED_FILE bash -c "node --import $W/scripts/attach-owner-credential.mjs $DEVKIT dev --host studio --studio-url $URL > $LOG 2>&1; echo \"[wrapper] dev --host studio ended with exit code \$?\" >> $LOG" &
sleep 0.3; wait_for $LOG "Studio package ready|ended with exit code" 120
cat $LOG | cut -c1-220 | head -6
PGID=$(ps -eo pid,pgid,args | grep -E "[a]ttach-owner-credential.mjs .*dev --host studio" | awk '{print $2}' | head -1)
echo "-- the package the node holds now:"
gql '{"query":"{ applicationPackages { packageId } listApplications { id localApplicationId packageId } }"}' | cut -c1-400
echo "-- a source edit rebuilds and asks the node to reload"
sed -i 's|<h1>${escapeHtml(runtimeBootstrap.application.name)}</h1>|<h1>${escapeHtml(runtimeBootstrap.application.name)} STUDIO-EDIT</h1>|' src/frontend/app.ts
for _ in $(seq 1 90); do [ "$(grep -c 'Studio package ready' $LOG)" -ge 2 ] && break; sleep 0.5; done
grep -E "Application source changed|Studio package|reload complete" $LOG | cut -c1-200
echo "package files on disk carry the edit: $(grep -c STUDIO-EDIT $P/dist/importable-package/applications/p17/ui/app.js) line(s)"
echo "-- terminal close (SIGHUP to the group: the shared shutdown helper now handles SIGHUP): ($(now))"
kill -HUP -- -$PGID; wait_for $LOG "\[wrapper\]" 40; grep "\[wrapper\]" $LOG
echo "devkit processes left: $(ps -eo args | grep -cE '[a]ttach-owner-credential.mjs .*dev --host studio')"
echo "-- the node is untouched by the devkit's end (still answers): $(gql '{"query":"{ __typename }"}')"
