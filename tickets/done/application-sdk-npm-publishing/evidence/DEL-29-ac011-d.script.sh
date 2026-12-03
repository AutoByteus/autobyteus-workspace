#!/usr/bin/env bash
# DEL-29 part D: what pnpm 10 and pnpm 11 do with the fresh 0.1.1 versions (minimumReleaseAge). Usage: ac011-d.sh <scratch-root>
set -u
root="$1"
export HOME="$root/home" npm_config_userconfig="$root/npmrc" npm_config_cache="$root/npm-cache" npm_config_update_notifier=false
mkdir -p "$root/work-pm2" && cd "$root/work-pm2" || exit 2
echo "$(date -u +%T) cwd $PWD; inside a git checkout? $(git rev-parse --is-inside-work-tree 2>&1 | head -1); registry $(npm config get registry)"
for v in 10.28.2 11.29.0; do
  id="app-q${v%%.*}"
  echo; echo "=== pnpm $v: create a starter with the published devkit, then the first pnpm install"
  npx --yes --package @autobyteus/application-devkit autobyteus-app create "$id" --id "$id" --name "App $id" 2>&1 | grep -v '^npm notice'
  cd "$id" || exit 2
  echo "--- pnpm-workspace.yaml before the install:"; grep -v '^#' pnpm-workspace.yaml
  echo "--- npx pnpm@$v install"
  npx --yes "pnpm@$v" install 2>&1 | grep -v '^npm notice' | tail -14; echo "exit ${PIPESTATUS[0]}"
  echo "--- pnpm-workspace.yaml after the install:"; grep -v '^#' pnpm-workspace.yaml
  echo "--- installed @autobyteus versions:"; for p in node_modules/@autobyteus/*; do node -e 'const p=require(process.argv[1]+"/package.json");console.log(p.name+"@"+p.version)' "$PWD/$p"; done
  cd ..
done
echo "$(date -u +%T) done"
