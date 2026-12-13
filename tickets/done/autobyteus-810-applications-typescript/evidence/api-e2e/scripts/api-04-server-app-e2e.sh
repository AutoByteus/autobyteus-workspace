#!/bin/bash
# API-04: the server E2E files that reach the changed application worker path (a built Studio or standalone host that
# starts an application worker, or reads worker logs), on the fresh clone after `test:integration:prepare`.
# Run under env -i with a fresh HOME (TESTING.md "Server E2E"). vitest runs these files serially (fileParallelism: false).
set -uo pipefail
C=/private/tmp/ab810-api/clone
cd "$C"
echo "# API-04 commit $(git rev-parse --short HEAD); $(date); HOME=$HOME; load: $(uptime | sed 's/.*averages://')"
pnpm -C autobyteus-server-ts test:integration:prepare || { echo "PREPARE FAILED"; exit 2; }
FILES=(
  tests/e2e/applications/application-computers-live.e2e.test.ts
  tests/e2e/applications/application-configuration.e2e.test.ts
  tests/e2e/applications/application-launch-settings.e2e.test.ts
  tests/e2e/applications/application-listing-lifecycle.e2e.test.ts
  tests/e2e/applications/application-listing.e2e.test.ts
  tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts
  tests/e2e/applications/application-page-isolation.e2e.test.ts
  tests/e2e/applications/application-removed-never-started-restart.e2e.test.ts
  tests/e2e/applications/application-run-control.e2e.test.ts
  tests/e2e/applications/application-run-deletion.e2e.test.ts
  tests/e2e/applications/application-run-request.e2e.test.ts
  tests/e2e/applications/application-runs-outside-collaboration.e2e.test.ts
  tests/e2e/applications/native-application-tool-search.e2e.test.ts
  tests/e2e/applications/standalone-application-configuration.e2e.test.ts
  tests/e2e/runtime/application-import-codex-launch.e2e.test.ts
  tests/e2e/runtime/application-reload-repair.e2e.test.ts
  tests/e2e/runtime/application-setup-without-default-runtime-import.e2e.test.ts
  tests/e2e/shutdown/busy-run-stop-now.e2e.test.ts
  tests/e2e/shutdown/native-standalone-host-shutdown.e2e.test.ts
  tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts
  tests/e2e/app-data-migrations/remove-built-in-project-task-manager-startup.e2e.test.ts
  tests/e2e/projects/projects-startup-migration.e2e.test.ts
  tests/e2e/remote-collaboration/list-running-agents-native-and-mcp.e2e.test.ts
)
cd autobyteus-server-ts
pnpm exec vitest run "${FILES[@]}" --no-watch --reporter=verbose
echo "== API-04 vitest exit $? $(date)"
