#!/bin/bash
# API-04b: the gated server E2E files that start a standalone application host and its worker (local scripted inference,
# no credentials), on the fresh clone's current server build (from API-04's test:integration:prepare).
set -uo pipefail
cd /private/tmp/ab810-api/clone/autobyteus-server-ts
echo "# API-04b commit $(git rev-parse --short HEAD); $(date); HOME=$HOME; load: $(uptime | sed 's/.*averages://')"
RUN_NATIVE_STANDALONE_SHUTDOWN_E2E=1 RUN_BUSY_STOP_NOW_E2E=1 RUN_NATIVE_APP_TOOL_SEARCH_E2E=1 \
  pnpm exec vitest run tests/e2e/shutdown/native-standalone-host-shutdown.e2e.test.ts tests/e2e/shutdown/busy-run-stop-now.e2e.test.ts tests/e2e/applications/native-application-tool-search.e2e.test.ts --no-watch --reporter=verbose
echo "== API-04b vitest exit $? $(date)"
