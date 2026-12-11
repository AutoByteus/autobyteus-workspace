Case ID: API-10 (round 3: OLR-E2E-007 rerun at 17ae9a5cfc)
Date: 2026-12-11 (UTC). In-process server (NativeRuntimeLiveHarness), claude-haiku-5-5 from the test vault.
Command (from autobyteus-server-ts):
  env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault RUN_NATIVE_OUTPUT_LIMIT_E2E=1 \
    OUTPUT_LIMIT_E2E_ANTHROPIC_MODEL=claude-haiku-5-5 OUTPUT_LIMIT_E2E_EVIDENCE_DIR=<this folder> \
    ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-native-output-limit-recovery-live.e2e.test.ts -t "OLR-E2E-007" --no-watch
Files: run.log, case-results.json, calls-summary.json. Look for "✓ OLR-E2E-007", call 4 rewritten stop, call 5 transcript
summary 200, call 6 resend tool_use 200, fileText "hello".
