#!/bin/bash
set -euo pipefail
mkdir -p ~/w && cd ~/w
rm -rf repo && mkdir repo && tar -xzf /tmp/repo.tgz -C repo
cd repo
git init -q -b codex/av944-under-test && git config user.email lab@example.com && git config user.name lab
git add -A >/dev/null 2>&1 && git commit -q -m "lab copy of 5998a3e0bd without tickets"
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
pnpm -v
pnpm install --frozen-lockfile
pnpm -C autobyteus-web build:electron:linux:arm64
pnpm -C autobyteus-server-ts build
