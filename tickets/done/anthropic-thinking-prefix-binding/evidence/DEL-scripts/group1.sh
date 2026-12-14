#!/bin/bash
# Group 1 cheap gates on the integrated commit; one log per step, a status line per step.
unset NODE_ENV
D=/tmp/ab102-del
cd /home/autobyteus/workspace/.codex/worktrees/anthropic-thinking-prefix-binding
echo "head=$(git rev-parse HEAD)" > $D/status1.txt
step() { name=$1; shift; "$D/iso" "$D/run" "$name" "$@" >/dev/null 2>&1; echo "$name exit=$?" >> $D/status1.txt; }
step G1a-module-cycles-strict pnpm check:module-cycles
step G1b-server-typecheck pnpm -C autobyteus-server-ts typecheck
step G1c-web-typecheck pnpm -C autobyteus-web typecheck
step G1d-codegen-check pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/web-generated-graphql-current.test.ts --no-watch
step G1e-licensing python3 scripts/check_licensing.py
step G1f-hygiene python3 scripts/check_repository_artifact_hygiene.py
step G1g-test-catalog pnpm check:test-catalog
echo DONE >> $D/status1.txt
