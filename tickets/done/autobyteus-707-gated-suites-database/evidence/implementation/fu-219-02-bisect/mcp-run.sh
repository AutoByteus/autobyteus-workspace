#!/bin/bash
# autobyteus-707: the two MCP suites under one fixed env -i command (no test vault, temp HOME). $1 = worktree, $2 = label.
cd "$1/autobyteus-server-ts" || exit 1
H="$(cd "$(mktemp -d)" && pwd -P)"
env -i PATH="$PATH" HOME="$H" TMPDIR="${TMPDIR:-/tmp}" LANG=en_US.UTF-8 RUN_AGY_FAILURE_E2E=1 \
  ANTIGRAVITY_CLI_COMMAND="$PWD/tests/fixtures/agy-failure-cli.mjs" \
  pnpm exec vitest run tests/e2e/runtime/mcp-http-auth-agent-tool-call.e2e.test.ts tests/e2e/runtime/mcp-runtime-tool-matrix.e2e.test.ts \
  2>&1 | sed $'s/\x1b\\[[0-9;]*m//g' > "/tmp/707-logs/sd/mcp-$2.log"
echo "$2 $(git -C "$1" rev-parse --short HEAD)"; grep -E "^ (Test Files|     Tests)" "/tmp/707-logs/sd/mcp-$2.log"; grep -m1 -E "SECRET_VAULT_UNAVAILABLE" "/tmp/707-logs/sd/mcp-$2.log"
