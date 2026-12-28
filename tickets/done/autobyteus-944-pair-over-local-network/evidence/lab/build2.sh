#!/bin/bash
set -euo pipefail
cd ~/w/repo/autobyteus-web
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0 NODE_ENV=production AUTOBYTEUS_UPDATER_REPOSITORY=lab/lab
node build/dist/build.js --linux --arm64
cd .. && NODE_ENV=development pnpm -C autobyteus-server-ts build
ls autobyteus-web/electron-dist/
