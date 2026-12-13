#!/bin/sh
# Regenerates entry.mjs with the esbuild options of the devkit's backend builder in `dev` (inline source maps).
# Run from the repository root after `pnpm install`: sh autobyteus-server-ts/tests/fixtures/application-stack-report/build-entry.sh
set -e
fixture="autobyteus-server-ts/tests/fixtures/application-stack-report"
autobyteus-application-devkit/node_modules/.bin/esbuild "$fixture/src/index.ts" --bundle --platform=node --format=esm \
  --target=node22 --sourcemap=inline --legal-comments=none --external:'node:*' --outfile="$fixture/entry.mjs"
