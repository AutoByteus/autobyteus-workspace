#!/bin/bash
# The polluted parent: made-up live-data variables (synthesized paths only, nothing real) plus kept knobs and a gate.
M=/tmp/623-api/made-up-live
exec env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 \
  DATABASE_URL="file:$M/db/production.db" DB_TYPE=sqlite APP_ENV=production ENABLE_X=1 \
  AUTOBYTEUS_DATA_DIR="$M" AUTOBYTEUS_MEMORY_DIR="$M/memory" AUTOBYTEUS_LOG_DIR="$M/logs" \
  AUTOBYTEUS_AGENT_PACKAGE_ROOTS="$M/agents" AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:1 OPENAI_API_KEY=made-up-not-a-key \
  AUTOBYTEUS_E2E_MODEL=made-up-model AUTOBYTEUS_LIVE_STRICT=1 AUTOBYTEUS_VOICE_INPUT_REAL_E2E=0 \
  AUTOBYTEUS_EXTENSIONS_CATALOG_URL=http://127.0.0.1:1/catalog.json AUTOBYTEUS_TEST_PROBE_KNOB=1 "$@"
