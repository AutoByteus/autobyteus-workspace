#!/bin/bash
# autobyteus-808: the 739/752/770 live suites on the shared test engine, one at a time; each start and end goes to the
# progress log. The node image is this build's (node-image.sh); the skills worktree is the 808 one.
S=/private/tmp/ab808w/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/scripts
P=/private/tmp/ab808w/tickets/in-progress/autobyteus-808-share-any-folder/api-e2e-test-progress.md
EV=/private/tmp/ab808w/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e
IMG='autobyteus/chrome-vnc@sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247'
VAULT=/Users/normy/.autobyteus-test/vault
run() {
  NAME=$1
  echo "| $(date '+%Y-%m-%d %H:%M') | $NAME | Started | | suites.sh: $2 on the shared engine |" >> $P
  "$S/suite.sh" "$@"
  RESULT=$(grep -E "Tests +[0-9]" "$EV/$NAME/run.log" | tail -1)
  echo "| $(date '+%Y-%m-%d %H:%M') | $NAME | Completed | see run.log | $RESULT; $(tail -1 "$EV/$NAME/run.log") |" >> $P
}
run PLC tests/e2e/computers/plain-computer-live.e2e.test.ts
run MIG tests/e2e/computers/sandboxes-migration-live.e2e.test.ts
run RDC tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts
run CFA tests/e2e/applications/application-computers-live.e2e.test.ts
run CMP tests/e2e/computers/computer-live.e2e.test.ts AUTOBYTEUS_TEST_VAULT=$VAULT COMPUTER_LIVE_E2E_IMAGE=ab808/autobyteus-server:t1
run DSK tests/e2e/computers/computer-desktop-live.e2e.test.ts AUTOBYTEUS_TEST_VAULT=$VAULT COMPUTER_DESKTOP_LIVE_E2E_IMAGE=$IMG \
  COMPUTER_DESKTOP_LIVE_E2E_NODE_IMAGE=ab808/autobyteus-server:t1 \
  COMPUTER_DESKTOP_LIVE_E2E_SKILLS=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-skills \
  ANTIGRAVITY_CLI_COMMAND=/private/tmp/ab808w/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs
echo "suites done $(date)"
