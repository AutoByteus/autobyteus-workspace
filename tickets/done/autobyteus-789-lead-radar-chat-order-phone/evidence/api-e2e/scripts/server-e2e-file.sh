#!/bin/bash
# API/E2E autobyteus-789: one server E2E file under env -i (its own HOME and TMPDIR).
A=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e
cd "$A/autobyteus-server-ts"
V="$HOME/.autobyteus-test/vault"  # the test vault selector only (AGENTS.md); keys never read here
H=/private/tmp/api789/srv/home; mkdir -p "$H" /private/tmp/api789/srv/tmp
echo "[server-e2e] $(date) commit $(git rev-parse --short HEAD) $*"
env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$H" TMPDIR=/private/tmp/api789/srv/tmp USER="$USER" LANG=en_US.UTF-8 \
  ${RUN_CODEX_E2E:+RUN_CODEX_E2E=1} ${RUN_CLAUDE_E2E:+RUN_CLAUDE_E2E=1 AUTOBYTEUS_TEST_VAULT=$V} ./node_modules/.bin/vitest run "$@" --no-watch
rc=$?; echo "[server-e2e] exit $rc $(date)"; exit $rc
