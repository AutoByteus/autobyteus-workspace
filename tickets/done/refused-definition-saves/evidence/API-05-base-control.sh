#!/usr/bin/env bash
# Runs the e2e file with the three changed source files as on the base commit, then restores them.
# Run from autobyteus-server-ts on a tree where those three files are committed and unmodified.
set -u
FILES=(src/collaboration-definition-admission/providers/definition-package-transaction.ts
       src/agent-org-definition/services/agent-org-definition-service.ts
       src/agent-team-definition/services/agent-team-definition-service.ts)
git diff --quiet HEAD -- "${FILES[@]}" || { echo "source files are not clean; refusing"; exit 2; }
trap 'git checkout HEAD -- "${FILES[@]}"' EXIT
for f in "${FILES[@]}"; do git show "1afe212b18:autobyteus-server-ts/$f" > "$f"; done
env -i PATH=/root/.local/bin:/tmp/pnpmbin:/usr/local/bin:/usr/bin:/bin HOME=/var/tmp/api158/home-head TMPDIR=/var/tmp/api158/tmp COREPACK_HOME=/root/.cache/node/corepack COREPACK_ENABLE_NETWORK=0 \
  pnpm exec vitest run tests/e2e/agent-team-definitions/agent-team-definitions-graphql.e2e.test.ts --reporter=verbose
