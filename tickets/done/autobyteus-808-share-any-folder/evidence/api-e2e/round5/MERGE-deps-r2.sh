#!/bin/bash
# MERGE-deps-r2 | 38db0eeebc | macOS ARM64 2026-12-12 | bash MERGE-deps-r2.sh; command and environment in MERGE-deps-r2.log
# API-REV-005; no installs. Copies of existing IMP-67/web dependencies inside test tree only.
set -eu
W=/private/tmp/ab808w
D=/private/tmp/ab808t
B=$1
test "$PWD" = "$W"
test "$(git rev-parse --short=10 HEAD)" = 38db0eeebc
git -C "$B" diff --quiet 38db0eeebc HEAD -- ':!tickets'
copy() {
  test -d "$B/$1" && test ! -L "$B/$1" && test ! -e "$1" && test ! -L "$1" || exit 5
  cp -cR "$B/$1" "$1"
  echo "isolated $1"
}
test -d node_modules/.pnpm
test -x autobyteus-web/node_modules/.bin/nuxi
test -d autobyteus-agent-presentation-contracts/node_modules
for p in application-sdk-contracts application-frontend-sdk collaboration-stream-contracts team-stream-contracts; do
  copy "autobyteus-$p/node_modules"
done
for p in application-sdk-contracts application-frontend-sdk; do
  copy "autobyteus-$p/dist"
done
for p in agent-presentation-contracts collaboration-stream-contracts team-stream-contracts; do
  git ls-files --error-unmatch "autobyteus-$p/dist" >/dev/null
  git diff --exit-code 38db0eeebc -- "autobyteus-$p/dist"
  echo "retained reviewed dist $p"
done
# pnpm-generated launcher uses absolute NODE_PATH; rebase the local copy, not the originals.
sed -i '' "s|$B|$W|g" autobyteus-web/node_modules/.bin/nuxi
mkdir -p "$D/corepack/v1/pnpm"
cp -cR "$HOME/.cache/node/corepack/v1/pnpm/10.28.2" "$D/corepack/v1/pnpm/"
cd autobyteus-web
export HOME=$D/panel-home TMPDIR=$D/panel-tmp COREPACK_HOME=$D/corepack COREPACK_ENABLE_NETWORK=0 npm_config_offline=true NUXT_TELEMETRY_DISABLED=1
node --input-type=module -e 'import {existsSync} from "node:fs"; for (const name of ["nuxt","ws","playwright-core","@autobyteus/application-frontend-sdk","@autobyteus/agent-presentation-contracts","@autobyteus/team-stream-contracts","@autobyteus/collaboration-stream-contracts","@autobyteus/application-sdk-contracts"]) { const f=new URL(import.meta.resolve(name)).pathname;if(!f.startsWith("/private/tmp/ab808w/")||!existsSync(f))throw Error(f);console.log(name,"resolved inside clone") }'
pnpm -v
pnpm exec nuxi --version
