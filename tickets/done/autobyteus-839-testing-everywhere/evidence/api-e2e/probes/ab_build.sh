#!/bin/bash
# Builds a scratch copy of AutoByteus (a clone under work/) for Lead Radar's real-node suites.
# usage: ab_build.sh <clone folder>   — install with the frozen lockfile from the machine's pnpm store, build the server.
S=/private/tmp/api839.6Qy2FV
AB="$1"
run() {
  "$S/scripts/clean-env.sh" env COREPACK_HOME=/Users/normy/.cache/node/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    npm_config_store_dir=/Users/normy/Library/pnpm/store ELECTRON_SKIP_BINARY_DOWNLOAD=1 "$@"
}
cd "$AB" || exit 2
echo "== $(git log --oneline -1 | cut -c1-90)"
echo "== corepack pnpm $(run corepack pnpm --version 2>&1 | tail -1)"
start=$(date +%s)
run corepack pnpm install --frozen-lockfile --prefer-offline > "$AB.install.log" 2>&1; echo "install exit $? after $(($(date +%s) - start))s"
tail -4 "$AB.install.log"
start=$(date +%s)
run corepack pnpm -C autobyteus-server-ts build > "$AB.build.log" 2>&1; echo "server build exit $? after $(($(date +%s) - start))s"
tail -4 "$AB.build.log"
ls -la autobyteus-server-ts/dist/app.js
