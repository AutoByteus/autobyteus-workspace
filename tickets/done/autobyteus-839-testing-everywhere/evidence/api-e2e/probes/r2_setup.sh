#!/bin/bash
# Round 2 setup: fresh clones of the two changed repositories at their round 2 heads, and the builds Lead Radar's
# real-node suites take. One build at a time. usage: r2_setup.sh <scratch folder>
S="$1"
C="$S/scripts/clean-env.sh"
T=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere
P="$T/api-e2e-test-progress.md"
SUPER=/Users/normy/autobyteus_org/autobyteus-workspace-superrepo
LRSRC=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-lead-radar
WEBSRC=/Users/normy/autobyteus_org/autobyteus-com-workspace-worktrees/autobyteus-839-testing
step() { # step <name> <command...>
  local name="$1"; shift; local start; start=$(date +%s)
  "$@" > "$S/logs/setup-$name.log" 2>&1; local code=$?
  echo "$name: exit $code after $(($(date +%s) - start))s"
  [ "$code" = 0 ] || { tail -15 "$S/logs/setup-$name.log"; "$S/scripts/progress-row.sh" "$P" SETUP-R2 Completed Fail "$name exit $code"; exit 1; }
}
pn() { "$C" env COREPACK_HOME=/Users/normy/.cache/node/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
  npm_config_store_dir=/Users/normy/Library/pnpm/store ELECTRON_SKIP_BINARY_DOWNLOAD=1 corepack pnpm "$@"; }
clone() { git clone -q --no-local "$1" "$2" && git -C "$2" checkout -q --detach "$3"; }
"$S/scripts/progress-row.sh" "$P" SETUP-R2 Started "" "scratch clones and builds under $S"
step clone-lr clone "$LRSRC" "$S/work/lr" 4e1d1e6
step clone-web clone "$WEBSRC" "$S/work/web" 634860b
step clone-lr110 clone "$LRSRC" "$S/work/lr110" bbf2ced
step clone-ab git clone -q --shared --no-checkout "$SUPER" "$S/work/ab"
step checkout-ab git -C "$S/work/ab" checkout -q --detach 1471c10a08
step clone-ab-base git clone -q --shared --no-checkout "$SUPER" "$S/work/ab-base"
step checkout-ab-base git -C "$S/work/ab-base" checkout -q --detach c76435dee5
for d in ab ab-base; do
  cd "$S/work/$d" || exit 1
  step "$d-install" pn install --frozen-lockfile --prefer-offline
  step "$d-server-build" pn -C autobyteus-server-ts build
done
cd "$S/work/ab" && step ab-mobile-build pn -C autobyteus-web build:mobile-web
for d in lr lr110; do
  cd "$S/work/$d" || exit 1
  step "$d-npm-ci" "$C" npm ci --include=dev --no-audit --no-fund
  step "$d-build" "$C" npm run build
  step "$d-package-release" "$C" env COPYFILE_DISABLE=1 npm run package:release
done
cd "$S/work/web" || exit 1
step web-yarn-install "$C" yarn install --frozen-lockfile
step web-nuxt-prepare "$C" npx nuxt prepare
ls "$S/work/lr/release" "$S/work/lr110/release"; ls "$S/work/ab/autobyteus-web/dist/public/index.html" "$S/work/ab/autobyteus-server-ts/dist/app.js" "$S/work/ab-base/autobyteus-server-ts/dist/app.js"
"$S/scripts/progress-row.sh" "$P" SETUP-R2 Completed Pass "LR 4e1d1e6 and 1.1.0 (bbf2ced), web 634860b, AutoByteus 1471c10a08 and c76435dee5, all built"
