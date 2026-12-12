#!/bin/bash
# API-02: the web unit/component suite (TESTING.md: autobyteus-web changed), two workers, under env -i.
A=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e
H=/private/tmp/api789/web/home; mkdir -p "$H" /private/tmp/api789/web/tmp
cd "$A"; echo "[api-02] $(date) commit $(git rev-parse --short HEAD)"
env -i PATH="$PATH" HOME="$H" TMPDIR=/private/tmp/api789/web/tmp LANG=en_US.UTF-8 pnpm -C autobyteus-web test:nuxt -- --maxWorkers=2
rc=$?; echo "[api-02] exit $rc $(date)"; exit $rc
