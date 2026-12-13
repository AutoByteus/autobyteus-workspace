#!/bin/bash
# MERGE-deps-r3 | 38db0eeebc | macOS ARM64 2026-12-12 | bash MERGE-deps-r3.sh; command and environment in MERGE-deps-r3.log
# API-REV-005; no installs. Copies of existing IMP-67/web dependencies inside test tree only.
set -eu
W=/private/tmp/ab808w
D=/private/tmp/ab808t
B=$1
test "$PWD" = "$W"
test "$(git rev-parse --short=10 HEAD)" = 38db0eeebc
git -C "$B" diff --quiet 38db0eeebc HEAD -- ':!tickets'
test ! -e "$D/corepack/v1/pnpm/10.28.1"
cp -cR "$HOME/.cache/node/corepack/v1/pnpm/10.28.1" "$D/corepack/v1/pnpm/"
cd autobyteus-web
export HOME=$D/panel-home TMPDIR=$D/panel-tmp COREPACK_HOME=$D/corepack COREPACK_ENABLE_NETWORK=0 npm_config_offline=true npm_config_manage_package_manager_versions=false NUXT_TELEMETRY_DISABLED=1
node --input-type=module -e 'import {existsSync} from "node:fs"; for (const name of ["nuxt","ws","playwright-core","@autobyteus/application-frontend-sdk","@autobyteus/agent-presentation-contracts","@autobyteus/team-stream-contracts","@autobyteus/collaboration-stream-contracts","@autobyteus/application-sdk-contracts"]) { const f=new URL(import.meta.resolve(name)).pathname;if(!f.startsWith("/private/tmp/ab808w/")||!existsSync(f))throw Error(f);console.log(name,"resolved inside clone") }'
pnpm -v
pnpm exec nuxi --version
