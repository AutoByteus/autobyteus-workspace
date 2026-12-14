#!/bin/bash
# pnpm shim for the codegen test, which spawns its own pnpm with HOME=<scratch>: point corepack at the real cache, offline.
export COREPACK_HOME=/root/.cache/node/corepack COREPACK_ENABLE_NETWORK=0
exec corepack pnpm "$@"
