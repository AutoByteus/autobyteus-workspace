Case ID: API-09 (round 3: LT90-E2E-001..004 on the built server at 17ae9a5cfc; test file of commit 7fd36e1016)
Date: 2026-12-11 (UTC). Linux root container, Node 22.23.5, built dist of 17ae9a5cfc, claude-haiku-5-5 from the test vault.
Command (from autobyteus-server-ts):
  env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault \
    RUN_NATIVE_LONG_TURN_LIVE_E2E=1 LT90_E2E_EVIDENCE_DIR=<this folder> \
    ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts --no-watch
Files:
  run.log, LT90-receipts.json            the authoritative run: 4 passed
  exploration-run.log, exploration-LT90-receipts.json
                                         first look: the user's message added to LT90-E2E-002 during the sleep; the
                                         next request carried only it, note 1 one request later (QR-001), note 2 then
                                         started a new turn
  strict-attempt/                        a run with an assertion that both inputs are in the next request; it failed
                                         as QR-001 says it must ([[0,0],[1,0]]); that assertion was wrong and is gone
