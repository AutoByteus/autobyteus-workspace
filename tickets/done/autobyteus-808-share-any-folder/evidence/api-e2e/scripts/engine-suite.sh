#!/bin/bash
# usage: engine-suite.sh <NAME> <test file> [vitest args ...]: a suite whose built node installs the real Computer Engine
# (CEL, SKL); env -i, the package at the 808 extensions commit, the pinned and older files, the node images archive.
NAME=$1; FILE=$2; shift 2
EV=/private/tmp/ab808w/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/$NAME
P=/private/tmp/ab808w/tickets/in-progress/autobyteus-808-share-any-folder/api-e2e-test-progress.md
mkdir -p "$EV" /private/tmp/ab808t/home-$NAME
cd /private/tmp/ab808w
echo "| $(date '+%Y-%m-%d %H:%M') | $NAME | Started | | engine-suite.sh $FILE $* |" >> $P
echo "# $NAME: $FILE $*; $(date); env -i; package extensions a0eb4a5" > "$EV/run.log"
env -i PATH="$PATH" HOME=/private/tmp/ab808t/home-$NAME USER="$USER" LOGNAME="$LOGNAME" \
  TMPDIR=/private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T \
  RUN_COMPUTER_ENGINE_LIVE_E2E=1 \
  COMPUTER_ENGINE_LIVE_E2E_PACKAGE=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions/computer-engine \
  COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=/private/tmp/ab808d \
  COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGES=/private/tmp/ab808t/node-images.tar \
  COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_1=ab808/autobyteus-server:1.5.16-skl1 \
  COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_2=ab808/autobyteus-server:1.5.16-skl2 \
  COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR="$EV" \
  pnpm -C autobyteus-server-ts exec vitest run "$FILE" --no-watch "$@" >> "$EV/run.log" 2>&1
CODE=$?
echo "exit $CODE" >> "$EV/run.log"
echo "| $(date '+%Y-%m-%d %H:%M') | $NAME | Completed | see run.log | $(sed 's/\x1b\[[0-9;]*m//g' "$EV/run.log" | grep -aE 'Tests +[0-9]' | tail -1); exit $CODE |" >> $P
