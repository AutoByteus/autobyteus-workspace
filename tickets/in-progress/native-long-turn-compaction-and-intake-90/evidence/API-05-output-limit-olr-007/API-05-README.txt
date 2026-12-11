Case ID: API-05 (OLR-E2E-007 rewritten: context-window stop near the window -> hard-cap compaction and one resend)
Commit: c13e437d99 plus this round's test files
Date: 2026-12-11 (UTC)
Environment: in-process server (NativeRuntimeLiveHarness), claude-haiku-5-5 from the test vault
Command (from autobyteus-server-ts):
  env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault RUN_NATIVE_OUTPUT_LIMIT_E2E=1 \
    OUTPUT_LIMIT_E2E_ANTHROPIC_MODEL=claude-haiku-5-5 OUTPUT_LIMIT_E2E_EVIDENCE_DIR=<this folder> \
    ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-native-output-limit-recovery-live.e2e.test.ts -t "OLR-E2E-007" --no-watch
Files: run.log, case-results.json, calls-summary.json (authoritative, passed).
  run1/: the first run, where one 21k-token message alone filled the window and the turn correctly ended with
  LLM_COMPACTION_CANNOT_FIT. The history was then split into four turns, the shape of a real stop.
