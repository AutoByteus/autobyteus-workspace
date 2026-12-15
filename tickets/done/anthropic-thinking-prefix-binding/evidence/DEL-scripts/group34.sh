#!/bin/bash
unset NODE_ENV
D=/tmp/ab102-del
W=/home/autobyteus/workspace/.codex/worktrees/anthropic-thinking-prefix-binding
cd $W
echo "head=$(git rev-parse HEAD) (merge 98c9fdcead + uncommitted CR-001 comment edit)" > $D/status2.txt
step() { name=$1; shift; "$D/iso" "$D/run" "$name" "$@" >/dev/null 2>&1; echo "$name exit=$?" >> $D/status2.txt; }
step G4-incoming-autobyteus-ts-tests pnpm -C autobyteus-ts exec vitest run tests/unit/llm/api/gemini-llm-helper-transport.test.ts tests/unit/llm/api/llm-endpoint-requests.test.ts --no-watch
step G3a-server-build pnpm -C autobyteus-server-ts build
# live run: outside the network namespace, clean environment, vault + gate
S=$(mktemp -d /tmp/ab102-del/live.XXXXXX); mkdir -p $S/home $S/tmp
cd $W/autobyteus-server-ts
{
  date -u; git rev-parse HEAD; echo "# env -i ... RUN_NATIVE_PINNED_MEDIA_LIVE_E2E=1 vitest run tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts --no-watch --reporter=verbose"
  env -i PATH=/tmp/pnpmbin:/usr/local/bin:/usr/bin:/bin HOME=$S/home TMPDIR=$S/tmp NODE_ENV=development USER=root \
    AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault RUN_NATIVE_PINNED_MEDIA_LIVE_E2E=1 PM102_E2E_EVIDENCE_DIR=$S/receipts \
    ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts --no-watch --reporter=verbose
  echo "# exit $?"; date -u
} > $D/logs/G3b-pinned-media-built-server-live 2>&1
echo "G3b-pinned-media-built-server-live exit=$(grep '^# exit' $D/logs/G3b-pinned-media-built-server-live | tail -1 | awk '{print $3}') receipts=$S/receipts" >> $D/status2.txt
echo DONE >> $D/status2.txt
