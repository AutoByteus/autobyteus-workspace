#!/bin/bash
# V4-deps | b107081ab4 | macOS ARM64 2026-12-12 | isolated copy of existing IR-008 deps; no install
set -eu
W=/private/tmp/ab808w
D=/private/tmp/ab808t
B=$1
test "$PWD" = "$W"
test "$(git rev-parse --short=10 HEAD)" = b107081ab4
git -C "$B" diff --quiet b107081ab4 -- ':!tickets'
copy() {
  test -d "$B/$1" && test ! -L "$B/$1" && test ! -e "$1" && test ! -L "$1" || exit 5
  cp -cR "$B/$1" "$1"
  echo "isolated $1"
}
copy node_modules
for p in ts application-sdk-contracts application-backend-sdk agent-presentation-contracts collaboration-stream-contracts team-stream-contracts; do
  copy "autobyteus-$p/node_modules"
  if [ ! -e "autobyteus-$p/dist" ]; then copy "autobyteus-$p/dist"; fi
done
mkdir autobyteus-server-ts/node_modules
for d in "$B"/autobyteus-server-ts/node_modules/* "$B"/autobyteus-server-ts/node_modules/.bin; do
  cp -cR "$d" autobyteus-server-ts/node_modules/
done
for binary in tsc vitest; do
  sed -i '' "s|$B|$W|g" "autobyteus-server-ts/node_modules/.bin/$binary"
done
test ! -e autobyteus-server-ts/dist
mkdir -p "$D/corepack/v1/pnpm"
cp -cR "$HOME/.cache/node/corepack/v1/pnpm/10.28.2" "$D/corepack/v1/pnpm/"
cd autobyteus-server-ts
export HOME=$D/home-SKL TMPDIR=$D COREPACK_HOME=$D/corepack COREPACK_ENABLE_NETWORK=0 npm_config_offline=true npm_config_manage_package_manager_versions=false
node --input-type=module -e 'import {existsSync} from "node:fs"; for (const name of ["vitest","@prisma/client","tar","autobyteus-ts","@autobyteus/application-backend-sdk","@autobyteus/agent-presentation-contracts","@autobyteus/team-stream-contracts","@autobyteus/collaboration-stream-contracts","@autobyteus/application-sdk-contracts"]) { const f=new URL(import.meta.resolve(name)).pathname;if(!f.startsWith("/private/tmp/ab808w/")||!existsSync(f))throw Error(f);console.log(name,"resolved inside clone") }'
pnpm -v
pnpm exec tsc --version
pnpm exec vitest --version
