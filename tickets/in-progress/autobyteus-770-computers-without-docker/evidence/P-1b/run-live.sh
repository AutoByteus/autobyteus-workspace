#!/bin/bash
# autobyteus-770 P-1b: 739's live computer tests at v1.5.16-beta.3, every docker call to the Lima engine (shim first in PATH).
cd /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-p1b
E=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-computers-without-docker/tickets/in-progress/autobyteus-770-computers-without-docker/evidence/P-1b
mkdir -p $E/plain $E/live $E/desktop
P=/private/tmp/ab770lima/shim:$PATH
base="autobyteus/chrome-vnc@sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247"
node_img="autobyteus/autobyteus-server:1.5.16-beta.3"
run() { name=$1; shift; t=$(date +%s); echo "== $name start $(date -u +%T) load $(uptime | sed 's/.*averages: //')"; env -i PATH="$P" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR=/private/tmp/ab770t "$@" > $E/$name.log 2>&1; echo "== $name exit $? s $(( $(date +%s)-t ))"; grep -E '✓|×|Tests |FAIL|passed|failed|skipped' $E/$name.log | tail -25; }
run plain RUN_COMPUTER_LIVE_E2E=1 PLAIN_COMPUTER_LIVE_E2E_IMAGE=$base PLAIN_COMPUTER_LIVE_E2E_EVIDENCE_DIR=$E/plain \
  pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/plain-computer-live.e2e.test.ts --no-watch
run live AUTOBYTEUS_TEST_VAULT=$HOME/.autobyteus-test/vault RUN_COMPUTER_LIVE_E2E=1 COMPUTER_LIVE_E2E_IMAGE=$node_img COMPUTER_LIVE_E2E_EVIDENCE_DIR=$E/live \
  pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-live.e2e.test.ts --no-watch
run desktop AUTOBYTEUS_TEST_VAULT=$HOME/.autobyteus-test/vault RUN_COMPUTER_LIVE_E2E=1 COMPUTER_DESKTOP_LIVE_E2E_IMAGE=$base COMPUTER_DESKTOP_LIVE_E2E_NODE_IMAGE=$node_img \
  COMPUTER_DESKTOP_LIVE_E2E_SKILLS=/Users/normy/autobyteus_org/autobyteus-skills ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs COMPUTER_DESKTOP_LIVE_E2E_EVIDENCE_DIR=$E/desktop \
  pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-desktop-live.e2e.test.ts --no-watch
echo "== containers left with the computer label: $(PATH=$P docker ps -aq --filter label=autobyteus.computer | wc -l | tr -d ' ')"
