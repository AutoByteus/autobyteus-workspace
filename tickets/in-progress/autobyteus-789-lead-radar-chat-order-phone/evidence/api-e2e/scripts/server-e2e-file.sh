#!/bin/bash
# API/E2E autobyteus-789: one server E2E file under env -i (its own HOME and TMPDIR).
A=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e
cd "$A/autobyteus-server-ts"
H=/private/tmp/api789/srv/home; mkdir -p "$H" /private/tmp/api789/srv/tmp
echo "[server-e2e] $(date) commit $(git rev-parse --short HEAD) $*"
env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$H" TMPDIR=/private/tmp/api789/srv/tmp USER="$USER" LANG=en_US.UTF-8 \
  ./node_modules/.bin/vitest run "$@" --no-watch
rc=$?; echo "[server-e2e] exit $rc $(date)"; exit $rc
