#!/bin/bash
set -uo pipefail
. <scratch>/env.sh
run g1-server-typecheck $W/autobyteus-server-ts E pnpm typecheck
run g1-web-typecheck $W/autobyteus-web E pnpm typecheck
run g1-web-codegen-check $W/autobyteus-web E pnpm codegen:check
run g1-server-architecture $W/autobyteus-server-ts E node_modules/.bin/vitest run --no-watch --maxWorkers=2 tests/architecture
echo group1 done
