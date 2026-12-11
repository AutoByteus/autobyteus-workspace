Case IDs: API-02 (LT90-E2E-001, AC-002), API-03 (LT90-E2E-002, AC-009), API-06 (LT90-E2E-003, CR-004)
Commit: c13e437d99 (source and built dist/), plus this round's test files (committed with this evidence)
Date: 2026-12-11 (UTC)
Environment: Linux 6.12 container, Node 22.23.5; built server child (startBuiltTestServer); model claude-haiku-5-5 from the test vault
Command (from autobyteus-server-ts):
  env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault \
    RUN_NATIVE_LONG_TURN_LIVE_E2E=1 LT90_E2E_EVIDENCE_DIR=<this folder>/final \
    ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts --no-watch
Files:
  final/run.log, final/LT90-receipts.json   the authoritative run: 3 passed
  run1.log, run1-LT90-receipts.json         first run: 002 and 003 passed; 001 failed on a second, after-final
                                            compaction (post_compaction_target_exceeded) because the fixture window
                                            was too small; the mid-turn compaction had passed (fixture resized)
  run2/                                     LT90-E2E-001 alone after the resize: passed
Receipts hold request summaries (no headers, no keys), stream frame digests and history rows; runtime paths are
replaced by <test-runtime-root>.
