#!/bin/sh
# Linux proof of autobyteus-1050 in the released server image, with the container rights our Docker launcher gives.
# The checkout lies in a folder of projects under the home folder that has a node_modules and a workspace file of its own.
set -e
org=/root/org
checkout=$org/worktrees/one
mkdir -p "$org/private-project" "$org/node_modules" /root/.autobyteus/server-data "$checkout"
printf 'packages: []\n' > "$org/pnpm-workspace.yaml"
echo private > "$org/private-project/f"
echo private > /root/.autobyteus/server-data/f
cp -a /src/. "$checkout/"
cd "$checkout"
echo "system: $(uname -srm), uid $(id -u), $(bwrap --version), node $(node -v)"
echo "lsof: $(command -v lsof || echo none)"
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
corepack enable
corepack prepare pnpm@10.28.2 --activate >/dev/null 2>&1
echo "pnpm $(pnpm -v)"
pnpm install --frozen-lockfile > /tmp/install.log 2>&1 || { tail -30 /tmp/install.log; exit 1; }
pnpm -C autobyteus-server-ts build > /tmp/build.log 2>&1 || { tail -30 /tmp/build.log; exit 1; }
echo "installed and built"
set +e
cd autobyteus-server-ts
pnpm exec vitest run tests/unit/evaluation-instances tests/unit/agent-tools/evaluation-instances --no-watch --maxWorkers=2
echo "unit exit $?"
pnpm exec vitest run tests/e2e/evaluation-instances --no-watch --maxWorkers=1
echo "e2e exit $?"
node /join/real-home-join.mjs "$checkout/autobyteus-server-ts" "$(node -p process.execPath)" no \
  "$org" "$org/private-project" "$org/private-project/f" /root/.autobyteus/server-data/f
echo "join exit $?"
