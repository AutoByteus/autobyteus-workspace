#!/bin/bash
# usage: suite.sh <CASE-PREFIX> <test file> [extra VAR=value ...]; one suite at a time on the shared test engine.
NAME=$1; FILE=$2; shift 2
EV=/private/tmp/ab770w/tickets/in-progress/autobyteus-770-computers-without-docker/evidence/api-e2e/$NAME
mkdir -p "$EV" /private/tmp/ab770t/home-$NAME
IMG='autobyteus/chrome-vnc@sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247'
cd /private/tmp/ab770w
echo "# $NAME: $FILE; $(date); env -i, shared test engine /private/tmp/ab770e; extra: $*" > "$EV/run.log"
env -i PATH="$PATH" HOME=/private/tmp/ab770t/home-$NAME USER="$USER" LOGNAME="$LOGNAME" TMPDIR=/private/tmp/ab770t \
  RUN_COMPUTER_LIVE_E2E=1 \
  COMPUTER_LIVE_E2E_DOCKER_HOST=unix:///private/tmp/ab770e/vm/c/sock/docker.sock \
  COMPUTER_LIVE_E2E_DOCKER_COMMAND=/private/tmp/ab770e/data/docker/docker \
  COMPUTER_LIVE_E2E_DOCKER_CONFIG=/private/tmp/ab770e/data/docker-config \
  PLAIN_COMPUTER_LIVE_E2E_IMAGE="$IMG" PLAIN_COMPUTER_LIVE_E2E_EVIDENCE_DIR="$EV" \
  REMOVE_DOCKER_DESKTOP_COMPUTERS_LIVE_E2E_IMAGE="$IMG" REMOVE_DOCKER_DESKTOP_COMPUTERS_LIVE_E2E_EVIDENCE_DIR="$EV" \
  SANDBOXES_MIGRATION_LIVE_E2E_IMAGE="$IMG" SANDBOXES_MIGRATION_LIVE_E2E_EVIDENCE_DIR="$EV" \
  COMPUTER_LIVE_E2E_EVIDENCE_DIR="$EV" COMPUTER_DESKTOP_LIVE_E2E_EVIDENCE_DIR="$EV" APPLICATION_COMPUTERS_LIVE_EVIDENCE_DIR="$EV" \
  "$@" \
  pnpm -C autobyteus-server-ts exec vitest run "$FILE" --no-watch >> "$EV/run.log" 2>&1
echo "exit $?" >> "$EV/run.log"
