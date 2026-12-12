#!/bin/bash
# API-07 DR-003: one fresh Lead Radar checkout, beta.7 server + web from the release worktree.
# Usage: bash .../api-07-dr003.sh build <new-folder> [<LR checkout>]
#        bash .../api-07-dr003.sh ui <folder> [<built beta.7 worktree>]
set -euo pipefail
op=$1; root=$2
case "$root" in /*) ;; *) echo "Use an absolute scratch path"; exit 1;; esac
cache="$HOME/Library/Caches/ms-playwright"
core="$HOME/.cache/node/corepack"
auth="$HOME/.codex/auth.json"
base=(env -i PATH="$PATH" HOME="$root/home" TMPDIR="$root/tmp" LANG=en_US.UTF-8 COREPACK_HOME="$core")
if [[ "$op" = build ]]; then
  src=${3:-/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-api-e2e}
  mkdir -m 700 "$root"
  mkdir "$root"/{home,tmp}
  git clone -q --no-local --depth 1 "$src" "$root/lr"
fi
cd "$root/lr"
echo "API-07 DR-003 $op $(date) $(uname -sm) Node $(node -v) LR $(git rev-parse HEAD) isolated env"
git diff --stat
if [[ "$op" = build ]]; then
  "${base[@]}" npm ci --include=dev
  "${base[@]}" npm run typecheck
  "${base[@]}" npm test -- --maxWorkers=2
  "${base[@]}" npm run build
  "${base[@]}" npm run validate -- --target package
  "${base[@]}" COPYFILE_DISABLE=1 npm run package:release
  "${base[@]}" scripts/check_secrets.sh
  "${base[@]}" npm ls @autobyteus/application-frontend-sdk @autobyteus/application-devkit @autobyteus/application-backend-sdk @autobyteus/application-sdk-contracts
  (cd release; shasum -c lead-radar-1.2.0.tar.gz.sha256; shasum -a 256 lead-radar-1.2.0.tar.gz)
elif [[ "$op" = ui ]]; then
  ab=${3:-/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-finalize}
  test -f "$ab/autobyteus-server-ts/dist/app.js"
  test -d "$ab/autobyteus-web/node_modules"
  file="$PWD/release/lead-radar-1.2.0.tar.gz"
  shasum -a 256 "$file"
  echo "beta.7, $ab; no shots, local scripted model and search stand-in; npx vitest run tests/e2e/lead-radar.ui.e2e.test.ts --no-watch --no-file-parallelism --reporter=verbose"
  "${base[@]}" PLAYWRIGHT_BROWSERS_PATH="$cache" LEAD_RADAR_E2E_CODEX_AUTH="$auth" RUN_LEAD_RADAR_E2E=1 \
    AUTOBYTEUS_SERVER_DIR="$ab/autobyteus-server-ts" AUTOBYTEUS_WEB_DIR="$ab/autobyteus-web" LEAD_RADAR_RELEASE_FILE="$file" \
    npx vitest run tests/e2e/lead-radar.ui.e2e.test.ts --no-watch --no-file-parallelism --reporter=verbose
else
  exit 2
fi
echo "exit 0 $(date)"
