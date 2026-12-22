#!/bin/bash
# autobyteus-916 API/E2E (API-06): repository gates after adding the durable test. Run from the worktree root.
echo "# Case file: API-06-gates.log"
echo "# Commit: $(git log --format='%h %s' -1) + the new test, evidence and follow-ups staged"
echo "# Env: macOS arm64, node $(node --version); $(date -u +%FT%TZ)"

run() {
  echo
  echo "== $*"
  "$@" 2>&1
  echo "exit=$?"
}

run pnpm check:test-catalog
run python3 scripts/check_licensing.py
run python3 scripts/check_repository_artifact_hygiene.py
run pnpm check:module-cycles --ticket
run pnpm -C autobyteus-server-ts typecheck
run pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/e2e-node-credential-paths.test.ts tests/architecture/others/tracked-imports.test.ts --no-watch
