#!/bin/bash
# Builds the web app's mobile bundle (what the phone suite's gate looks for), then runs the whole page folder again.
S=/private/tmp/api839.6Qy2FV
T=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere
cd "$S/work/ab" || exit 2
start=$(date +%s)
"$S/scripts/clean-env.sh" env COREPACK_HOME=/Users/normy/.cache/node/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
  npm_config_store_dir=/Users/normy/Library/pnpm/store corepack pnpm -C autobyteus-web build:mobile-web > "$S/logs/e09-mobile-build.log" 2>&1
code=$?
printf '\n## build:mobile-web in the scratch AutoByteus: exit %s after %ss\n' "$code" "$(($(date +%s) - start))" >> "$T/evidence/api-e2e/E-09-real-node.txt"
ls -la autobyteus-web/dist/public/index.html || exit 1
cp "$S/logs/e09-page.log" "$S/logs/e09-page-no-bundle.log"
printf '\n## With the mobile bundle built (needed by the phone suite; TESTING.md does not say so):\n' >> "$T/evidence/api-e2e/E-09-real-node.txt"
bash "$S/scripts/e09_leadradar.sh" page web
