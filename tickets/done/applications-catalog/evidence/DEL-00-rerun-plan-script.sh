#!/bin/bash
# autobyteus-46 delivery: rerun plan after merging origin/personal (d05a365fff) into the ticket branch (merge commit e1434a8883).
# Serial; one log per step in /tmp/a46-rerun/logs; marker /tmp/a46-rerun/done at the end.
WT=/home/autobyteus/workspace/.codex/worktrees/applications-catalog
L=/tmp/a46-rerun/logs
export PATH=/tmp/a46-bin:/usr/local/bin:/usr/bin:/bin
rm -f /tmp/a46-rerun/done /tmp/a46-rerun/summary.txt
cd "$WT" || exit 1
step() { # name, command...
  local n="$1"; shift
  echo "### START $n $(date -u +%H:%M:%SZ)" >> /tmp/a46-rerun/summary.txt
  echo "command: $*" > "$L/$n.log"; echo "commit: $(git rev-parse --short HEAD)" >> "$L/$n.log"; echo "date: $(date -u +%FT%TZ)" >> "$L/$n.log"; echo "----" >> "$L/$n.log"
  bash -c "$*" >> "$L/$n.log" 2>&1
  local rc=$?
  echo "exit=$rc" >> "$L/$n.log"
  echo "### END   $n exit=$rc $(date -u +%H:%M:%SZ)" >> /tmp/a46-rerun/summary.txt
}
CLEAN="env -i PATH=$PATH HOME=/tmp/a46-rerun/home TMPDIR=/tmp/a46-rerun/tmp"
step 01-install "pnpm install --frozen-lockfile"
step 02-typecheck-server "pnpm -C autobyteus-server-ts typecheck"
step 03-typecheck-web "pnpm -C autobyteus-web typecheck"
step 04-contract-dist "pnpm check:contract-dist"
step 05-codegen-check "pnpm -C autobyteus-web codegen:check"
step 06-web-guards "pnpm -C autobyteus-web guard:web-boundary && pnpm -C autobyteus-web guard:localization-boundary && pnpm -C autobyteus-web audit:localization-literals"
step 07-server-build "pnpm -C autobyteus-server-ts build"
step 08-integration-prepare "pnpm -C autobyteus-server-ts test:integration:prepare"
step 09-server-unit-own "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/unit/api tests/unit/application-bundles tests/unit/application-packages tests/unit/compositions tests/unit/distribution tests/unit/extensions tests/unit/node-access tests/unit/personal-settings --no-watch"
step 10-server-architecture "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/architecture --no-watch --testTimeout=60000"
step 11-server-integration-own "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/integration/agent-definition/org-owned-cached-graphql.integration.test.ts tests/integration/agent-team-definition/registered-package-team-update-graphql.integration.test.ts tests/integration/api/run-file-changes-api.integration.test.ts tests/integration/application-backend/standalone-package-portable-defaults.integration.test.ts --no-watch"
step 12-e2e-listing "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-listing.e2e.test.ts --no-watch"
step 13-e2e-lifecycle "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-listing-lifecycle.e2e.test.ts --no-watch"
step 14-e2e-extensions-catalog "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/e2e/extensions/extension-signed-catalog.e2e.test.ts --no-watch"
step 15-e2e-incoming-applications "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-configuration.e2e.test.ts --no-watch"
step 16-e2e-incoming-page-isolation "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-page-isolation.e2e.test.ts --no-watch"
step 17-web-specs-own "$CLEAN NUXT_TEST=true pnpm -C autobyteus-web exec vitest run components/applications components/settings stores/__tests__/applicationListingStore.spec.ts stores/__tests__/applicationPackagesStore.spec.ts stores/__tests__/applicationStore.spec.ts pages/__tests__/settings.spec.ts services/applications types/__tests__/applicationListing.spec.ts utils/__tests__/ownerRefusal.spec.ts localization/messages/__tests__ --no-watch"
step 18-web-demo-spec "$CLEAN NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/mobileBuildChecks.spec.ts --no-watch"
rm -rf /tmp/a46-rerun/probe-out
step 19-browser-probe "$CLEAN pnpm -C autobyteus-web test:e2e:application-listing -- --output-dir=/tmp/a46-rerun/probe-out"
touch /tmp/a46-rerun/done
